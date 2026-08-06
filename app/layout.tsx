import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ConsoleProvider } from "@/components/ConsoleProvider";
import { getQueue, getTrail } from "@/lib/events";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Agent console — triage",
  description: "An agent proposes an action. An operator decides.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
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
