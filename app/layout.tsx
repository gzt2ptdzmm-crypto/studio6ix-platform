import "@fontsource/anton/latin.css";
import "@fontsource-variable/manrope";
import "./style.css";
export const metadata = {
  ...(process.env.NEXT_PUBLIC_STAGING === "true"
    ? { robots: { index: false, follow: false } }
    : {}),
  title: "STUDIO 6IX — Barber Studio in Caledon, Ontario",
  description:
    "Barbering, style and precision in Caledon, Ontario. Explore services and reserve your chair at Studio 6IX.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-CA">
      <body>{children}</body>
    </html>
  );
}
