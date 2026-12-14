import type { Metadata, Viewport } from "next";
import "mapbox-gl/dist/mapbox-gl.css";
import "../styles/colors_and_type.css";
import "../styles/global.css";

export const metadata: Metadata = {
  title: process.env.NEXT_PUBLIC_APP_TITLE || "Experience Tracker",
  robots: { index: false, follow: false },
  icons: { icon: "/favicon.svg" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // Browser extensions inject attributes onto <html> before hydration; don't warn about them.
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
