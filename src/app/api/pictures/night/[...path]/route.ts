import { assertFilms } from "@/lib/content/films";
import { assertPictures, listPictures, listProjectPictures, readPicture } from "@/lib/content/pictures";
import { goldPicture } from "@/lib/pictures/night";

// Made once per deploy, only for pictures named in the content.
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  // Runs during every build, so a missing file stops it before anything is live.
  assertPictures(listPictures());
  assertFilms();
  return listProjectPictures().map(({ src }) => ({ path: src.split("/").filter(Boolean) }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const src = `/${(await params).path.map(decodeURIComponent).join("/")}`;
  if (!listProjectPictures().some((p) => p.src === src)) return new Response(null, { status: 404 });
  const picture = await goldPicture(readPicture(src));
  return new Response(new Uint8Array(picture), {
    headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=0, must-revalidate" },
  });
}
