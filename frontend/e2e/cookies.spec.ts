import { test, expect } from "@playwright/test";

const banner = (page: import("@playwright/test").Page) => page.getByRole("region", { name: "Your privacy choices" });

test.describe("cookie consent", () => {
  test("first visit shows the banner and sets no optional storage or tracking", async ({ page }) => {
    const external: string[] = [];
    page.on("request", (r) => { const u = new URL(r.url()); if (u.hostname !== "localhost") external.push(u.hostname); });
    await page.goto("/");
    await expect(banner(page)).toBeVisible();
    // Accept and Reject are equally prominent: both are plain outline buttons of the same size.
    const reject = page.getByRole("button", { name: "Reject optional" });
    const accept = page.getByRole("button", { name: "Accept all" });
    expect((await reject.boundingBox())?.height).toBe((await accept.boundingBox())?.height);
    expect(await page.evaluate(() => localStorage.getItem("genie.sidebar"))).toBeNull();
    expect(await page.evaluate(() => localStorage.getItem("genie.consent"))).toBeNull();
    // No analytics/ad hosts are contacted.
    expect(external.filter((h) => /google-analytics|googletagmanager|doubleclick|facebook|hotjar|segment|mixpanel|posthog/.test(h))).toEqual([]);
  });

  test("Reject optional stores the choice, hides the banner and keeps it hidden on reload", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Reject optional" }).click();
    await expect(banner(page)).toBeHidden();
    const saved = JSON.parse((await page.evaluate(() => localStorage.getItem("genie.consent")))!);
    expect(saved).toMatchObject({ preferences: false, media: false, version: 1 });
    await page.reload();
    await expect(banner(page)).toBeHidden();
  });

  test("Accept all records consent for both optional categories", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Accept all" }).click();
    const saved = JSON.parse((await page.evaluate(() => localStorage.getItem("genie.consent")))!);
    expect(saved).toMatchObject({ preferences: true, media: true });
  });

  test("Choose lets you pick per category, essential is locked on", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Choose" }).click();
    await expect(page.getByRole("checkbox", { name: /Essential/ })).toBeDisabled();
    await page.getByRole("checkbox", { name: /Preferences/ }).check();
    await page.getByRole("button", { name: "Save choices" }).click();
    const saved = JSON.parse((await page.evaluate(() => localStorage.getItem("genie.consent")))!);
    expect(saved).toMatchObject({ preferences: true, media: false });
  });

  test("footer Cookie settings re-opens the banner and withdrawing removes stored preferences", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Accept all" }).click();
    await page.evaluate(() => localStorage.setItem("genie.sidebar", "collapsed"));
    await page.getByRole("button", { name: "Cookie settings" }).click();
    await expect(banner(page)).toBeVisible();
    await page.getByRole("checkbox", { name: /Preferences/ }).uncheck();
    await page.getByRole("button", { name: "Save choices" }).click();
    expect(await page.evaluate(() => localStorage.getItem("genie.sidebar"))).toBeNull();
  });

  test("the cookie policy lists what is used and links from the footer", async ({ page }) => {
    await page.goto("/cookies");
    await expect(page.getByRole("heading", { level: 1, name: "Cookie Policy" })).toBeVisible();
    await expect(page.getByText("genie.sidebar")).toBeVisible();
    await expect(page.getByText(/no analytics, advertising or tracking cookies/)).toBeVisible();
    await expect(page.getByRole("contentinfo").getByRole("link", { name: "Cookies" })).toHaveAttribute("href", "/cookies");
  });
});

test.describe("honest pricing", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("genie.consent", JSON.stringify({ preferences: false, media: false, decidedAt: "2026-12-19T00:00:00.000Z", version: 1 })));
  });
  test("no fake social proof or urgency wording anywhere on public pages", async ({ page }) => {
    for (const path of ["/", "/pricing", "/login"]) {
      await page.goto(path);
      const text = (await page.locator("body").innerText()).toLowerCase();
      for (const bad of ["most popular", "limited time", "only today", "hurry", "last chance", "trusted by", "★", "testimonial", "spots left"]) {
        expect(text, `${path} should not contain "${bad}"`).not.toContain(bad);
      }
    }
  });
});
