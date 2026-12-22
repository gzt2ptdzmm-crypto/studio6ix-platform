import type { MetadataRoute } from "next";
import { indexableOrigin } from "./seo";
export default function sitemap(): MetadataRoute.Sitemap {
  return indexableOrigin ? [{url:indexableOrigin+"/"}] : [];
}
