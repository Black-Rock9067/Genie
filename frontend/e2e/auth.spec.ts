import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("genie.consent", JSON.stringify({ preferences: false, media: false, decidedAt: "2026-12-19T00:00:00.000Z", version: 1 })));
});

test.describe("login page", () => {
  test("offers Google sign-in only", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
    await expect(page.getByPlaceholder("you@example.com")).toHaveCount(0);
  });

  test("shows an error banner when redirected back with ?error", async ({ page }) => {
    await page.goto("/login?error=1");
    await expect(page.locator("main [role=alert]")).toContainText("Sign-in failed");
  });
});

test.describe("protected routes", () => {
  test("signed-out /dashboard redirects to /login", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });
});
