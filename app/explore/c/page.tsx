import { DirectionC } from "@/components/explore/DirectionC";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const p = await searchParams;
  return <DirectionC initial={p.step === "decision" ? "decision" : "open"} />;
}
