import { expect, test } from "@playwright/test";

const ALL_ROUTES = [
  "/",
  "/pricing",
  "/testimonials",
  "/about",
  "/faq",
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/dashboard",
] as const;

test.describe("Dashboard shell & full route verification (360x800)", () => {
  test("all 10 foundation routes return 200 with zero horizontal overflow", async ({ page }) => {
    for (const route of ALL_ROUTES) {
      const response = await page.goto(route);
      expect(response?.status(), `Expected HTTP 200 for ${route}`).toBe(200);

      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(hasOverflow, `Expected zero horizontal overflow on ${route}`).toBe(false);
    }
  });

  test("login and signup navigate directly to /dashboard", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Login" }).click();
    await expect(page).toHaveURL("/dashboard");

    await page.goto("/signup");
    await page.getByRole("link", { name: "Continue to Dashboard (Preview)" }).click();
    await expect(page).toHaveURL("/dashboard");
  });

  test("dashboard has collapsible mobile sidebar, empty main area, and bottom chat input", async ({
    page,
  }) => {
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

    const mainArea = page.getByRole("main", { name: "Dashboard main content" });
    await expect(mainArea).toBeVisible();
    await expect(mainArea).toBeEmpty();

    const chatInput = page.getByRole("textbox", { name: "Ask FarmPulse AI" });
    const sendButton = page.getByRole("button", { name: "Send" });
    await expect(chatInput).toBeVisible();
    await expect(sendButton).toBeVisible();

    await chatInput.fill("Planted maize today");
    await sendButton.click();
    await expect(chatInput).toHaveValue("");

    await page.getByRole("button", { name: "Open sidebar" }).click();
    const sidebar = page.getByRole("navigation", { name: "Dashboard sidebar" });
    await expect(sidebar).toBeVisible();

    await page.getByRole("link", { name: "Sign Out" }).click();
    await expect(page).toHaveURL("/login");
  });
});
