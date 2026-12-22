import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Inter } from "next/font/google";
import { TripProvider } from "@/components/providers/TripProvider";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import BottomNav from "@/components/layout/BottomNav";
import Providers from "./providers";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "GoCabxi | Book Your Ride",
  description: "Book district-to-district rides with GoCabxi.",
};

// "cover" lets env(safe-area-inset-*) report the iPhone notch and home bar.
export const viewport: Viewport = {
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="flex min-h-dvh flex-col" suppressHydrationWarning>
        <Providers>
          <TripProvider>
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
            {/* Reads the page address, which is not known while a [reference] page is prerendered. */}
            <Suspense fallback={null}>
              <BottomNav />
            </Suspense>
          </TripProvider>
        </Providers>
      </body>
    </html>
  );
}
