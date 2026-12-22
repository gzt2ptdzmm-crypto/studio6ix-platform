import "@fontsource/anton/latin.css";
import "@fontsource-variable/manrope";
import "./style.css";
import { studioMetadata } from "./seo";
export const metadata = studioMetadata;
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-CA">
      <body>{children}</body>
    </html>
  );
}
