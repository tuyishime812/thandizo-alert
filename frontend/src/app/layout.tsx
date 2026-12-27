import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/lib/store";

const manrope = Manrope({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], display: "swap" });

export const metadata: Metadata = {
  title: "Thandizo Alert — Community Safety & Emergency Response",
  description:
    "Thandizo Alert is a community safety and emergency response platform for citizens and emergency services. Report incidents, request help, and coordinate response.",
  applicationName: "Thandizo Alert",
  icons: { icon: "/favicon.svg" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0b1f3a",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={manrope.className}>
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
