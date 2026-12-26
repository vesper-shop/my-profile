const MEMOS = "https://memos.kawa.ee";
const COUNT = 6;
const LENGTH = 160;

type Memo = { text: string; url: string; date: string; tags: string[] };
type MemoPage = { memos: { id: string; content: string; tags: string[]; createdAt: string }[] };

/** Without a login the API lists public memos only. Pinned ones come first, however old. */
export async function latestMemos(): Promise<Memo[]> {
  const source = `${MEMOS}/api/memos?limit=${2 * COUNT}`;
  const response = await fetch(source);
  if (!response.ok) throw new Error(`${source} answered ${response.status}`);
  const { memos }: MemoPage = await response.json();
  if (memos.length === 0) throw new Error(`${source} lists no memos`);
  return memos
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, COUNT)
    .map(({ id, content, tags, createdAt }) => {
      const text = Array.from(
        content
          .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
          .replace(/#[\p{L}\p{N}_-]+/gu, "")
          .replace(/[#*_~`>]/g, "")
          .replace(/\s+/g, " ")
          .trim(),
      );
      return {
        text: text.length > LENGTH ? `${text.slice(0, LENGTH).join("")}…` : text.join(""),
        url: `${MEMOS}/memo/${id}`,
        date: createdAt.slice(0, 10).replaceAll("-", "."),
        tags,
      };
    });
}
