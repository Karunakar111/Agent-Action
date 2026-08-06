import type { Metadata } from "next";
import { TrailPage } from "@/components/TrailPage";

export const metadata: Metadata = {
  title: "Agent console — trail",
  description: "Every decision an operator made, and what the agent had proposed.",
};

export default function Page() {
  // Entries come from the provider in the layout: the seeded shift history
  // plus anything decided in this session, which a server component here
  // could not see.
  return <TrailPage />;
}
