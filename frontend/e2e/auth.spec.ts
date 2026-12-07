import { test, expect } from "@playwright/test";

test.describe("login page", () => {
  test("offers Google and magic-link sign-in", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
    await expect(page.getByPlaceholder("you@example.com")).toBeVisible();
    await expect(page.getByRole("button", { name: "Email me a magic link" })).toBeVisible();
  });

  test("shows an error banner when redirected back with ?error", async ({ page }) => {
    await page.goto("/login?error=1");
    await expect(page.locator("main [role=alert]")).toContainText("Sign-in failed");
  });

  test("magic-link form requires a valid email before submitting", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Email me a magic link" }).click();
    const valid = await page.getByPlaceholder("you@example.com").evaluate((el: HTMLInputElement) => el.validity.valid);
    expect(valid).toBe(false);
  });

  test("submitting an email shows the check-your-inbox confirmation", async ({ page }) => {
    // Stub the Supabase OTP call so no real email is sent and no key is needed.
    await page.route("**/auth/v1/otp**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
    await page.goto("/login");
    await page.getByPlaceholder("you@example.com").fill("tester@example.com");
    await page.getByRole("button", { name: "Email me a magic link" }).click();
    await expect(page.getByText("we sent a sign-in link to tester@example.com")).toBeVisible();
  });

  test("shows an error when the OTP request fails", async ({ page }) => {
    await page.route("**/auth/v1/otp**", (route) =>
      route.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ msg: "bad", error_code: "validation_failed" }) }));
    await page.goto("/login");
    await page.getByPlaceholder("you@example.com").fill("tester@example.com");
    await page.getByRole("button", { name: "Email me a magic link" }).click();
    await expect(page.locator("main [role=alert]")).toContainText("Could not send the link");
  });
});

test.describe("protected routes", () => {
  test("signed-out /dashboard redirects to /login", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });
});
