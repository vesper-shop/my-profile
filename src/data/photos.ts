const MOMENT = "https://moment.kawa.ee";
const COUNT = 15;

type Photo = {
  title: string;
  url: string;
  image: string;
  width: number;
  height: number;
  date: string;
};
type PhotoPage = {
  photos: {
    id: string;
    title: string;
    thumbnailUrl: string;
    width: number;
    height: number;
    date: string;
  }[];
};

export async function latestPhotos(): Promise<Photo[]> {
  const source = `${MOMENT}/api/photos?limit=${COUNT}`;
  const response = await fetch(source);
  if (!response.ok) throw new Error(`${source} answered ${response.status}`);
  const { photos }: PhotoPage = await response.json();
  if (photos.length === 0) throw new Error(`${source} lists no photos`);
  return photos.map(({ id, title, thumbnailUrl, width, height, date }) => ({
    title,
    url: `${MOMENT}/?photo=${id}`,
    image: `${MOMENT}${thumbnailUrl}`,
    width,
    height,
    date: date.slice(0, 10).replaceAll("-", "."),
  }));
}
