import localFont from "next/font/local";

/**
 * Self-hosted fonts. All are under the SIL Open Font License (see the
 * LICENSE files beside them). Hosting them here removes the build's
 * dependency on Google Fonts.
 *
 * Instrument Sans is the interface face and Instrument Serif the story's
 * one display line. Geist Mono sets the camera's on-screen text. Geist is
 * kept for the drawn camera stills.
 */
export const geist = localFont({
  src: "./fonts/geist-latin-wght-normal.woff2",
  variable: "--font-geist-sans",
  weight: "100 900",
  display: "swap",
});

export const geistMono = localFont({
  src: "./fonts/geist-mono-latin-wght-normal.woff2",
  variable: "--font-geist-mono",
  weight: "100 900",
  display: "swap",
});

export const instrumentSans = localFont({
  src: "./fonts/instrument-sans-latin-wght-normal.woff2",
  variable: "--font-instrument-sans",
  weight: "400 700",
  display: "swap",
});

export const instrumentSerif = localFont({
  src: [
    { path: "./fonts/instrument-serif-latin-400-normal.woff2", style: "normal", weight: "400" },
    { path: "./fonts/instrument-serif-latin-400-italic.woff2", style: "italic", weight: "400" },
  ],
  variable: "--font-instrument-serif",
  display: "swap",
  preload: false,
});

export const fontVariables = [
  geist,
  geistMono,
  instrumentSans,
  instrumentSerif,
]
  .map((f) => f.variable)
  .join(" ");
