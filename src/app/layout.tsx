import { Suspense } from "react";
import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cairo",
});

export const metadata: Metadata = {
  title: "StreamTube - منصة بث الفيديو",
  description: "منصة بث ومشاركة الفيديو",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider>
      <html
        lang="ar"
        dir="rtl"
        className={`dark bg-zinc-950 ${cairo.variable}`}
      >
        <body className="min-h-screen bg-zinc-950 font-sans text-white antialiased selection:bg-red-600 selection:text-white">
          <SidebarProvider defaultOpen={true}>
            <div className="flex min-h-screen w-full bg-zinc-950">
              <Suspense fallback={null}>
                <Sidebar />
              </Suspense>
              <SidebarInset className="min-w-0 flex-1 bg-zinc-950">
                <Suspense fallback={null}>
                  <Navbar />
                </Suspense>
                <div className="min-w-0 flex-1 bg-zinc-950">{children}</div>
              </SidebarInset>
            </div>
          </SidebarProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
