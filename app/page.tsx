import type { Metadata } from "next";
import { Story } from "@/components/story/Story";

const TITLE = "Would you approve this? Agent Action";
const DESCRIPTION =
  "An interactive prototype of human oversight for an AI agent: review the evidence, then decide. Self-initiated concept by Karunakar Kadari.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  authors: [{ name: "Karunakar Kadari", url: "https://www.uxkaka.com" }],
  creator: "Karunakar Kadari",
  openGraph: { title: TITLE, description: DESCRIPTION, type: "website", siteName: "Agent Action", url: "https://agent-action.vercel.app/" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const p = await searchParams;
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <Story initial={p.step === "evidence" ? "evidence" : "open"} />
    </div>
  );
}
