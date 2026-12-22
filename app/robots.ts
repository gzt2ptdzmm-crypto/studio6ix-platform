import type { MetadataRoute } from "next";
import { indexableOrigin } from "./seo";
export default function robots(): MetadataRoute.Robots {
  if (!indexableOrigin) return {rules:{userAgent:"*",disallow:"/"}};
  return {
    rules:{userAgent:"*",allow:"/",disallow:["/admin","/api/","/health","/book","/studio/studio-6ix"]},
    sitemap:indexableOrigin+"/sitemap.xml",
  };
}
