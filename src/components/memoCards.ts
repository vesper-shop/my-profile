import { latestMemos } from "../data/memos";
import { masonry } from "./masonry";

const LINE_WIDTH = 21;

/** The newest memos as cards; a row is one line, and three hold the tags, the date, and the space. */
export async function memoCards() {
  const { items } = masonry(
    await latestMemos(),
    ({ text }) => {
      // Two ASCII characters are about as wide as one Chinese character.
      const width = text.replace(/\p{ASCII}{2}/gu, "-").length;
      return Math.max(2, Math.ceil(width / LINE_WIDTH)) + 3;
    },
    { narrow: 1, wide: 2 },
  );
  return items;
}
