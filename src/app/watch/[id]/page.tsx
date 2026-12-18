import { Suspense } from "react";
import WatchClient from "@/components/WatchClient";

interface WatchPageProps {
  params: Promise<{ id: string }>;
}

async function WatchContent({ params }: WatchPageProps) {
  const { id } = await params;
  return <WatchClient videoId={id} />;
}

function WatchFallback() {
  return (
    <div
      dir="rtl"
      className="mx-auto grid w-full max-w-[1600px] grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12"
    >
      <div className="space-y-4 lg:col-span-8">
        <div className="aspect-video w-full animate-pulse rounded-2xl border border-zinc-800 bg-zinc-900" />
        <div className="h-7 w-2/3 animate-pulse rounded-lg bg-zinc-900" />
        <div className="h-12 w-full animate-pulse rounded-xl bg-zinc-900" />
        <div className="h-28 w-full animate-pulse rounded-2xl bg-zinc-900" />
      </div>
      <div className="space-y-3 lg:col-span-4">
        <div className="h-5 w-32 animate-pulse rounded bg-zinc-900" />
        <div className="h-24 w-full animate-pulse rounded-xl bg-zinc-900" />
        <div className="h-24 w-full animate-pulse rounded-xl bg-zinc-900" />
        <div className="h-24 w-full animate-pulse rounded-xl bg-zinc-900" />
      </div>
    </div>
  );
}

export default function WatchPage({ params }: WatchPageProps) {
  return (
    <Suspense fallback={<WatchFallback />}>
      <WatchContent params={params} />
    </Suspense>
  );
}
