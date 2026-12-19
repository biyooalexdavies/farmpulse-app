import { expect, test } from "@playwright/test";

const MARKETING_VIEWS = [
  {
    label: "Pricing",
    heading: "Simple, Transparent Pricing",
    title: "Pricing | FarmPulse",
  },
  {
    label: "Testimonials",
    heading: "Built for Real Farmers & Buyers",
    title: "Testimonials | FarmPulse",
  },
  {
    label: "About",
    heading: "About FarmPulse",
    title: "About | FarmPulse",
  },
  {
    label: "FAQ",
    heading: "Frequently Asked Questions",
    title: "FAQ | FarmPulse",
  },
  {
    label: "Home",
    heading: "Grow Smarter. Sell Every Harvest Safely.",
    title: "FarmPulse — AI Crop Companion & Protected Farm Marketplace",
  },
] as const;

const POLICY_VIEWS = [
  { label: "Privacy Policy", heading: "Privacy Policy", title: "Privacy Policy | FarmPulse" },
  {
    label: "Terms of Service",
    heading: "Terms of Service",
    title: "Terms of Service | FarmPulse",
  },
  { label: "Refund Policy", heading: "Refund Policy", title: "Refund Policy | FarmPulse" },
] as const;

const REMOVED_ROUTES = ["/pricing", "/testimonials", "/about", "/faq"] as const;

test.describe("Single-URL marketing views & shared header (360x800)", () => {
  test("homepage contains shared header, full-viewport hero, and legal footer", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.locator("header")).toHaveCount(1);
    await expect(page.locator("main")).toHaveCount(1);
    await expect(page.locator("footer")).toHaveCount(1);

    const footerNav = page.getByRole("navigation", { name: "Legal navigation" });
    await expect(footerNav.getByRole("button", { name: "Privacy Policy" })).toBeVisible();
    await expect(footerNav.getByRole("button", { name: "Terms of Service" })).toBeVisible();
    await expect(footerNav.getByRole("button", { name: "Refund Policy" })).toBeVisible();

    const cta = page.getByRole("link", { name: "Get Started Free" });
    await expect(cta).toBeVisible();
    await expect(cta).toHaveAttribute("href", "/auth");

    const metrics = await page.evaluate(() => ({
      scrollHeight: document.documentElement.scrollHeight,
      viewportHeight: window.innerHeight,
    }));
    expect(metrics.scrollHeight).toBeGreaterThanOrEqual(metrics.viewportHeight);
    expect(metrics.scrollHeight).toBeLessThanOrEqual(metrics.viewportHeight + 2);
  });

  test("footer links render policy views conditionally while URL stays at root", async ({
    page,
  }) => {
    await page.goto("/");
    const rootUrl = "http://127.0.0.1:3000/";
    const footerNav = page.getByRole("navigation", { name: "Legal navigation" });

    for (const policy of POLICY_VIEWS) {
      await footerNav.getByRole("button", { name: policy.label }).click();
      await expect(page).toHaveURL(rootUrl);
      await expect(page.getByRole("heading", { level: 1, name: policy.heading })).toBeVisible();
      await expect(page).toHaveTitle(policy.title);

      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(hasOverflow, `Expected zero horizontal overflow on ${policy.label}`).toBe(false);
    }

    await page.getByRole("button", { name: "Back to Home" }).click();
    await expect(page).toHaveURL(rootUrl);
    await expect(
      page.getByRole("heading", { name: "Grow Smarter. Sell Every Harvest Safely." }),
    ).toBeVisible();
  });

  test("mobile menu switches all views conditionally while URL stays at root", async ({ page }) => {
    await page.goto("/");
    const rootUrl = "http://127.0.0.1:3000/";

    for (const view of MARKETING_VIEWS) {
      await page.getByRole("button", { name: "Open navigation menu" }).click();
      const mobileNav = page.getByRole("navigation", { name: "Mobile navigation" });
      await expect(mobileNav).toBeVisible();
      await mobileNav.getByRole("button", { name: view.label }).click();

      await expect(page).toHaveURL(rootUrl);
      await expect(page.getByRole("heading", { name: view.heading })).toBeVisible();
      await expect(page).toHaveTitle(view.title);

      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(hasOverflow, `Expected zero horizontal overflow on ${view.label}`).toBe(false);
    }

    // Internal cross-links also switch view without leaving root URL
    await page.getByRole("button", { name: "Open navigation menu" }).click();
    await page
      .getByRole("navigation", { name: "Mobile navigation" })
      .getByRole("button", { name: "Pricing" })
      .click();
    await page.getByRole("button", { name: "Read FAQ" }).click();
    await expect(page).toHaveURL(rootUrl);
    await expect(page.getByRole("heading", { name: "Frequently Asked Questions" })).toBeVisible();

    await page.getByRole("link", { name: "FarmPulse" }).click();
    await expect(page).toHaveURL(rootUrl);
    await expect(
      page.getByRole("heading", { name: "Grow Smarter. Sell Every Harvest Safely." }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Open navigation menu" }).click();
    const mobileNav = page.getByRole("navigation", { name: "Mobile navigation" });
    await expect(mobileNav.getByRole("link", { name: "Login" })).toHaveAttribute("href", "/auth");
    await expect(mobileNav.getByRole("link", { name: "Sign Up" })).toHaveAttribute("href", "/auth");
  });

  test("individual marketing sub-routes do not exist", async ({ request }) => {
    for (const route of REMOVED_ROUTES) {
      const response = await request.get(route);
      expect(response.status(), `Expected 404 for removed route ${route}`).toBe(404);
    }
  });
});
