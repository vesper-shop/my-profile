const PADDING = 5;

/** Fades a full-page layer out around the text and icons of the page. */
export function maskText(layer: HTMLElement) {
  const main = document.querySelector("main");
  if (main === null) throw new Error("The page has no main element");

  const update = () => {
    const origin = layer.getBoundingClientRect();
    // The hand-drawn underline sits in an oversized SVG that is mostly empty.
    const icons = [...main.querySelectorAll("svg:not(.rough-annotation)")];
    const boxes = icons.map((icon) => icon.getBoundingClientRect());
    const range = document.createRange();
    const texts = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      range.selectNodeContents(texts.currentNode);
      const { parentElement } = texts.currentNode;
      if (parentElement === null) continue;
      // Truncated text reports its full width, so it is cut at its parent.
      const { right } = parentElement.getBoundingClientRect();
      for (const line of range.getClientRects()) {
        const width = Math.min(line.right, right) - line.left;
        boxes.push(new DOMRect(line.left, line.top, width, line.height));
      }
    }
    const holes = boxes
      .filter((box) => box.width > 0 && box.height > 0)
      .map((box) => {
        const x = Math.round(box.x - origin.x - PADDING);
        const y = Math.round(box.y - origin.y - PADDING);
        const width = Math.round(box.width + PADDING * 2);
        const height = Math.round(box.height + PADDING * 2);
        return `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="8"/>`;
      });
    const size = `width="${origin.width}" height="${origin.height}"`;
    const image = `<svg xmlns="http://www.w3.org/2000/svg" ${size}><filter id="b"><feGaussianBlur stdDeviation="4"/></filter><mask id="m"><rect ${size} fill="#fff"/><g filter="url(#b)">${holes.join("")}</g></mask><rect ${size} mask="url(#m)"/></svg>`;
    layer.style.maskImage = `url("data:image/svg+xml,${encodeURIComponent(image)}")`;
  };

  new ResizeObserver(update).observe(layer);
  main.addEventListener("animationend", update);
  document.fonts.addEventListener("loadingdone", update);
}
