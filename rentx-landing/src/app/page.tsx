"use client";

import Link from "next/link";
import Image from "next/image";
import * as React from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ArrowRight,
  Check,
  Globe,
  Shield,
  Sparkles,
  Wallet,
  Building2,
  Lock,
  Sun,
  Moon,
  Play,
} from "lucide-react";
import { useTheme } from "next-themes";

const cx = (...c: Array<string | false | null | undefined>) =>
  c.filter(Boolean).join(" ");

type FadeInProps = {
  children: React.ReactNode;
  className?: string;
  delay?: number;
};

function FadeIn({ children, className = "", delay = 0 }: FadeInProps) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.6, ease: "easeOut", delay }}
    >
      {children}
    </motion.div>
  );
}

type SectionHeadingProps = {
  eyebrow: string;
  title: string;
  desc: string;
};

function SectionHeading({ eyebrow, title, desc }: SectionHeadingProps) {
  return (
    <div className="mx-auto max-w-3xl text-center">
      <div className="rx-pill mx-auto w-fit">
        <Sparkles size={16} />
        <span>{eyebrow}</span>
      </div>
      <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl font-display">
        {title}
      </h2>
      <p className="rx-muted mt-3 text-base sm:text-lg">{desc}</p>
    </div>
  );
}

function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => setMounted(true), []);

  // Determine current effective mode
  const isDark =
    mounted &&
    (theme === "dark" ||
      (theme === "system" &&
        window.matchMedia?.("(prefers-color-scheme: dark)").matches));

  function toggle() {
    // When toggling, set explicit theme (not system) for predictability
    setTheme(isDark ? "light" : "dark");
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Toggle theme"
      className="rx-btn rx-btn-ghost px-4"
    >
      {mounted && isDark ? (
        <Sun size={18} className="shrink-0" />
      ) : (
        <Moon size={18} className="shrink-0" />
      )}
    </button>
  );
}

function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    mass: 0.25,
  });

  return (
    <motion.div
      className="fixed left-0 top-0 z-[60] h-[3px] w-full origin-left"
      style={{
        scaleX,
        background: "linear-gradient(90deg, var(--gold), var(--gold2))",
      }}
    />
  );
}

type VideoBackdropProps = {
  src: string;
  overlay?: boolean;
};

function VideoBackdrop({ src, overlay = true }: VideoBackdropProps) {
  return (
    <div className="absolute inset-0 -z-10 overflow-hidden">
      <video
        className="h-full w-full object-cover"
        src={src}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
      />
      {overlay && (
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(900px circle at 20% 10%, rgba(242,201,76,0.18), transparent 60%), radial-gradient(1000px circle at 80% 30%, rgba(200,155,44,0.14), transparent 55%), linear-gradient(to bottom, rgba(0,0,0,0.15), rgba(0,0,0,0.55))",
          }}
        />
      )}
    </div>
  );
}

function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-[color:var(--border)] bg-[color:var(--bg)]/70 backdrop-blur-xl">
      <div className="rx-container flex items-center justify-between py-3 sm:h-16 sm:py-0">
        <Link href="#top" className="flex items-center gap-2">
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
            <div className="rx-muted text-[11px]">Crypto Real Estate</div>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
          <Link className="opacity-80 hover:opacity-100" href="#features">
            Features
          </Link>
          <Link className="opacity-80 hover:opacity-100" href="#how">
            How it works
          </Link>
          <Link className="opacity-80 hover:opacity-100" href="#listings">
            Listings
          </Link>
          <Link className="opacity-80 hover:opacity-100" href="#security">
            Security
          </Link>
          <Link className="opacity-80 hover:opacity-100" href="#faq">
            FAQ
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          <ThemeToggle />
          <a
            className="rx-btn rx-btn-primary inline-flex px-4 py-2 sm:px-5 sm:py-3 whitespace-nowrap"
            href="https://portal.realchainx.net/dashboard"
          >
            <span className="hidden sm:inline">Launch App</span>
            <span className="sm:hidden">Launch</span>
            <ArrowRight size={16} />
          </a>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  const ref = React.useRef<HTMLElement | null>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });

  const y = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 180]);
  const opacity = useTransform(scrollYProgress, [0, 1], [1, 0.15]);

  return (
    <section ref={ref} id="top" className="relative">
      <div className="relative min-h-[92vh] overflow-hidden">
        <VideoBackdrop src="/videos/hero.mp4" />

        <motion.div
          style={{ y, opacity }}
          className="rx-container relative flex min-h-[92vh] flex-col justify-center py-16"
        >
          <div className="flex flex-col items-start gap-6">
            <div className="rx-pill">
              <Wallet size={16} />
              <span>
                Rent & buy property with crypto — built for real-world settlement
              </span>
            </div>

            <h1 className="max-w-3xl text-4xl font-semibold tracking-tight sm:text-6xl font-display">
              Real estate, 232 reimagined for the{" "}
              <span
                style={{
                  background:
                    "linear-gradient(135deg, var(--gold), var(--gold2))",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                }}
              >
                onchain era
              </span>
              .
            </h1>

            <p className="rx-muted max-w-2xl text-base sm:text-lg">
              RealChainX helps users discover listings, reserve with crypto, and
              settle with streamlined flows designed for modern compliance and
              premium UX.
            </p>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <a className="rx-btn rx-btn-primary" href="#cta">
                Request access <ArrowRight size={16} />
              </a>
              <a className="rx-btn rx-btn-ghost" href="#features">
                Explore platform <Play size={16} />
              </a>
            </div>

            <div className="mt-10 grid w-full max-w-3xl grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                { k: "Instant intent", v: "Reserve in minutes" },
                { k: "Global reach", v: "Start local → scale" },
                { k: "Modern UX", v: "Mobile-first flows" },
              ].map((s) => (
                <div key={s.k} className="rx-card p-5 backdrop-blur-xl">
                  <div className="text-sm font-semibold">{s.v}</div>
                  <div className="rx-muted mt-1 text-xs">{s.k}</div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-b from-transparent to-[color:var(--bg)]" />
      </div>
    </section>
  );
}

function LogoMarquee() {
  const items = [
    "Payments",
    "Escrow",
    "Compliance",
    "Partners",
    "Developers",
    "Agents",
    "Investors",
  ];
  return (
    <div className="border-y border-[color:var(--border)] bg-[color:var(--surface)]/40">
      <div className="rx-container py-6">
        <div className="rx-muted text-center text-xs">
          Designed to integrate with the real world — and feel native onchain.
        </div>

        <div className="relative mt-4 overflow-hidden">
          <motion.div
            className="flex gap-4 whitespace-nowrap"
            animate={{ x: ["0%", "-50%"] }}
            transition={{ duration: 18, ease: "linear", repeat: Infinity }}
          >
            {[...items, ...items].map((t, i) => (
              <div
                key={`${t}-${i}`}
                className="rx-pill"
                style={{
                  background:
                    "color-mix(in srgb, var(--surface) 75%, transparent)",
                }}
              >
                <span className="font-semibold">{t}</span>
              </div>
            ))}
          </motion.div>
          <div className="pointer-events-none absolute inset-y-0 left-0 w-20 bg-gradient-to-r from-[color:var(--surface)]/80 to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-20 bg-gradient-to-l from-[color:var(--surface)]/80 to-transparent" />
        </div>
      </div>
    </div>
  );
}

function Features() {
  const features = React.useMemo(
    () => [
      {
        icon: Wallet,
        title: "Crypto-first checkout",
        desc: "Reserve, deposit, and settle with flexible flows designed for speed and clarity.",
      },
      {
        icon: Lock,
        title: "Escrow-ready workflows",
        desc: "Built to support escrow-like steps and transparent status tracking for both sides.",
      },
      {
        icon: Shield,
        title: "Security by design",
        desc: "Wallet-based auth patterns, least-privilege thinking, and auditable integrations.",
      },
      {
        icon: Globe,
        title: "Start local, scale global",
        desc: "Launch in one region (Serbia → Balkans → EU) and expand with consistent UX.",
      },
    ],
    []
  );

  return (
    <section id="features" className="rx-container py-20 sm:py-28">
      <SectionHeading
        eyebrow="Platform"
        title="Built to feel premium — for users and property partners"
        desc="A long-scroll, story-driven landing that communicates trust, clarity, and modern design."
      />

      <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2">
        {features.map((f, idx) => {
          const Icon = f.icon;
          return (
            <FadeIn key={f.title} delay={idx * 0.06} className="rx-card p-6">
              <div className="flex items-start gap-4">
                <div
                  className="grid h-11 w-11 place-items-center rounded-2xl"
                  style={{
                    background:
                      "linear-gradient(135deg, var(--gold), var(--gold2))",
                    color: "#0A0A0B",
                  }}
                >
                  <Icon size={20} />
                </div>
                <div>
                  <div className="text-lg font-semibold">{f.title}</div>
                  <div className="rx-muted mt-1 text-sm">{f.desc}</div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                {["Fast", "Clear UX", "Trust", "Mobile-first"].map((t) => (
                  <span key={t} className="rx-pill">
                    <Check size={16} /> {t}
                  </span>
                ))}
              </div>
            </FadeIn>
          );
        })}
      </div>
    </section>
  );
}

function StickyHowItWorks() {
  const steps = [
    {
      title: "Discover & qualify",
      desc: "Browse curated listings, verify availability, and see clear payment options.",
    },
    {
      title: "Reserve with crypto",
      desc: "Lock in intent with a deposit flow designed for reliability and transparency.",
    },
    {
      title: "Partner coordination",
      desc: "Agents / owners can track progress and required docs in a clean timeline view.",
    },
    {
      title: "Settle & move in",
      desc: "Finalize the agreement with a smooth checkout and clear confirmation steps.",
    },
  ];

  const ref = React.useRef<HTMLElement | null>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const leftY = useTransform(
    scrollYProgress,
    [0, 1],
    [reduce ? 0 : 40, reduce ? 0 : -40]
  );
  const glow = useTransform(scrollYProgress, [0, 1], [0.1, 0.25]);

  return (
    <section id="how" ref={ref} className="relative py-20 sm:py-28">
      <div className="rx-container">
        <SectionHeading
          eyebrow="How it works"
          title="A modern flow that mirrors real-world settlement"
          desc="Use this section to explain your product steps with clarity and confidence."
        />

        <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-12">
          <motion.div
            style={{ y: leftY }}
            className="rx-card md:col-span-5 p-6 md:sticky md:top-24 md:h-fit"
          >
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold">Experience preview</div>
              <span className="rx-pill">
                <Sparkles size={16} /> Scroll storytelling
              </span>
            </div>

            <div className="mt-5 overflow-hidden rounded-2xl border border-[color:var(--border)]">
              <div className="relative aspect-[16/10]">
                <VideoBackdrop src="/videos/city.mp4" overlay={false} />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(to top, rgba(0,0,0,0.55), rgba(0,0,0,0.08))",
                  }}
                />
                <div className="absolute bottom-4 left-4 right-4">
                  <div className="text-sm font-semibold text-white">
                    A premium, calm UI — built for trust
                  </div>
                  <div className="mt-1 text-xs text-white/80">
                    Replace with a product demo video later.
                  </div>
                </div>
              </div>
            </div>

            <motion.div
              className="mt-6 rounded-2xl border border-[color:var(--border)] p-4"
              style={{
                boxShadow: "var(--shadow)",
                background:
                  "color-mix(in srgb, var(--surface) 70%, transparent)",
                opacity: glow,
              }}
            >
              <div className="text-xs font-semibold">Design note</div>
              <div className="rx-muted mt-1 text-xs">
                Keep animations subtle, spacing generous, and copy direct.
                Premium wins on clarity.
              </div>
            </motion.div>
          </motion.div>

          <div className="md:col-span-7">
            <div className="space-y-5">
              {steps.map((s, i) => (
                <FadeIn key={s.title} delay={i * 0.06} className="rx-card p-6">
                  <div className="flex items-start gap-4">
                    <div
                      className="grid h-10 w-10 place-items-center rounded-2xl"
                      style={{
                        background:
                          "linear-gradient(135deg, color-mix(in srgb, var(--gold) 88%, white), var(--gold2))",
                        color: "#0A0A0B",
                      }}
                    >
                      <span className="text-sm font-bold">{i + 1}</span>
                    </div>
                    <div>
                      <div className="text-lg font-semibold">{s.title}</div>
                      <div className="rx-muted mt-1 text-sm">{s.desc}</div>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {["KYC-ready", "Status tracking", "Partner UX"].map(
                          (t) => (
                            <span key={t} className="rx-pill">
                              <Check size={16} /> {t}
                            </span>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                </FadeIn>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ListingsPreview() {
  const listings = [
    {
      city: "Belgrade",
      type: "Apartment",
      priceEur: "€1,200/mo",
      priceBtc: "0.028 BTC/mo",
      tag: "Prime location",
      image: "/images/beograd.jpg",
    },
    {
      city: "Novi Sad",
      type: "Studio",
      priceEur: "€650/mo",
      priceBtc: "0.015 BTC/mo",
      tag: "Fast move-in",
      image: "/images/ns.jpg",
    },
    {
      city: "Budapest",
      type: "Loft",
      priceEur: "€1,450/mo",
      priceBtc: "0.034 BTC/mo",
      tag: "EU expansion",
      image: "/images/budapest.jpg",
    },
  ];

  return (
    <section id="listings" className="rx-container py-20 sm:py-28">
      <SectionHeading
        eyebrow="Listings"
        title="Showcase inventory with a clean, trustable layout"
        desc="These are UI placeholders — swap with real listings or a live feed later."
      />

      <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
        {listings.map((l, i) => (
          <FadeIn
            key={l.city}
            delay={i * 0.06}
            className="rx-card group overflow-hidden"
          >
            {/* IMAGE ROUTING (uses your `image` field) */}
            <div className="relative aspect-[16/10] overflow-hidden">
              <Image
                src={l.image}
                alt={`${l.city} ${l.type}`}
                fill
                priority={i === 0}
                sizes="(max-width: 768px) 100vw, 33vw"
                className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
              />

              {/* Luxe overlay */}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "radial-gradient(600px circle at 30% 25%, rgba(242,201,76,0.22), transparent 55%), linear-gradient(to top, rgba(0,0,0,0.55), rgba(0,0,0,0.05))",
                }}
              />

              <div className="absolute left-4 top-4">
                <span className="rx-pill">{l.tag}</span>
              </div>

              <div className="absolute bottom-4 left-4 right-4">
                <div className="text-lg font-semibold">{l.city}</div>

                {/* EUR (muted) + BTC (highlighted) */}
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                  <span className="rx-muted">{l.type}</span>
                  <span className="rx-muted">•</span>
                  <span className="rx-muted">{l.priceEur}</span>
                  <span className="text-[color:var(--gold)] font-semibold">
                    {l.priceBtc}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-5">
              <div className="flex items-center justify-between">
                <div className="text-sm font-semibold">Crypto options</div>
                <span className="rx-pill">
                  <Wallet size={16} className="shrink-0" /> USDC / ETH / BTC
                </span>
              </div>

              <div className="rx-muted mt-3 text-sm">
                Add more details here: deposit rules, availability, partner verified
                badge, etc.
              </div>

              <a className="rx-btn rx-btn-ghost mt-5 w-full" href="#cta">
                Request access <ArrowRight size={16} className="shrink-0" />
              </a>
            </div>
          </FadeIn>
        ))}
      </div>
    </section>
  );
}

function StatsStrip() {
  const stats = [
    { k: "Target launch", v: "Serbia → Balkans" },
    { k: "Settlement flows", v: "Crypto + partner-ready" },
    { k: "UX standard", v: "Premium, mobile-first" },
    { k: "Scalability", v: "Regional → global" },
  ];

  return (
    <section className="border-y border-[color:var(--border)] bg-[color:var(--surface)]/40">
      <div className="rx-container py-12">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {stats.map((s, i) => (
            <FadeIn key={s.k} delay={i * 0.05} className="rx-card p-5">
              <div className="text-lg font-semibold">{s.v}</div>
              <div className="rx-muted mt-1 text-xs">{s.k}</div>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}

function Security() {
  const items = [
    {
      icon: Shield,
      title: "Trust-oriented UX",
      desc: "Clear steps, confirmations, and visible states reduce user anxiety.",
    },
    {
      icon: Lock,
      title: "Privacy & safety",
      desc: "Minimize sensitive exposure, use least-privilege integrations, keep flows auditable.",
    },
    {
      icon: Check,
      title: "Partner controls",
      desc: "Add verified partner badges, disputes flows, and document checklists as needed.",
    },
  ];

  return (
    <section id="security" className="rx-container py-20 sm:py-28">
      <SectionHeading
        eyebrow="Security"
        title="Designed for trust in high-value transactions"
        desc="Use this section to communicate safeguards, policies, and operational maturity."
      />

      <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
        {items.map((it, i) => {
          const Icon = it.icon;
          return (
            <FadeIn key={it.title} delay={i * 0.06} className="rx-card p-6">
              <div className="flex items-start gap-4">
                <div
                  className="grid h-11 w-11 place-items-center rounded-2xl"
                  style={{
                    background:
                      "linear-gradient(135deg, var(--gold), var(--gold2))",
                    color: "#0A0A0B",
                  }}
                >
                  <Icon size={20} />
                </div>
                <div>
                  <div className="text-lg font-semibold">{it.title}</div>
                  <div className="rx-muted mt-1 text-sm">{it.desc}</div>
                </div>
              </div>
            </FadeIn>
          );
        })}
      </div>
    </section>
  );
}

function Testimonials() {
  const quotes = [
    {
      name: "Property Partner",
      role: "Agency / Owner",
      text: "The UI feels premium and the steps are clear — exactly what we need for serious clients.",
    },
    {
      name: "Crypto User",
      role: "Tenant / Buyer",
      text: "Finally a flow that looks modern and doesn’t feel risky. Transparency matters.",
    },
    {
      name: "Operator",
      role: "Back office",
      text: "Clean status tracking makes coordination faster. Less back-and-forth, more execution.",
    },
  ];

  return (
    <section className="rx-container py-20 sm:py-28">
      <SectionHeading
        eyebrow="Social proof"
        title="Make it easy to trust RealChainX"
        desc="Swap these placeholders for real testimonials and partner logos when you’re ready."
      />

      <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
        {quotes.map((q, i) => (
          <FadeIn key={q.name} delay={i * 0.06} className="rx-card p-6">
            <div className="text-sm leading-relaxed">“{q.text}”</div>
            <div className="mt-5 flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold">{q.name}</div>
                <div className="rx-muted text-xs">{q.role}</div>
              </div>
              <span className="rx-pill">
                <Sparkles size={16} /> Verified
              </span>
            </div>
          </FadeIn>
        ))}
      </div>
    </section>
  );
}

function FAQ() {
  const faqs = [
    {
      q: "Is RealChainX live?",
      a: "This landing is a production-ready template. Connect your backend, partners, and compliance details as you launch.",
    },
    {
      q: "What crypto assets are supported?",
      a: "List your supported assets here (e.g., stablecoins first). Keep it simple and clear for mainstream users.",
    },
    {
      q: "How does settlement work?",
      a: "Explain your process in steps: reservation → docs → confirmation → settlement. Avoid jargon; build trust.",
    },
    {
      q: "Which markets are first?",
      a: "Start with Serbia, expand across the Balkans, then Europe and beyond — maintain consistent UX and ops quality.",
    },
  ];

  return (
    <section id="faq" className="rx-container py-20 sm:py-28">
      <SectionHeading
        eyebrow="FAQ"
        title="Answer the questions that block trust"
        desc="Keep the tone calm, direct, and transparent. High-value products win on clarity."
      />

      <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2">
        {faqs.map((f, i) => (
          <FadeIn key={f.q} delay={i * 0.05} className="rx-card p-6">
            <div className="text-base font-semibold">{f.q}</div>
            <div className="rx-muted mt-2 text-sm">{f.a}</div>
          </FadeIn>
        ))}
      </div>
    </section>
  );
}

function CTA() {
  const [email, setEmail] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);

  async function onJoinWaitlist(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSubmitting) return;

    const normalizedEmail = email.trim().toLowerCase();
    const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail);

    setErrorMessage(null);
    setSuccessMessage(null);

    if (!isValidEmail) {
      setErrorMessage("Enter a valid email address.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail }),
      });

      const data = (await res.json().catch(() => null)) as
        | { error?: string; alreadyJoined?: boolean }
        | null;

      if (!res.ok) {
        const message =
          data?.error ??
          (res.status === 429
            ? "Too many requests. Please try again in a minute."
            : "Could not join waitlist. Please try again.");
        setErrorMessage(message);
        return;
      }

      setSuccessMessage(
        data?.alreadyJoined
          ? "You are already on the waitlist."
          : "You are in. We will reach out with updates soon."
      );
      setEmail("");
    } catch {
      setErrorMessage("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section id="cta" className="rx-container py-20 sm:py-28">
      <div
        className="rx-card relative overflow-hidden p-8 sm:p-12"
        style={{
          background:
            "radial-gradient(900px circle at 20% 20%, rgba(242,201,76,0.18), transparent 55%), radial-gradient(900px circle at 80% 30%, rgba(200,155,44,0.14), transparent 60%), color-mix(in srgb, var(--surface) 75%, transparent)",
        }}
      >
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-7">
            <div className="rx-pill w-fit">
              <Sparkles size={16} />
              <span>Early access</span>
            </div>
            <h3 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl font-display">
              Launch RealChainX with a premium first impression
            </h3>
            <p className="rx-muted mt-3 max-w-xl text-base">
              Add your real copy, regulatory notes, partner onboarding, and a product demo video when ready.
            </p>

            <form className="mt-6" onSubmit={onJoinWaitlist} noValidate>
              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={cx(
                    "w-full rounded-full border bg-[color:var(--bg)]/60 px-5 py-3 text-sm outline-none focus:shadow-[var(--ring)]",
                    errorMessage
                      ? "border-red-500/80"
                      : "border-[color:var(--border)]"
                  )}
                  placeholder="Email for early access"
                  autoComplete="email"
                  inputMode="email"
                  aria-label="Email for early access"
                  aria-invalid={Boolean(errorMessage)}
                  disabled={isSubmitting}
                />
                <button
                  className="rx-btn rx-btn-primary whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-70"
                  type="submit"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Joining..." : "Join waitlist"} <ArrowRight size={16} />
                </button>
              </div>
              {errorMessage ? (
                <p className="mt-3 text-xs text-red-500">{errorMessage}</p>
              ) : null}
              {successMessage ? (
                <p className="mt-3 text-xs text-[color:var(--gold)]">{successMessage}</p>
              ) : null}
            </form>
          </div>

          <div className="md:col-span-5">
            <div className="rx-card p-6">
              <div className="text-sm font-semibold">What you get</div>
              <div className="mt-4 space-y-3 text-sm">
                {[
                  "Premium landing + theme system",
                  "Video background sections",
                  "Scroll animations & storytelling",
                  "Clear sections for product data",
                ].map((t) => (
                  <div key={t} className="flex items-center gap-2">
                    <div
                      className="grid h-6 w-6 place-items-center rounded-full"
                      style={{
                        background:
                          "linear-gradient(135deg, var(--gold), var(--gold2))",
                        color: "#0A0A0B",
                      }}
                    >
                      <Check size={16} />
                    </div>
                    <span>{t}</span>
                  </div>
                ))}
              </div>

              <a className="rx-btn rx-btn-ghost mt-6 w-full" href="#top">
                Back to top <ArrowRight size={16} />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  const footerLinks = [
    { label: "Privacy", href: "/privacy" },
    { label: "Terms", href: "/terms" },
    { label: "Partners", href: "/partners" },
    { label: "Contact", href: "/contact" },
  ];

  return (
    <footer className="border-t border-[color:var(--border)]">
      <div className="rx-container py-10">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div>
            <div className="text-sm font-semibold font-display">RealChainX</div>
            <div className="rx-muted mt-1 text-xs">
              © {new Date().getFullYear()} RealChainX. All rights reserved.
            </div>
          </div>

          <div className="flex flex-wrap gap-3 text-sm">
            {footerLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rx-pill opacity-80 transition hover:opacity-100"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>

        {/* <div className="rx-muted mt-6 text-xs leading-relaxed">
          Disclaimer: This template is for product/marketing presentation. Add your jurisdiction-specific compliance,
          legal text, and settlement disclosures before going live.
        </div> */}
      </div>
    </footer>
  );
}

export default function Page(): React.ReactElement {
  return (
    <>
      <ScrollProgress />
      <Header />
      <main>
        <Hero />
        <LogoMarquee />
        <Features />
        <StatsStrip />
        <StickyHowItWorks />
        <ListingsPreview />
        <Security />
        <Testimonials />
        <FAQ />
        <CTA />
      </main>
      <Footer />
    </>
  );
}
