import { sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { inst, route } from "@/lib/server/http";
import { requireStudent, studentScope, teacherOf } from "@/lib/server/scope";

export const dynamic = "force-dynamic";

async function q<T = Record<string, unknown>>(query: SQL): Promise<T[]> {
  const res = await db.execute(query);
  return res.rows as T[];
}
const one = async <T = Record<string, unknown>>(query: SQL) => (await q<T>(query))[0] as T;

export const GET = route("any", async (c) => {
  const { role } = c.user;

  if (role === "super_admin") {
    const institutions = await q(sql`select i.id, i.name, i.code, i.status, i.plan,
      (select count(*)::int from students s where s.institution_id = i.id) as students,
      (select count(*)::int from teachers t where t.institution_id = i.id) as teachers,
      (select count(*)::int from courses co where co.institution_id = i.id and co.status = 'active') as courses,
      (select round(100.0 * count(*) filter (where a.status in ('present','late')) / nullif(count(*),0))::int from attendance a where a.institution_id = i.id) as attendance,
      (select round(avg(100.0 * r.marks / ex.total_marks))::int from results r join examinations ex on ex.id = r.exam_id where r.institution_id = i.id) as average
      from institutions i order by i.name`);
    return { kind: "platform", institutions };
  }

  const instId = inst(c);

  if (role === "institution_admin" || role === "teacher") {
    let courseFilter = sql`c.institution_id = ${instId}`;
    if (role === "teacher") {
      const t = await teacherOf(c.user);
      courseFilter = sql`c.institution_id = ${instId} and c.teacher_id = ${t?.id ?? 0}`;
    }
    const totals = await one(sql`select
      (select count(distinct e.student_id)::int from enrolments e join courses c on c.id = e.course_id where ${courseFilter} and e.status = 'enrolled') as students,
      (select count(*)::int from teachers where institution_id = ${instId}) as teachers,
      (select count(*)::int from courses c where ${courseFilter} and c.status = 'active') as active_courses,
      (select round(100.0 * count(*) filter (where a.status in ('present','late')) / nullif(count(*),0))::int from attendance a join courses c on c.id = a.course_id where ${courseFilter}) as attendance,
      (select round(avg(100.0 * r.marks / ex.total_marks))::int from results r join examinations ex on ex.id = r.exam_id join courses c on c.id = ex.course_id where ${courseFilter}) as average,
      (select round(100.0 * count(*) filter (where 100.0 * r.marks / ex.total_marks >= (select pass_percentage from institutions where id = ${instId})) / nullif(count(*),0))::int from results r join examinations ex on ex.id = r.exam_id join courses c on c.id = ex.course_id where ${courseFilter}) as pass_rate`);
    const attendanceByCourse = await q(sql`select c.code as name,
        coalesce(round(100.0 * count(*) filter (where a.status in ('present','late')) / nullif(count(a.id),0))::int, 0) as value
      from courses c left join attendance a on a.course_id = c.id where ${courseFilter} group by c.id order by c.code`);
    const performanceByCourse = await q(sql`select c.code as name, round(avg(100.0 * r.marks / ex.total_marks))::int as value, count(r.id)::int as results
      from courses c join examinations ex on ex.course_id = c.id join results r on r.exam_id = ex.id where ${courseFilter} group by c.id order by c.code`);
    const grades = await q(sql`select r.grade as name, count(*)::int as value from results r join examinations ex on ex.id = r.exam_id join courses c on c.id = ex.course_id
      where ${courseFilter} group by r.grade order by r.grade`);
    const top = await q(sql`select s.id, s.student_code, u.name, round(avg(100.0 * r.marks / ex.total_marks))::int as average, count(r.id)::int as exams
      from results r join examinations ex on ex.id = r.exam_id join courses c on c.id = ex.course_id join students s on s.id = r.student_id join users u on u.id = s.user_id
      where ${courseFilter} group by s.id, u.name order by average desc limit 8`);
    const atRisk = await q(sql`select s.id, s.student_code, u.name,
        round(100.0 * count(*) filter (where a.status in ('present','late')) / count(*))::int as attendance, count(*)::int as sessions
      from attendance a join courses c on c.id = a.course_id join students s on s.id = a.student_id join users u on u.id = s.user_id
      where ${courseFilter} group by s.id, u.name
      having count(*) >= 3 and 100.0 * count(*) filter (where a.status in ('present','late')) / count(*) < (select attendance_threshold from institutions where id = ${instId})
      order by attendance limit 10`);
    const trend = await q(sql`select to_char(m, 'Mon') as label,
        coalesce(round(100.0 * count(a.id) filter (where a.status in ('present','late')) / nullif(count(a.id),0))::int, null) as attendance
      from generate_series(date_trunc('month', now()) - interval '5 months', date_trunc('month', now()), interval '1 month') m
      left join (select a.* from attendance a join courses c on c.id = a.course_id where ${courseFilter}) a on date_trunc('month', a.date) = m
      group by m order by m`);
    return { kind: "institution", totals, attendanceByCourse, performanceByCourse, grades, top, atRisk, trend };
  }

  // student / parent: performance analytics for one student
  const scope = (await studentScope(c.user)) ?? [];
  const requested = Number(c.query.get("studentId")) || scope[0];
  if (!requested) return { kind: "student", student: null, children: [] };
  const student = await requireStudent(c.user, requested);
  const children = await q(sql`select s.id, u.name from students s join users u on u.id = s.user_id where s.id in (${sql.join(scope.map((i) => sql`${i}`), sql`, `)})`);
  const exams = await q(sql`select ex.title, c.code, ex.id as exam_id, round(100.0 * r.marks / ex.total_marks)::int as pct, r.grade,
      r.marks::float as marks, ex.total_marks,
      (select round(avg(100.0 * r2.marks / ex.total_marks))::int from results r2 where r2.exam_id = ex.id) as class_average,
      to_char(ex.exam_date, 'YYYY-MM-DD') as exam_date
    from results r join examinations ex on ex.id = r.exam_id and ex.status = 'published' join courses c on c.id = ex.course_id
    where r.student_id = ${student.id} order by ex.exam_date`);
  const attendance = await q(sql`select c.code as name, c.name as course,
      round(100.0 * count(*) filter (where a.status in ('present','late')) / count(*))::int as value
    from attendance a join courses c on c.id = a.course_id where a.student_id = ${student.id} group by c.id order by c.code`);
  const submissions = await q(sql`select a.title, c.code, s.status, s.marks::float as marks, a.max_marks, s.feedback
    from submissions s join assignments a on a.id = s.assignment_id join courses c on c.id = a.course_id where s.student_id = ${student.id} order by s.submitted_at desc limit 10`);
  const avg = exams.length ? Math.round(exams.reduce((a, e) => a + Number((e as { pct: number }).pct), 0) / exams.length) : null;
  return { kind: "student", student: { id: student.id, code: student.studentCode }, children, exams, attendance, submissions, average: avg };
});
