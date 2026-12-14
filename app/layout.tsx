import type { Metadata } from "next";
import localFont from "next/font/local";
import { ConsoleProvider } from "@/components/ConsoleProvider";
import { getQueue, getTrail } from "@/lib/events";
import "./globals.css";

/*
  Self-hosted, so the build never depends on a font CDN. IBM Plex for the
  interface and the data (an industrial face with a real mono sibling),
  Barlow Condensed for labels, set like control-room signage.
*/
const plexSans = localFont({
  src: "./fonts/plex-sans-var.woff2",
  variable: "--font-plex-sans",
  weight: "100 700",
  display: "swap",
});

const plexMono = localFont({
  src: [
    { path: "./fonts/ibm-plex-mono-latin-400-normal.woff2", weight: "400" },
    { path: "./fonts/ibm-plex-mono-latin-500-normal.woff2", weight: "500" },
  ],
  variable: "--font-plex-mono",
  display: "swap",
});

const barlowCondensed = localFont({
  src: [
    { path: "./fonts/barlow-condensed-latin-500-normal.woff2", weight: "500" },
    { path: "./fonts/barlow-condensed-latin-600-normal.woff2", weight: "600" },
  ],
  variable: "--font-barlow-condensed",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://agent-action.vercel.app"),
  title: {
    default: "Agent Action — human oversight for autonomous operations",
    template: "%s",
  },
  description:
    "A human-in-the-loop console where an AI agent monitors camera events and recommends operational actions. The operator makes the final decision.",
  applicationName: "Agent Action",
  authors: [{ name: "Karunakar Kadari", url: "https://www.uxkaka.com" }],
  creator: "Karunakar Kadari",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plexSans.variable} ${plexMono.variable} ${barlowCondensed.variable} h-full antialiased`}
    >
      {/*
        The window does not scroll. Panels own their own scrolling, so a
        pinned action row is a real footer rather than something floating
        over content it may be hiding.
      */}
      <body className="flex h-full flex-col overflow-hidden">
        {/*
          The session lives above the routes. A decision made on the queue has
          to still be there after navigating to the trail, and an undo window
          opened on the queue has to keep running while it is read.
        */}
        <ConsoleProvider events={getQueue()} seed={getTrail()}>
          {children}
        </ConsoleProvider>
      </body>
    </html>
  );
}
