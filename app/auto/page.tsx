import type { Metadata } from "next";
import { AutoHandledPage } from "@/components/OpsPages";

export const metadata: Metadata = {
  title: "Auto-handled — Agent Action",
  description: "Actions the agent took on its own because a policy allowed it.",
};

export default function Page() {
  return <AutoHandledPage />;
}
