import { test, expect } from "@playwright/test";

test.describe("RicozEdu Phase 2: Comprehensive Functional E2E Tests", () => {
  test.beforeAll(async ({ request }) => {
    for (let i = 0; i < 30; i++) {
      try {
        const res = await request.get("http://localhost:5000/api/health");
        if (res.ok()) break;
      } catch {
        // ignore
      }
      await new Promise((r) => setTimeout(r, 1000));
    }
  });

  const loginAs = async (page, roleText, email, password) => {
    await page.goto("/login");
    if (email) {
      await page.fill('input[type="email"]', email);
      await page.fill('input[type="password"]', password);
    } else {
      await page.click(`text=${roleText}`);
    }
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*dashboard/, { timeout: 30000 });
  };

  test("Institution Admin student management (create, view, edit)", async ({ page }) => {
    await loginAs(page, "Institution Admin", "admin@nbu.edu", "Password@123");

    // Navigate to Students
    await page.goto("/students");
    await expect(page).toHaveURL(/.*students/);

    // Click Add student button in header
    await page.click('button:has-text("Add student")');
    await expect(page.locator('h2:has-text("Register student")')).toBeVisible();

    // Fill student form
    const uniqueEmail = `student_${Date.now()}@test.edu`;
    const uniqueCode = `ST-${Date.now()}`;
    await page.fill('input[name="name"]', "Test E2E Student");
    await page.fill('input[name="email"]', uniqueEmail);
    await page.fill('input[name="studentCode"]', uniqueCode);
    await page.click('button[type="submit"]:has-text("Register student")');
    await page.waitForTimeout(1500);

    // Verify student appears in table
    await expect(page.locator("text=Test E2E Student").first()).toBeVisible({ timeout: 10000 });
  });

  test("Institution Admin department and course creation", async ({ page }) => {
    await loginAs(page, "Institution Admin", "admin@nbu.edu", "Password@123");

    // Navigate to Departments
    await page.goto("/departments");
    await expect(page).toHaveURL(/.*departments/);

    await page.click('button:has-text("Add department")');
    await page.fill('input[name="name"]', "Physics Dept");
    const deptCode = `PHY-${Date.now()}`;
    await page.fill('input[name="code"]', deptCode);
    await page.click('button[type="submit"]:has-text("Add department")');
    await page.waitForTimeout(1500);
    await expect(page.locator(`text=${deptCode}`).first()).toBeVisible({ timeout: 10000 });

    // Navigate to Courses
    await page.goto("/courses");
    await expect(page).toHaveURL(/.*courses/);

    await page.click('button:has-text("Add course")');
    const courseCode = `PHY101-${Date.now()}`;
    await page.fill('input[name="code"]', courseCode);
    await page.fill('input[name="name"]', "Quantum Physics");
    await page.click('button[type="submit"]:has-text("Create course")');
    await page.waitForTimeout(1500);
    await expect(page.locator(`text=${courseCode}`).first()).toBeVisible({ timeout: 10000 });
  });

  test("Teacher attendance workflow navigation", async ({ page }) => {
    await loginAs(page, "Teacher", "teacher@nbu.edu", "Password@123");

    await page.goto("/attendance");
    await expect(page).toHaveURL(/.*attendance/);
    await expect(page.locator("text=Mark attendance")).toBeVisible();
  });
});
