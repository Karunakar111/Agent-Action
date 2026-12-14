import type { Metadata } from "next";
import { PoliciesPage } from "@/components/OpsPages";

export const metadata: Metadata = {
  title: "Policies — Agent Action",
  description: "How much the agent may do on its own, per kind of action.",
};

export default function Page() {
  return <PoliciesPage />;
}
