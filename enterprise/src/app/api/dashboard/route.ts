import { sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { inst, route } from "@/lib/server/http";
import { studentOf, teacherOf } from "@/lib/server/scope";

export const dynamic = "force-dynamic";

async function q<T = Record<string, unknown>>(query: SQL): Promise<T[]> {
  const res = await db.execute(query);
  return res.rows as T[];
}
const one = async <T = Record<string, unknown>>(query: SQL) => (await q<T>(query))[0] as T;

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const attendanceSeries = (where: SQL) => sql`
  select to_char(d, 'DD Mon') as label,
    count(a.id) filter (where a.status = 'present')::int as present,
    count(a.id) filter (where a.status = 'late')::int as late,
    count(a.id) filter (where a.status = 'absent')::int as absent
  from generate_series(current_date - 13, current_date, interval '1 day') d
  left join attendance a on a.date = d::date and ${where}
  group by d order by d`;

export const GET = route("any", async (c) => {
  const { role, id: userId } = c.user;

  if (role === "super_admin") {
    const totals = await one(sql`select
      (select count(*)::int from institutions) as institutions,
      (select count(*)::int from institutions where status = 'active') as active_institutions,
      (select count(*)::int from institutions where status = 'suspended') as suspended_institutions,
      (select count(*)::int from students) as students,
      (select count(*)::int from teachers) as teachers,
      (select count(*)::int from courses) as courses`);
    const growth = await q(sql`select to_char(m, 'Mon YY') as label,
        (select count(*)::int from institutions i where date_trunc('month', i.created_at) = m) as institutions,
        (select count(*)::int from students s where date_trunc('month', s.created_at) = m) as students,
        (select count(*)::int from teachers t where date_trunc('month', t.created_at) = m) as teachers
      from generate_series(date_trunc('month', now()) - interval '5 months', date_trunc('month', now()), interval '1 month') m`);
    const plans = await q(sql`select plan as name, count(*)::int as value from institutions group by plan order by plan`);
    const expiring = await q(sql`select id, name, plan, to_char(subscription_ends, 'YYYY-MM-DD') as ends from institutions
      where subscription_ends is not null and subscription_ends < now() + interval '30 days' order by subscription_ends limit 6`);
    const activity = await q(sql`select l.id, l.action, l.entity, l.details, l.created_at, u.name as user_name, i.name as institution
      from activity_logs l left join users u on u.id = l.user_id left join institutions i on i.id = l.institution_id
      order by l.created_at desc limit 10`);
    return { role, totals, growth, plans, expiring, activity };
  }

  const instId = inst(c);

  if (role === "institution_admin") {
    const totals = await one(sql`select
      (select count(*)::int from students where institution_id = ${instId}) as students,
      (select count(*)::int from students where institution_id = ${instId} and status = 'active') as active_students,
      (select count(*)::int from teachers where institution_id = ${instId}) as teachers,
      (select count(*)::int from teachers where institution_id = ${instId} and employment_status = 'active') as active_teachers,
      (select count(*)::int from courses where institution_id = ${instId} and status = 'active') as active_courses,
      (select count(*)::int from departments where institution_id = ${instId}) as departments,
      (select count(*)::int from examinations where institution_id = ${instId} and exam_date >= current_date) as upcoming_exams`);
    const attendance = await q(attendanceSeries(sql`a.institution_id = ${instId}`));
    const upcomingExams = await q(sql`select e.id, e.title, e.type, to_char(e.exam_date, 'YYYY-MM-DD') as exam_date, c.name as course, c.code
      from examinations e join courses c on c.id = e.course_id
      where e.institution_id = ${instId} and e.exam_date >= current_date order by e.exam_date limit 5`);
    const activity = await q(sql`select l.id, l.action, l.entity, l.details, l.created_at, u.name as user_name
      from activity_logs l left join users u on u.id = l.user_id where l.institution_id = ${instId} order by l.created_at desc limit 8`);
    const byDept = await q(sql`select coalesce(d.name, 'Unassigned') as name, count(s.id)::int as value
      from students s left join departments d on d.id = s.department_id where s.institution_id = ${instId} group by d.name order by value desc limit 8`);
    const atRisk = await one<{ n: number }>(sql`select count(*)::int as n from (
      select a.student_id from attendance a where a.institution_id = ${instId} group by a.student_id
      having count(*) >= 3 and 100.0 * count(*) filter (where a.status in ('present','late')) / count(*) < (select attendance_threshold from institutions where id = ${instId})) x`);
    return { role, totals, attendance, upcomingExams, activity, byDept, atRisk: atRisk.n };
  }

  if (role === "teacher") {
    const t = await teacherOf(c.user);
    if (!t) return { role, empty: true };
    const today = DAYS[new Date().getDay()];
    const courses = await q(sql`select c.id, c.code, c.name, c.schedule_days, c.start_time, c.end_time, c.room,
        (select count(*)::int from enrolments e where e.course_id = c.id and e.status = 'enrolled') as students,
        coalesce((select round(100.0 * count(*) filter (where sb.progress = 'completed') / nullif(count(*),0))::int from subjects sb where sb.course_id = c.id), 0) as progress
      from courses c where c.teacher_id = ${t.id} and c.status <> 'archived' order by c.name`);
    const totals = await one(sql`select
      (select count(distinct e.student_id)::int from enrolments e join courses c on c.id = e.course_id where c.teacher_id = ${t.id} and e.status = 'enrolled') as students,
      (select count(*)::int from submissions s join assignments a on a.id = s.assignment_id join courses c on c.id = a.course_id where c.teacher_id = ${t.id} and s.status <> 'graded') as to_grade`);
    const attendance = await q(attendanceSeries(sql`a.course_id in (select id from courses where teacher_id = ${t.id})`));
    const pending = await q(sql`select a.id, a.title, c.code, to_char(a.due_date, 'YYYY-MM-DD') as due_date,
        (select count(*)::int from submissions s where s.assignment_id = a.id and s.status <> 'graded') as to_grade
      from assignments a join courses c on c.id = a.course_id where c.teacher_id = ${t.id}
        and exists (select 1 from submissions s where s.assignment_id = a.id and s.status <> 'graded') order by a.due_date limit 6`);
    const upcomingExams = await q(sql`select e.id, e.title, e.type, to_char(e.exam_date, 'YYYY-MM-DD') as exam_date, c.name as course, c.code
      from examinations e join courses c on c.id = e.course_id where c.teacher_id = ${t.id} and e.exam_date >= current_date order by e.exam_date limit 5`);
    return {
      role,
      totals,
      courses,
      todayClasses: courses.filter((x) => String((x as { schedule_days?: string }).schedule_days ?? "").includes(today)),
      today,
      attendance,
      pending,
      upcomingExams,
    };
  }

  if (role === "student") {
    const s = await studentOf(c.user);
    if (!s) return { role, empty: true };
    const courses = await q(sql`select c.id, c.code, c.name,
        coalesce((select round(100.0 * count(*) filter (where sb.progress = 'completed') / nullif(count(*),0))::int from subjects sb where sb.course_id = c.id), 0) as progress,
        (select round(100.0 * count(*) filter (where a.status in ('present','late')) / nullif(count(*),0))::int from attendance a where a.course_id = c.id and a.student_id = ${s.id}) as attendance
      from enrolments e join courses c on c.id = e.course_id where e.student_id = ${s.id} and e.status = 'enrolled' order by c.name`);
    const att = await one<{ pct: number | null; total: number }>(sql`select round(100.0 * count(*) filter (where status in ('present','late')) / nullif(count(*),0))::int as pct, count(*)::int as total from attendance where student_id = ${s.id}`);
    const assignments = await q(sql`select a.id, a.title, c.code, to_char(a.due_date, 'YYYY-MM-DD') as due_date, a.max_marks,
        (select sub.status from submissions sub where sub.assignment_id = a.id and sub.student_id = ${s.id}) as status
      from assignments a join courses c on c.id = a.course_id join enrolments e on e.course_id = c.id and e.student_id = ${s.id}
      where a.due_date >= current_date - 3 order by a.due_date limit 8`);
    const results = await q(sql`select r.id, ex.title, c.code, r.marks::float as marks, ex.total_marks, r.grade, to_char(ex.exam_date, 'YYYY-MM-DD') as exam_date
      from results r join examinations ex on ex.id = r.exam_id join courses c on c.id = ex.course_id
      where r.student_id = ${s.id} and ex.status = 'published' order by ex.exam_date desc limit 6`);
    const upcomingExams = await q(sql`select e.id, e.title, e.type, to_char(e.exam_date, 'YYYY-MM-DD') as exam_date, c.name as course, c.code
      from examinations e join courses c on c.id = e.course_id join enrolments en on en.course_id = c.id and en.student_id = ${s.id}
      where e.exam_date >= current_date order by e.exam_date limit 5`);
    const progress = courses.length
      ? Math.round(courses.reduce((a, x) => a + Number((x as { progress: number }).progress), 0) / courses.length)
      : 0;
    return { role, courses, attendance: att, assignments, results, upcomingExams, progress };
  }

  // parent
  const children = await q(sql`select s.id, s.student_code, u.name, s.status,
      (select count(*)::int from enrolments e where e.student_id = s.id and e.status = 'enrolled') as courses,
      (select round(100.0 * count(*) filter (where a.status in ('present','late')) / nullif(count(*),0))::int from attendance a where a.student_id = s.id) as attendance,
      (select round(avg(100.0 * r.marks / ex.total_marks))::int from results r join examinations ex on ex.id = r.exam_id where r.student_id = s.id and ex.status = 'published') as average
    from parent_students ps join students s on s.id = ps.student_id join users u on u.id = s.user_id
    where ps.parent_user_id = ${userId} order by u.name`);
  const performance = await q(sql`select u.name as student, ex.title, c.code, round(100.0 * r.marks / ex.total_marks)::int as pct, r.grade
    from parent_students ps join students s on s.id = ps.student_id join users u on u.id = s.user_id
    join results r on r.student_id = s.id join examinations ex on ex.id = r.exam_id and ex.status = 'published' join courses c on c.id = ex.course_id
    where ps.parent_user_id = ${userId} order by ex.exam_date desc limit 8`);
  const recent = await q(sql`select u.name as student, c.code, a.status, to_char(a.date, 'YYYY-MM-DD') as date
    from parent_students ps join students s on s.id = ps.student_id join users u on u.id = s.user_id
    join attendance a on a.student_id = s.id join courses c on c.id = a.course_id
    where ps.parent_user_id = ${userId} order by a.date desc, a.id desc limit 8`);
  return { role, children, performance, recent };
});
