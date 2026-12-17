import { DirectionB } from "@/components/explore/DirectionB";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const p = await searchParams;
  return <DirectionB initial={p.step === "decision" ? "decision" : "open"} />;
}
