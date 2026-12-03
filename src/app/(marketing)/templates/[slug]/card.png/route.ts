import { getTemplates } from "@/lib/templates";
import Image from "../opengraph-image";

/**
 * The template's share card at a fixed address (/templates/<slug>/card.png),
 * for the sitemap and the Product data. Next serves the opengraph-image itself
 * at a path with a build hash on the end, which can't be linked to from here.
 */
export async function generateStaticParams() {
  return (await getTemplates()).map((t) => ({ slug: t.slug }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  return Image({ params });
}
