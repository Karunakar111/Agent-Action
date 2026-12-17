import { DirectionA } from "@/components/explore/DirectionA";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const p = await searchParams;
  return <DirectionA initial={p.step === "decision" ? "decision" : "open"} />;
}
