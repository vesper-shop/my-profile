/**
 * Places a list for the `masonry` class: each item goes to the column that is shortest so far, then
 * the columns are scaled to the same length. `change` is the largest scaling this took.
 */
export function masonry<Item>(
  list: readonly Item[],
  heightOf: (item: Item) => number,
  columnCounts: { narrow: number; wide: number },
) {
  const items = list.map((item) => ({ ...item, style: "" }));
  let change = 0;
  for (const [window, count] of Object.entries(columnCounts)) {
    const columns = Array.from({ length: count }, (_, index) => ({ line: index + 1, height: 0 }));
    const spans = items.map((item) => {
      const column = columns.reduce((shortest, next) =>
        next.height < shortest.height ? next : shortest,
      );
      const top = column.height;
      column.height += heightOf(item);
      return { item, column, top, bottom: column.height };
    });
    const rows = Math.round(columns.reduce((sum, { height }) => sum + height, 0) / count);
    for (const { item, column, top, bottom } of spans) {
      const start = Math.round((top / column.height) * rows) + 1;
      const end = Math.round((bottom / column.height) * rows) + 1;
      item.style += `--${window}-area: ${start} / ${column.line} / ${end}; --${window}-rows: ${end - start}; `;
    }
    change = Math.max(change, ...columns.map(({ height }) => Math.abs(rows / height - 1)));
  }
  return { items, change };
}
