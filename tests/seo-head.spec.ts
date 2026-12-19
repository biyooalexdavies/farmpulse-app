import { expect, test } from "@playwright/test";

const EXPECTED_TITLES = [
  { path: "/", title: "FarmPulse — AI Crop Companion & Protected Farm Marketplace" },
  { path: "/auth", title: "Login | FarmPulse" },
] as const;

test.describe("SEO head, dynamic titles, Open Graph, favicons & llms.txt (360x800)", () => {
  test("routes render dynamic document titles and expected robots directives", async ({ page }) => {
    for (const route of EXPECTED_TITLES) {
      await page.goto(route.path);
      await expect(page).toHaveTitle(route.title);

      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(hasOverflow).toBe(false);
    }

    await page.goto("/auth");
    const authRobots = await page.locator('meta[name="robots"]').getAttribute("content");
    expect(authRobots).toContain("noindex");
  });

  test("homepage exposes SEO, llms.txt, structured data, Open Graph, Twitter, and favicon tags", async ({
    page,
    request,
  }) => {
    await page.goto("/");

    const description = await page.locator('meta[name="description"]').getAttribute("content");
    expect(description?.length).toBeGreaterThan(40);

    const keywords = await page.locator('meta[name="keywords"]').getAttribute("content");
    expect(keywords).toContain("FarmPulse");

    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    expect(canonical).toBeTruthy();

    const llmsLink = await page
      .locator('link[rel="alternate"][type="text/plain"]')
      .getAttribute("href");
    expect(llmsLink).toContain("/llms.txt");

    const jsonLdRaw = await page.locator('script[type="application/ld+json"]').textContent();
    expect(jsonLdRaw).toBeTruthy();
    const jsonLd = JSON.parse(jsonLdRaw ?? "{}") as {
      "@graph"?: Array<{ "@type"?: string; logo?: string }>;
    };
    const types = (jsonLd["@graph"] ?? []).map((item) => item["@type"]);
    expect(types).toContain("Organization");
    expect(types).toContain("WebSite");
    expect(types).toContain("SoftwareApplication");
    const org = (jsonLd["@graph"] ?? []).find((item) => item["@type"] === "Organization");
    expect(org?.logo).toContain("/logo.svg");

    const ogTitle = await page.locator('meta[property="og:title"]').getAttribute("content");
    const ogDescription = await page
      .locator('meta[property="og:description"]')
      .getAttribute("content");
    const ogSiteName = await page.locator('meta[property="og:site_name"]').getAttribute("content");
    const ogImage = await page.locator('meta[property="og:image"]').getAttribute("content");
    const twitterCard = await page.locator('meta[name="twitter:card"]').getAttribute("content");
    const twitterImage = await page.locator('meta[name="twitter:image"]').getAttribute("content");

    expect(ogTitle).toContain("FarmPulse");
    expect(ogDescription).toBeTruthy();
    expect(ogSiteName).toBe("FarmPulse");
    expect(ogImage).toContain("opengraph-image");
    expect(twitterCard).toBe("summary_large_image");
    expect(twitterImage).toContain("twitter-image");

    const ogUrl = new URL(ogImage ?? "", "http://127.0.0.1:3000");
    const ogRes = await request.get(`${ogUrl.pathname}${ogUrl.search}`);
    expect(ogRes.status()).toBe(200);
    expect(ogRes.headers()["content-type"]).toContain("image/png");

    const twUrl = new URL(twitterImage ?? "", "http://127.0.0.1:3000");
    const twRes = await request.get(`${twUrl.pathname}${twUrl.search}`);
    expect(twRes.status()).toBe(200);
    expect(twRes.headers()["content-type"]).toContain("image/png");

    const iconHref = await page.locator('link[rel="icon"]').first().getAttribute("href");
    const appleIconHref = await page.locator('link[rel="apple-touch-icon"]').getAttribute("href");
    expect(iconHref).toContain("/icon.svg");
    expect(appleIconHref).toContain("/apple-icon");

    const iconRes = await request.get(iconHref ?? "");
    expect(iconRes.status()).toBe(200);
    expect(iconRes.headers()["content-type"]).toContain("image/svg+xml");

    const appleRes = await request.get(appleIconHref ?? "");
    expect(appleRes.status()).toBe(200);
    expect(appleRes.headers()["content-type"]).toContain("image/png");
  });

  test("serves llms.txt, logo.svg, robots.txt, and sitemap.xml", async ({ request }) => {
    const llmsRes = await request.get("/llms.txt");
    expect(llmsRes.status()).toBe(200);
    const llmsText = await llmsRes.text();
    expect(llmsText).toContain("# FarmPulse");
    expect(llmsText).toContain("https://farmpulse.app/");
    expect(llmsText).toContain("FAQ");

    const logoRes = await request.get("/logo.svg");
    expect(logoRes.status()).toBe(200);
    expect(logoRes.headers()["content-type"]).toContain("image/svg+xml");

    const robotsRes = await request.get("/robots.txt");
    expect(robotsRes.status()).toBe(200);
    const robotsText = await robotsRes.text();
    expect(robotsText).toContain("Allow: /llms.txt");
    expect(robotsText).toContain("sitemap.xml");

    const sitemapRes = await request.get("/sitemap.xml");
    expect(sitemapRes.status()).toBe(200);
    const sitemapText = await sitemapRes.text();
    expect(sitemapText).toContain("<loc>https://farmpulse.app/</loc>");
    expect(sitemapText).not.toContain("/pricing");
    expect(sitemapText).not.toContain("/about");
    expect(sitemapText).not.toContain("/faq");
  });

  test("serves PWA web app manifest linked in head with valid brand icons", async ({
    page,
    request,
  }) => {
    await page.goto("/");
    const manifestHref = await page.locator('link[rel="manifest"]').getAttribute("href");
    expect(manifestHref).toBe("/manifest.webmanifest");

    const res = await request.get(manifestHref ?? "");
    expect(res.status()).toBe(200);
    const body = (await res.json()) as {
      short_name?: string;
      display?: string;
      theme_color?: string;
      start_url?: string;
      icons?: Array<{ src: string }>;
    };

    expect(body.short_name).toBe("FarmPulse");
    expect(body.display).toBe("standalone");
    expect(body.theme_color).toBe("#15803d");
    expect(body.start_url).toBe("/");
    expect(body.icons?.length).toBeGreaterThanOrEqual(2);

    for (const icon of body.icons ?? []) {
      const iconRes = await request.get(icon.src);
      expect(iconRes.status(), `Expected 200 for manifest icon ${icon.src}`).toBe(200);
    }
  });
});
