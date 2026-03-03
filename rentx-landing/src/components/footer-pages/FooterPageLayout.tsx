import Link from "next/link";
import { ArrowLeft, ArrowRight, Building2 } from "lucide-react";
import type { ReactNode } from "react";
import type { Locale } from "@/lib/locale";

type FooterRoute = "/privacy" | "/terms" | "/partners" | "/contact";

type FooterPageLayoutProps = {
  currentRoute: FooterRoute;
  locale: Locale;
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
};

function routeClass(route: FooterRoute, currentRoute: FooterRoute) {
  return route === currentRoute
    ? "rx-pill opacity-100"
    : "rx-pill opacity-80 transition hover:opacity-100";
}

export default function FooterPageLayout({
  currentRoute,
  locale,
  eyebrow,
  title,
  description,
  children,
}: FooterPageLayoutProps) {
  const footerRoutes: Array<{ href: FooterRoute; label: string }> =
    locale === "sr"
      ? [
          { href: "/privacy", label: "Privatnost" },
          { href: "/terms", label: "Uslovi" },
          { href: "/partners", label: "Partneri" },
          { href: "/contact", label: "Kontakt" },
        ]
      : [
          { href: "/privacy", label: "Privacy" },
          { href: "/terms", label: "Terms" },
          { href: "/partners", label: "Partners" },
          { href: "/contact", label: "Contact" },
        ];

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(900px circle at 8% 0%, rgba(242,201,76,0.16), transparent 45%), radial-gradient(1000px circle at 94% 12%, rgba(200,155,44,0.12), transparent 50%), var(--bg)",
        }}
      />

      <header className="sticky top-0 z-40 border-b border-[color:var(--border)] bg-[color:var(--bg)]/80 backdrop-blur-xl">
        <div className="rx-container flex items-center justify-between gap-4 py-3 sm:py-4">
          <Link href="/" className="flex items-center gap-2">
            <div
              className="grid h-9 w-9 place-items-center rounded-xl"
              style={{
                background: "linear-gradient(135deg, var(--gold), var(--gold2))",
                color: "#0A0A0B",
              }}
            >
              <Building2 size={20} />
            </div>
            <div className="leading-tight">
              <div className="text-sm font-semibold font-display">RealChainX</div>
              <div className="rx-muted text-[11px]">
                {locale === "sr" ? "Kripto nekretnine" : "Crypto Real Estate"}
              </div>
            </div>
          </Link>

          <nav className="hidden items-center gap-3 md:flex">
            {footerRoutes.map((route) => (
              <Link
                key={route.href}
                href={route.href}
                className={routeClass(route.href, currentRoute)}
              >
                {route.label}
              </Link>
            ))}
          </nav>

          <a className="rx-btn rx-btn-primary px-4 py-2 sm:px-5 sm:py-3" href="https://portal.realchainx.net/dashboard">
            {locale === "sr" ? "Pokreni aplikaciju" : "Launch App"} <ArrowRight size={16} />
          </a>
        </div>
      </header>

      <main className="rx-container py-10 sm:py-14">
        <section
          className="rx-card relative overflow-hidden p-7 sm:p-10"
          style={{
            background:
              "radial-gradient(700px circle at 20% 10%, rgba(242,201,76,0.18), transparent 55%), color-mix(in srgb, var(--surface) 82%, transparent)",
          }}
        >
          <div className="relative z-10 max-w-3xl">
            <span className="rx-pill">{eyebrow}</span>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-5xl font-display">
              {title}
            </h1>
            <p className="rx-muted mt-4 text-sm leading-relaxed sm:text-base">
              {description}
            </p>
            <Link href="/" className="rx-btn rx-btn-ghost mt-6">
              <ArrowLeft size={16} /> {locale === "sr" ? "Nazad na pocetnu stranicu" : "Back to home"}
            </Link>
          </div>
          <div className="pointer-events-none absolute right-[-72px] top-[-72px] h-64 w-64 rounded-full border border-[color:var(--border)]/60" />
        </section>

        <div className="mt-8 space-y-6">{children}</div>
      </main>

      <footer className="border-t border-[color:var(--border)]">
        <div className="rx-container py-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="rx-muted text-xs">
              {"\u00A9"} {new Date().getFullYear()} RealChainX.{" "}
              {locale === "sr" ? "Sva prava zadrzana." : "All rights reserved."}
            </div>
            <div className="flex flex-wrap gap-2">
              {footerRoutes.map((route) => (
                <Link
                  key={`footer-${route.href}`}
                  href={route.href}
                  className={routeClass(route.href, currentRoute)}
                >
                  {route.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
