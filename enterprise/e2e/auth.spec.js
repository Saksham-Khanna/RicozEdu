import { test, expect } from "@playwright/test";

test.describe("RicozEdu E2E Authentication & Role Smoke Tests", () => {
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

  const roles = [
    { name: "Institution Admin", email: "admin@nbu.edu", password: "Password@123" },
    { name: "Teacher", email: "teacher@nbu.edu", password: "Password@123" },
    { name: "Student", email: "student@nbu.edu", password: "Password@123" },
    { name: "Parent", email: "parent@nbu.edu", password: "Password@123" },
    { name: "Super Admin", email: "superadmin@ricozedu.com", password: "Admin@12345" },
  ];

  for (const r of roles) {
    test(`${r.name} login flow`, async ({ page }) => {
      await page.goto("/login");
      await page.fill('input[type="email"]', r.email);
      await page.fill('input[type="password"]', r.password);
      await page.click('button[type="submit"]');
      await expect(page).toHaveURL(/.*dashboard/, { timeout: 30000 });
    });
  }
});
