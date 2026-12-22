import type { Metadata } from "next";
import { business } from "./business";
import { booksyUrl } from "./booking-mode";

// Keep all preview/temporary hosts out of search until the owner-controlled HTTPS
// origin is deployed and verified. These two non-secret variables are build inputs.
const requestedOrigin = process.env.NEXT_PUBLIC_SITE_ORIGIN?.trim() || "";
function verifiedOrigin() {
  try {
    const u = new URL(requestedOrigin);
    if (u.protocol !== "https:" || u.username || u.password || u.port ||
        u.pathname !== "/" || u.search || u.hash ||
        !["studio6ixbarber.ca", "www.studio6ixbarber.ca"].includes(u.hostname)) return null;
    return u.origin;
  } catch { return null; }
}
export const indexableOrigin =
  process.env.NEXT_PUBLIC_STAGING !== "true" &&
  process.env.NEXT_PUBLIC_INDEX_SITE === "true" ? verifiedOrigin() : null;
const title = "Studio 6IX Barbershop | Caledon, Ontario";
const description =
  "Studio 6IX on Dougall Avenue in Caledon. Explore haircuts, fades and beard grooming, and reserve an appointment through Booksy.";
export const studioMetadata: Metadata = {
  title,
  description,
  robots: indexableOrigin ? {index:true,follow:true} : {index:false,follow:false},
  ...(indexableOrigin ? {
    metadataBase: new URL(indexableOrigin),
    alternates: {canonical:"/"},
    openGraph: {
      title,description,siteName:"Studio 6IX",type:"website",locale:"en_CA",
      url:indexableOrigin,
      images:[{url:"/social-preview.png",width:1600,height:1000,alt:"Studio 6IX CN Tower wordmark"}],
    },
    twitter: {card:"summary_large_image",title,description,images:["/social-preview.png"]},
  } : {}),
};
export function localBusinessJsonLd() {
  if (!indexableOrigin) return null;
  // Postal code conflicts between sources; omit. Likewise omit unconfirmed hours
  // and review totals, and never pass off concept imagery as actual premises.
  return {
    "@context":"https://schema.org",
    "@type":"HairSalon",
    "@id":indexableOrigin+"/#studio",
    name:business.name,
    url:indexableOrigin+"/",
    telephone:business.phone,
    email:business.email,
    address:{
      "@type":"PostalAddress",
      streetAddress:business.streetAddress,
      addressLocality:business.locality,
      addressRegion:business.region,
      addressCountry:"CA",
    },
    hasMap:business.maps,
    sameAs:[booksyUrl],
  };
}
