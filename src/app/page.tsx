import { Suspense } from "react";
import HomePage from "@/components/HomePage";

export default function Home() {
  return (
    <Suspense
      fallback={
        <div
          dir="rtl"
          className="flex min-h-[60vh] w-full items-center justify-center bg-zinc-950 px-4 py-10 text-zinc-400"
        >
          <div className="grid w-full max-w-[1600px] grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            <div className="aspect-video animate-pulse rounded-xl bg-zinc-900" />
            <div className="aspect-video animate-pulse rounded-xl bg-zinc-900" />
            <div className="aspect-video animate-pulse rounded-xl bg-zinc-900" />
            <div className="aspect-video animate-pulse rounded-xl bg-zinc-900" />
          </div>
        </div>
      }
    >
      <HomePage />
    </Suspense>
  );
}
