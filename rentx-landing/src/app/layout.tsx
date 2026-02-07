import type { Metadata } from "next";
import "./globals.css";
import Providers from "./providers";
import { Oxanium } from "next/font/google";

const oxanium = Oxanium({
  subsets: ["latin"],
  weight: ["200", "300", "400", "500", "600", "700", "800"],
  style: ["normal"],
  variable: "--font-oxanium",
  display: "swap",
});

export const metadata: Metadata = {
  title: "RentX — Crypto Real Estate",
  description:
    "Rent or buy real estate using crypto assets. Fast settlement. Modern UX. Global reach.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning className={oxanium.variable}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
