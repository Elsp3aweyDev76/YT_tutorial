import { Suspense } from "react";
import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <div
      dir="rtl"
      className="flex min-h-[calc(100vh-4rem)] w-full items-center justify-center bg-zinc-950 px-4 py-10"
    >
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 shadow-2xl">
        <Suspense
          fallback={
            <div className="h-96 w-full animate-pulse rounded-xl bg-zinc-900" />
          }
        >
          <SignIn
            appearance={{
              elements: {
                rootBox: "w-full",
                cardBox: "w-full shadow-none",
                card: "w-full bg-zinc-900 border border-zinc-800 text-white shadow-none",
                headerTitle: "text-white font-bold",
                headerSubtitle: "text-zinc-400",
                socialButtonsBlockButton:
                  "bg-zinc-800 border-zinc-700 text-white hover:bg-zinc-700",
                socialButtonsBlockButtonText: "text-white font-medium",
                dividerLine: "bg-zinc-800",
                dividerText: "text-zinc-400",
                formFieldLabel: "text-zinc-200",
                formFieldInput:
                  "bg-zinc-950 border-zinc-800 text-white focus:border-red-500",
                formButtonPrimary:
                  "bg-red-600 hover:bg-red-500 text-white font-semibold",
                footerActionLink: "text-red-400 hover:text-red-300",
                identityPreviewText: "text-white",
                identityPreviewEditButton: "text-red-400",
              },
            }}
          />
        </Suspense>
      </div>
    </div>
  );
}
