import type { Metadata } from "next";
import { CamerasPage } from "@/components/OpsPages";

export const metadata: Metadata = {
  title: "Cameras — Agent Action",
  description: "The depot's cameras and what is waiting on each.",
};

export default function Page() {
  return <CamerasPage />;
}
