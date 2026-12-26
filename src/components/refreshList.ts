/**
 * Brings a list from the build up to date. Entries already on the page keep their element, so
 * their images are not downloaded again; new ones start as a copy of the first.
 */
export function refreshList<Entry extends { url: string; style: string }>(
  list: Element,
  entries: readonly Entry[],
  fill: (item: HTMLLIElement, entry: Entry, isNew: boolean) => void,
) {
  const sample = list.querySelector("li");
  if (sample === null) throw new Error("The list is empty");
  const items = entries.map((entry) => {
    const built = list.querySelector<HTMLLIElement>(`li:has(> a[href="${entry.url}"])`);
    const item = built === null ? document.importNode(sample, true) : built;
    const link = item.querySelector("a");
    if (link === null) throw new Error("A list item has no link");
    item.style.cssText = entry.style;
    link.href = entry.url;
    fill(item, entry, built === null);
    return item;
  });
  list.replaceChildren(...items);
}
