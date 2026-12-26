import type { APIRoute, GetStaticPaths } from "astro";
import { ARTICLES } from "../data/articles";
import { EDUCATION, WORK } from "../data/experience";
import { latestMemos } from "../data/memos";
import { latestPhotos } from "../data/photos";
import { PROFILE } from "../data/profile";
import { LOCALE_META, LOCALES, STRINGS, type Locale } from "../i18n";

export const getStaticPaths = (() =>
  LOCALES.map((locale) => ({
    params: { page: `${LOCALE_META[locale].path.slice(1)}index` },
    props: { locale },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ locale: Locale }> = async ({ props: { locale } }) => {
  const t = STRINGS[locale];
  const [photos, memos] = await Promise.all([latestPhotos(), latestMemos()]);
  const lines = [
    `# ${PROFILE.handle}`,
    "",
    `> ${t.meta.description}`,
    "",
    `${PROFILE.name} · ${t.hero.role}`,
    "",
    t.about.tagline.replace("{university}", "UoN"),
    ...[
      { heading: t.experience.work, entries: WORK },
      { heading: t.experience.education, entries: EDUCATION },
    ].flatMap(({ heading, entries }) => [
      "",
      `## ${heading}`,
      "",
      ...entries.map(
        ({ id, url, dates }) =>
          `- [${t.experience[id].name}](${url}): ${t.experience[id].role}, ${dates}`,
      ),
    ]),
    "",
    `## ${t.articles.heading}`,
    "",
    ...ARTICLES[locale].map(({ title, url, date }) => `- [${title}](${url}) (${date})`),
    "",
    `## ${t.photos.heading}`,
    "",
    ...photos.map(({ title, url, date }) => `- [${title}](${url}) (${date})`),
    "",
    `## ${t.memos.heading}`,
    "",
    ...memos.map(({ text, url, date }) => `- [${date}](${url}): ${text}`),
    "",
    `## ${t.connect.heading}`,
    "",
    ...PROFILE.links.map(({ name, url }) => `- [${name}](${url})`),
    `- [${t.connect.email}](mailto:${PROFILE.email})`,
    "- [llms.txt](https://kawa.ee/llms.txt)",
    "",
  ];
  return new Response(lines.join("\n"));
};
