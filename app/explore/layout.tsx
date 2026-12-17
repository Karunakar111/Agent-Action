import type { Metadata } from "next";
import "./explore.css";

export const metadata: Metadata = {
  title: "Visual directions — Agent Action",
  robots: { index: false, follow: false },
};

/** Phase 3 explorations. Temporary routes, not linked from the product. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</div>;
}
