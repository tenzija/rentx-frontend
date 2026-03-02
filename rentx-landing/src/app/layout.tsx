import type { Metadata } from "next";
import "./globals.css";
import Providers from "./providers";
import { Oxanium, Inter } from "next/font/google";
import { cookies } from "next/headers";
import { LOCALE_COOKIE_NAME, localeToHtmlLang, normalizeLocale } from "@/lib/locale";

const oxanium = Oxanium({
  subsets: ["latin"],
  weight: ["200", "300", "400", "500", "600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
  variable: "--font-body",
  display: "swap",
});

const siteTitle = "RealChainX - Crypto Real Estate";
const siteDescription =
  "Rent or buy real estate using crypto assets. Fast settlement. Modern UX. Global reach.";
const siteUrl = "https://rentx-frontend-7dao.vercel.app";
const socialImage = "https://rentx-frontend-7dao.vercel.app/images/RCX_big.png";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: siteTitle,
  description: siteDescription,
  openGraph: {
    title: siteTitle,
    description: siteDescription,
    url: siteUrl,
    images: [socialImage],
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
    images: [socialImage],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const cookieStore = await cookies();
  const locale = normalizeLocale(cookieStore.get(LOCALE_COOKIE_NAME)?.value);

  return (
    <html
      lang={localeToHtmlLang(locale)}
      suppressHydrationWarning
      className={`${oxanium.variable} ${inter.variable}`}
    >
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
