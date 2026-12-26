import { expect, test as base } from "@playwright/test";
import { EFFECT } from "../src/data/profile";

const MOMENT = "https://moment.kawa.ee";
const PHOTO = {
  id: "new",
  title: "New photo",
  thumbnailUrl: "/new.jpg",
  width: 300,
  height: 400,
  date: "2030-01-02T00:00:00.000Z",
};
const MEMOS = "https://memos.kawa.ee";
const MEMO = {
  id: "new",
  content: "**New** [memo](https://example.com) & more\n\n#life",
  tags: ["life"],
  createdAt: "2030-01-02T00:00:00.000Z",
};
const headers = { "access-control-allow-origin": "*" };

/** Pages without the network: only moment and memos answer, and a script error fails the test. */
const test = base.extend({
  page: async ({ page, baseURL }, use) => {
    const errors: Error[] = [];
    page.on("pageerror", (error) => errors.push(error));
    await page.route(
      (url) => url.origin !== baseURL,
      (route) => route.abort(),
    );
    await page.route(`${MOMENT}/api/photos?*`, (route) =>
      route.fulfill({ json: { photos: [PHOTO] }, headers }),
    );
    await page.route(`${MEMOS}/api/memos?*`, (route) =>
      route.fulfill({ json: { memos: [MEMO] }, headers }),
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
    for (const heading of headings.slice(0, 5)) expect(markdown).toContain(`## ${heading}\n`);

    await page.locator("footer a[hreflang]").click();
    await expect(page).toHaveURL(next);
  });
}

test("new photos join those from the build", async ({ page }) => {
  const html = await (await page.request.get("/")).text();
  const id = /\?photo=([\w-]+)/.exec(html)?.[1];
  await page.route(`${MOMENT}/api/photos?*`, (route) =>
    route.fulfill({
      json: {
        photos: [PHOTO, { ...PHOTO, id: "next" }, { ...PHOTO, id, title: "Renamed", width: 500 }],
      },
      headers,
    }),
  );
  await page.goto("/");
  const photos = page.locator("[data-photos] a");
  await expect(photos).toHaveCount(3);
  const [landscape, portrait, last] = await photos.all();
  await expect(landscape!).toHaveAccessibleName("Renamed");
  await expect(landscape!.locator("img")).toHaveAttribute("src", /^\/_astro\/.+\.webp$/);
  await expect(portrait!).toHaveAttribute("href", `${MOMENT}/?photo=new`);
  await expect(portrait!).toHaveAccessibleName("New photo");
  await expect(portrait!.locator("img")).toHaveJSProperty("currentSrc", `${MOMENT}/new.jpg`);
  await expect(last!).toHaveAttribute("href", `${MOMENT}/?photo=next`);
});

test("new memos join those from the build", async ({ page }) => {
  const built = await (await page.request.get("/index.md")).text();
  const id = /memos\.kawa\.ee\/memo\/([\w-]+)/.exec(built)?.[1];
  const pinned = {
    ...MEMO,
    id,
    content: "Edited",
    tags: [],
    createdAt: "2030-01-01T00:00:00.000Z",
  };
  await page.route(`${MEMOS}/api/memos?*`, (route) =>
    route.fulfill({ json: { memos: [pinned, MEMO] }, headers }),
  );
  await page.goto("/");
  const memos = page.locator("[data-memos] a");
  await expect(memos).toHaveCount(2);
  await expect(memos.first()).toHaveAttribute("href", `${MEMOS}/memo/new`);
  await expect(memos.first()).toHaveText("New memo & more#life2030.01.02");
  await expect(memos.last()).toHaveText("Edited2030.01.01");
});

for (const { width, columns } of [
  { width: 390, columns: [3, 1] },
  { width: 1280, columns: [4, 2] },
]) {
  test(`photos and memos end level at ${width}px`, async ({ page }) => {
    const photos = Array.from({ length: 15 }, (_, index) => ({
      ...PHOTO,
      id: `${index}`,
      width: index % 3 === 0 ? 300 : 500,
    }));
    const memos = Array.from({ length: 6 }, (_, index) => ({
      ...MEMO,
      id: `${index}`,
      content: "字".repeat(150 - 25 * index),
    }));
    await page.route(`${MOMENT}/api/photos?*`, (route) =>
      route.fulfill({ json: { photos }, headers }),
    );
    await page.route(`${MEMOS}/api/memos?*`, (route) =>
      route.fulfill({ json: { memos }, headers }),
    );
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(page.locator(`[data-photos] a[href$="=0"]`)).toHaveCount(1);
    await expect(page.locator(`[data-memos] a[href$="/4"]`)).toHaveCount(1);
    const ends = await page.locator("[data-photos], [data-memos]").evaluateAll((lists) =>
      lists.map((list) => {
        const bottoms = new Map<number, number>();
        for (const link of list.querySelectorAll("a")) {
          const { left, bottom } = link.getBoundingClientRect();
          bottoms.set(Math.round(left), Math.round(bottom));
        }
        return [...bottoms.values()];
      }),
    );
    expect(ends.map((list) => list.length)).toEqual(columns);
    for (const list of ends) expect(new Set(list).size).toBe(1);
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
