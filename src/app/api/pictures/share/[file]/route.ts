import { getAllProjects } from "@/lib/content/projects";
import { sharePicture } from "@/lib/pictures/share";

// Made once per deploy, one for each published project and language.
export const dynamic = "force-static";
export const dynamicParams = false;

const LOCALES = ["en", "ar"] as const;

export function generateStaticParams() {
  return getAllProjects().flatMap(({ slug }) => LOCALES.map((locale) => ({ file: `${slug}-${locale}.jpg` })));
}

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const [, slug, locale] = file.match(/^(.+)-(en|ar)\.jpg$/) ?? [];
  const project = getAllProjects().find((p) => p.slug === slug);
  if (!project) return new Response(null, { status: 404 });
  const picture = await sharePicture(project, locale as (typeof LOCALES)[number]);
  return new Response(new Uint8Array(picture), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=0, must-revalidate" },
  });
}
