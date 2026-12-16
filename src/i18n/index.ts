import { home as en } from "./en";
import { home as ja } from "./ja";
import { home as zh } from "./zh";

export const LOCALES = ["en", "zh", "ja"] as const;

export type Locale = (typeof LOCALES)[number];

export const STRINGS = { en, zh, ja };

export const LOCALE_META: Record<
  Locale,
  { label: string; lang: string; path: string; ogLocale: string }
> = {
  en: { label: "English", lang: "en", path: "/", ogLocale: "en_US" },
  zh: { label: "中文", lang: "zh-CN", path: "/zh/", ogLocale: "zh_CN" },
  ja: { label: "日本語", lang: "ja", path: "/ja/", ogLocale: "ja_JP" },
};
