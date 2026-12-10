import { test, expect } from "@playwright/test";

test.describe("landing page", () => {
  test("shows the headline and the free-tier badge", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Turn any YouTube video into notes");
    await expect(page.getByText("2 videos free")).toBeVisible();
  });

  test("signed-out visitors see the sign-up card with Terms and Privacy links", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Start free in 10 seconds" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Terms" }).first()).toHaveAttribute("href", "/terms");
    await expect(page.getByRole("link", { name: "Privacy Policy" }).first()).toHaveAttribute("href", "/privacy");
  });
});

test.describe("pricing page", () => {
  test("shows only the free plan", async ({ page }) => {
    await page.goto("/pricing");
    await expect(page.getByRole("heading", { name: "Simple, honest pricing" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Start free" })).toHaveAttribute("href", "/login");
    await expect(page.getByRole("link", { name: "Sign in to go Pro" })).toHaveCount(0);
  });
});

test.describe("legal pages", () => {
  for (const path of ["/terms", "/privacy", "/refund"]) {
    test(`${path} renders a heading`, async ({ page }) => {
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    });
  }
});

test.describe("404", () => {
  test("unknown route shows the friendly not-found page", async ({ page }) => {
    const res = await page.goto("/this-page-does-not-exist");
    expect(res?.status()).toBe(404);
    await expect(page.getByText("We couldn't find that page")).toBeVisible();
    await expect(page.getByRole("link", { name: "Go to dashboard" })).toBeVisible();
  });
});
