import { PORTRAIT_VARIANTS, portraitVariant, type PortraitVariant } from "@/lib/pictures/portrait";

// Made once per deploy from the portrait in content/profile.json.
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return PORTRAIT_VARIANTS.map((variant) => ({ variant }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ variant: string }> }) {
  const { variant } = await params;
  if (!(PORTRAIT_VARIANTS as readonly string[]).includes(variant)) return new Response(null, { status: 404 });
  const picture = await portraitVariant(variant as PortraitVariant);
  return new Response(new Uint8Array(picture), {
    headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=0, must-revalidate" },
  });
}
