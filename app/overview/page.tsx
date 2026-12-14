import type { Metadata } from "next";
import { OverviewPage } from "@/components/OpsPages";

export const metadata: Metadata = {
  title: "Overview — Agent Action",
  description: "Shift summary: what is waiting, what the agent handled, and camera health.",
};

export default function Page() {
  return <OverviewPage />;
}
