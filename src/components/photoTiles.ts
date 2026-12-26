import { latestPhotos } from "../data/photos";
import { masonry } from "./masonry";

const FEWEST = 10;

/** Grid rows as tall as one column is wide. */
export const ROWS = 30;

/** Landscape and portrait photos in turns, as many of the newest as fill the columns most evenly. */
export async function photoTiles() {
  const photos = await latestPhotos();
  const layouts = photos
    .map((_, index) => photos.slice(0, index + 1))
    .slice(Math.min(FEWEST, photos.length) - 1)
    .map((newest) => {
      const landscapes = newest.filter(({ width, height }) => width > height);
      const portraits = newest.filter(({ width, height }) => width <= height);
      const mixed = newest.flatMap((_, turn) => [
        ...landscapes.slice(turn, turn + 1),
        ...portraits.slice(turn, turn + 1),
      ]);
      return masonry(mixed, ({ width, height }) => (ROWS * height) / width, { narrow: 3, wide: 4 });
    });
  return layouts.reduce((best, next) => (next.change < best.change ? next : best)).items;
}
