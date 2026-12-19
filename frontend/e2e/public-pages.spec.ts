import { test, expect } from "@playwright/test";

// These specs are about the pages themselves, so start with the cookie choice already made.
// The banner has its own spec (cookies.spec.ts).
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("genie.consent", JSON.stringify({ preferences: false, media: false, decidedAt: "2026-12-19T00:00:00.000Z", version: 1 })));
});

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
  for (const path of ["/terms", "/privacy", "/refund", "/cookies"]) {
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

test.describe("redesigned landing page", () => {
  test("interactive sample switches output tabs", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("tabpanel")).toContainText("habit loop");
    await page.getByRole("tab", { name: "LinkedIn post" }).click();
    await expect(page.getByRole("tabpanel")).toContainText("#habits");
  });

  test("hero form rejects non-YouTube links and sends signed-out visitors to sign in", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("YouTube URL").fill("https://example.com/x");
    await page.getByRole("button", { name: "Analyze video" }).click();
    await expect(page.getByText("Paste a youtube.com or youtu.be link.")).toBeVisible();
    await page.getByLabel("YouTube URL").fill("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    await page.getByRole("button", { name: "Analyze video" }).click();
    await expect(page).toHaveURL(/\/login\?next=%2Fnew/);
  });

  test("FAQ items expand", async ({ page }) => {
    await page.goto("/");
    await page.getByText("How does Genie work?").click();
    await expect(page.getByText("fetches the video's transcript")).toBeVisible();
  });

  test("mobile menu opens and nothing overflows horizontally", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.getByRole("link", { name: "FAQ" })).toBeVisible();
  });
});

test.describe("protected app routes", () => {
  for (const path of ["/library", "/new", "/exports", "/settings", "/video/dQw4w9WgXcQ"]) {
    test(`signed-out ${path} redirects to /login`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login/);
    });
  }
});
