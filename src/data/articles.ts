import type { Locale } from "../i18n";

// The blog sends no CORS headers, so the browser cannot read the feeds itself.
const FEEDS: Record<Locale, { url: string; language: string }> = {
  en: { url: "https://blog.kawa.ee/rss.xml?lang=en", language: "en" },
  zh: { url: "https://blog.kawa.ee/rss.xml", language: "zh-CN" },
  ja: { url: "https://blog.kawa.ee/rss.xml?lang=ja", language: "ja" },
};
const COUNT = 5;

type Article = { title: string; url: string; date: string };

const ENTITIES = new Map([
  ["amp", "&"],
  ["lt", "<"],
  ["gt", ">"],
  ["quot", '"'],
  ["apos", "'"],
]);

function readTag(source: string, xml: string, tag: string): string {
  const value = new RegExp(`<${tag}>([^<]*)</${tag}>`).exec(xml)?.[1];
  if (value === undefined) throw new Error(`${source} has no <${tag}> where one is needed`);
  return value.replace(/&(\w+);/g, (entity, name: string) => {
    const character = ENTITIES.get(name);
    if (character === undefined) throw new Error(`${source} uses the unknown entity ${entity}`);
    return character;
  });
}

async function readFeed(feed: { url: string; language: string }): Promise<Article[]> {
  const response = await fetch(feed.url);
  if (!response.ok) throw new Error(`${feed.url} answered ${response.status}`);
  const xml = await response.text();
  const language = readTag(feed.url, xml, "language");
  if (language !== feed.language) {
    throw new Error(`${feed.url} is in ${language}, not ${feed.language}`);
  }
  const articles = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, COUNT).map((match) => {
    const item = match[1];
    if (item === undefined) throw new Error(`${feed.url} has an empty <item>`);
    const published = new Date(readTag(feed.url, item, "pubDate"));
    return {
      title: readTag(feed.url, item, "title"),
      url: readTag(feed.url, item, "link"),
      date: published.toISOString().slice(0, 10).replaceAll("-", "."),
    };
  });
  if (articles.length === 0) throw new Error(`${feed.url} lists no articles`);
  return articles;
}

const [en, zh, ja] = await Promise.all([
  readFeed(FEEDS.en),
  readFeed(FEEDS.zh),
  readFeed(FEEDS.ja),
]);

export const ARTICLES: Record<Locale, readonly Article[]> = { en, zh, ja };
