import { expect, test as base } from "@playwright/test";
import { EFFECT } from "../src/data/profile";

/** Pages without the network: other sites stay unasked, and a script error fails the test. */
const test = base.extend({
  page: async ({ page, baseURL }, use) => {
    const errors: Error[] = [];
    page.on("pageerror", (error) => errors.push(error));
    await page.route(
      (url) => url.origin !== baseURL,
      (route) => route.abort(),
    );
    await use(page);
    expect(errors).toEqual([]);
  },
});

for (const { path, lang, work, next } of [
  { path: "/", lang: "en", work: "Work", next: "/zh/" },
  { path: "/zh/", lang: "zh-CN", work: "工作", next: "/ja/" },
  { path: "/ja/", lang: "ja", work: "職歴", next: "/" },
]) {
  test(`${path} is readable by people, search engines and agents`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await expect(page.locator("link[rel=canonical]")).toHaveAttribute(
      "href",
      `https://kawa.ee${path}`,
    );
    expect(await page.locator("link[hreflang]").count()).toBeGreaterThanOrEqual(4);
    const data = await page.locator('script[type="application/ld+json"]').textContent();
    expect(JSON.parse(String(data))).toMatchObject({ "@type": "ProfilePage", inLanguage: lang });

    const markdown = await (await page.request.get(`${path}index.md`)).text();
    const headings = await page.locator("main h2").allTextContents();
    expect(headings[0]).toBe(work);
    for (const heading of headings.slice(0, 3)) expect(markdown).toContain(`## ${heading}\n`);

    await page.locator("footer a[hreflang]").click();
    await expect(page).toHaveURL(next);
  });
}

test("the theme follows the system until it is chosen, and is remembered", async ({ page }) => {
  const html = page.locator("html");
  await page.goto("/");
  await expect(html).not.toHaveClass("dark");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(html).toHaveClass("dark");
  await page.locator("[data-theme-toggle]").click();
  await expect(html).not.toHaveClass("dark");
  await page.reload();
  await expect(html).not.toHaveClass("dark");
});

test("snow falls unless motion is unwelcome", async ({ page }) => {
  test.skip(EFFECT !== "snow");
  const painted = () =>
    page.locator("canvas[data-snow]").evaluate((canvas: HTMLCanvasElement) => {
      const { data } = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
      return data.some((value) => value > 0);
    });
  await page.goto("/");
  await expect.poll(painted).toBe(true);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await page.waitForTimeout(300);
  expect(await painted()).toBe(false);
});

test("the site card is copied for a friend's list", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  await page.locator("[data-link-copy]").click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    "url: https://kawa.ee/",
  );
});

test("other addresses are not found, and what agents look for is there", async ({ page }) => {
  const missing = await page.goto("/nowhere");
  expect(missing!.status()).toBe(404);
  await expect(page.getByText("This page does not exist.")).toBeVisible();
  for (const file of [
    "/llms.txt",
    "/robots.txt",
    "/sitemap.xml",
    "/.well-known/ai-catalog.json",
    "/.well-known/agent-skills/index.json",
  ])
    expect((await page.request.get(file)).status(), file).toBe(200);
});
