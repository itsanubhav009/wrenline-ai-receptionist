import type { MetadataRoute } from "next"
import { siteUrl } from "@/lib/site"

/** Wrenline is a product, not a sample business, so it is indexable. */
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/" }], sitemap: `${siteUrl}/sitemap.xml` }
}
