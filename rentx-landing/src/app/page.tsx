"use client";

import Link from "next/link";
import Image from "next/image";
import * as React from "react";
import {
  motion,
  useMotionTemplate,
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
import {
  LOCALE_COOKIE_NAME,
  LOCALE_STORAGE_KEY,
  type Locale,
  localeToHtmlLang,
  normalizeLocale,
} from "@/lib/locale";

const cx = (...c: Array<string | false | null | undefined>) =>
  c.filter(Boolean).join(" ");

const LOCALE_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;
const LocaleContext = React.createContext<Locale>("en");

function useLocale() {
  return React.useContext(LocaleContext);
}

function t(locale: Locale, en: string, sr: string): string {
  return locale === "sr" ? sr : en;
}

const THEME_STORAGE_KEY = "theme";

function readStoredTheme(): "light" | "dark" | null {
  if (typeof window === "undefined") return null;
  try {
    const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
    return storedTheme === "dark" || storedTheme === "light" ? storedTheme : null;
  } catch {
    return null;
  }
}

function getPreferredTheme(): "light" | "dark" {
  const storedTheme = readStoredTheme();
  if (storedTheme) return storedTheme;

  if (
    typeof document !== "undefined" &&
    document.documentElement.classList.contains("dark")
  ) {
    return "dark";
  }

  const prefersDark =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;

  return prefersDark ? "dark" : "light";
}

function readLocaleFromCookie(): Locale | null {
  if (typeof document === "undefined") return null;
  const localeCookie = document.cookie
    .split("; ")
    .find((cookie) => cookie.startsWith(`${LOCALE_COOKIE_NAME}=`));
  if (!localeCookie) return null;
  const cookieValue = decodeURIComponent(localeCookie.split("=").slice(1).join("="));
  return normalizeLocale(cookieValue);
}

function persistLocale(locale: Locale) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  document.cookie = `${LOCALE_COOKIE_NAME}=${encodeURIComponent(locale)}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE_SECONDS}; samesite=lax`;
  document.documentElement.lang = localeToHtmlLang(locale);
}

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
  const locale = useLocale();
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
      aria-label={t(locale, "Toggle theme", "Promeni temu")}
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

function LanguageToggle({
  locale,
  onLocaleChange,
}: {
  locale: Locale;
  onLocaleChange: (locale: Locale) => void;
}) {
  const nextLocale = locale === "en" ? "sr" : "en";

  return (
    <button
      type="button"
      onClick={() => onLocaleChange(nextLocale)}
      aria-label={t(
        locale,
        "Switch language to Serbian",
        "Promeni jezik na engleski"
      )}
      className="rx-btn rx-btn-ghost px-4"
    >
      <span className="text-xs font-semibold tracking-wide">
        {locale === "en" ? "EN" : "SR"}
      </span>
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
  fallbackSrc?: string;
  overlay?: boolean;
  zoom?: number;
};

function getVideoType(src: string): "video/mp4" | "video/webm" {
  return src.endsWith(".mp4") ? "video/mp4" : "video/webm";
}

function supportsWebmPlayback(): boolean {
  if (typeof document === "undefined") return true;

  const videoEl = document.createElement("video");
  return (
    videoEl.canPlayType('video/webm; codecs="vp9, opus"') !== "" ||
    videoEl.canPlayType('video/webm; codecs="vp8, vorbis"') !== "" ||
    videoEl.canPlayType("video/webm") !== ""
  );
}

function VideoBackdrop({
  src,
  fallbackSrc,
  overlay = true,
  zoom = 1,
}: VideoBackdropProps) {
  const videoRef = React.useRef<HTMLVideoElement | null>(null);

  React.useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl) return;

    videoEl.defaultMuted = true;
    videoEl.muted = true;
    videoEl.setAttribute("playsinline", "true");

    const attemptPlay = () => {
      const playPromise = videoEl.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
          // Ignore autoplay rejections (browser policy / power-saving mode).
        });
      }
    };

    if (videoEl.readyState >= 2) {
      attemptPlay();
      return;
    }

    videoEl.addEventListener("loadeddata", attemptPlay, { once: true });
    return () => {
      videoEl.removeEventListener("loadeddata", attemptPlay);
    };
  }, [src, fallbackSrc]);

  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
      <video
        ref={videoRef}
        className="h-full w-full object-cover"
        style={{ transform: `scale(${zoom})`, transformOrigin: "center" }}
        autoPlay
        defaultMuted
        muted
        loop
        playsInline
        preload="auto"
      >
        <source src={src} type={getVideoType(src)} />
        {fallbackSrc ? <source src={fallbackSrc} type={getVideoType(fallbackSrc)} /> : null}
      </video>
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

function Header({
  locale,
  onLocaleChange,
}: {
  locale: Locale;
  onLocaleChange: (locale: Locale) => void;
}) {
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
            <div className="rx-muted text-[11px]">
              {t(locale, "Crypto Real Estate", "Kripto nekretnine")}
            </div>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
          <Link className="opacity-80 hover:opacity-100" href="#features">
            {t(locale, "Features", "Funkcije")}
          </Link>
          <Link className="opacity-80 hover:opacity-100" href="#how">
            {t(locale, "How it works", "Kako radi")}
          </Link>
          <Link className="opacity-80 hover:opacity-100" href="#listings">
            {t(locale, "Listings", "Oglasi")}
          </Link>
          <Link className="opacity-80 hover:opacity-100" href="#security">
            {t(locale, "Security", "Bezbednost")}
          </Link>
          <Link className="opacity-80 hover:opacity-100" href="#faq">
            FAQ
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          <ThemeToggle />
          <LanguageToggle locale={locale} onLocaleChange={onLocaleChange} />
          <a
            className="rx-btn rx-btn-primary inline-flex px-4 py-2 sm:px-5 sm:py-3 whitespace-nowrap"
            href="https://portal.realchainx.net/dashboard"
          >
            <span className="hidden sm:inline">
              {locale === "sr" ? (
                <>
                  Pokreni aplikaciju{" "}
                  <span className="text-[10px] tracking-wide opacity-80">
                    (beta)
                  </span>
                </>
              ) : (
                <>
                  Launch App{" "}
                  <span className="text-[10px] tracking-wide opacity-80">
                    (beta)
                  </span>
                </>
              )}
            </span>
            <span className="sm:hidden">
              {t(locale, "Launch", "Pokreni")}
            </span>
            <ArrowRight size={16} />
          </a>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  const locale = useLocale();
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
                {t(
                  locale,
                  "Rent and buy property with crypto - designed for speed and efficiency",
                  "Iznajmite i kupite nekretninu kriptom - dizajnirano za brzinu i efikasnost"
                )}
              </span>
            </div>

            <h1 className="max-w-3xl text-4xl font-semibold tracking-tight sm:text-6xl font-display">
              {t(locale, "Real estate, reimagined for the", "Nekretnine, osmisljene ponovo za")}{" "}
              <span
                style={{
                  background:
                    "linear-gradient(135deg, var(--gold), var(--gold2))",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                }}
              >
                {t(locale, "onchain era", "onchain eru")}
              </span>
              .
            </h1>

            <p className="rx-muted max-w-2xl text-base sm:text-lg">
              {t(
                locale,
                "RealChainX helps users discover listings and rent or buy property with crypto through a streamlined, regulation-aligned process.",
                "RealChainX pomaze korisnicima da pronadju oglase, iznajme ili kupe nekretninu kriptom kroz pojednostavljen proces uskladjen sa modernim propisima."
              )}
            </p>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <a className="rx-btn rx-btn-primary" href="#cta">
                {t(locale, "Get in touch", "Kontaktiraj nas")} <ArrowRight size={16} />
              </a>
              <a className="rx-btn rx-btn-ghost" href="#features">
                {t(locale, "Explore platform", "Istrazi platformu")} <Play size={16} />
              </a>
            </div>

            <div className="mt-10 grid w-full max-w-3xl grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                {
                  k: t(locale, "Direct and fast", "Direktno i brzo"),
                  v: t(locale, "Rent or buy in minutes", "Do iznajmljivanja ili kupovine za nekoliko minuta"),
                },
                {
                  k: t(locale, "Global reach", "Bez granica"),
                  v: t(locale, "Start local to scale", "Pocni lokalno i siri se"),
                },
                {
                  k: t(locale, "Modern and intuitive design", "Moderan i intuitivan dizajn"),
                  v: t(locale, "Optimized for mobile and desktop use", "Optimizovano za mobilnu i desktop upotrebu"),
                },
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
  const locale = useLocale();
  const items =
    locale === "sr"
      ? ["Placanja", "Escrow", "Uskladjenost", "Partneri", "Developeri", "Agenti", "Investitori"]
      : ["Payments", "Escrow", "Compliance", "Partners", "Developers", "Agents", "Investors"];

  return (
    <div className="border-y border-[color:var(--border)] bg-[color:var(--surface)]/40">
      <div className="rx-container py-6">
        <div className="rx-muted text-center text-xs">
          {t(
            locale,
            "Designed to integrate with the real world and feel native onchain.",
            "Dizajnirano da se poveze sa realnim svetom i da deluje prirodno onchain."
          )}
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
  const locale = useLocale();
  const ref = React.useRef<HTMLElement | null>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 90%", "end 10%"],
  });
  const progress = useSpring(scrollYProgress, {
    stiffness: 156,
    damping: 27,
    mass: 0.34,
  });
  const coreX = useTransform(
    progress,
    [0, 1],
    [reduce ? "50%" : "20%", reduce ? "50%" : "80%"]
  );
  const coreY = useTransform(
    progress,
    [0, 1],
    [reduce ? "48%" : "72%", reduce ? "48%" : "28%"]
  );
  const coreGlow = useMotionTemplate`radial-gradient(860px circle at ${coreX} ${coreY}, color-mix(in srgb, var(--gold) 44%, transparent), transparent 68%)`;
  const coneRotate = useTransform(progress, [0, 1], [reduce ? 0 : -10, reduce ? 0 : 18]);
  const coneOpacity = useTransform(progress, [0, 0.5, 1], [0.12, 0.34, 0.14]);
  const laneShiftX = useTransform(progress, [0, 1], [reduce ? 0 : -54, reduce ? 0 : 62]);
  const laneOpacity = useTransform(progress, [0, 0.5, 1], [0.14, 0.32, 0.16]);
  const shardOneY = useTransform(progress, [0, 1], [reduce ? 0 : 140, reduce ? 0 : -180]);
  const shardTwoY = useTransform(progress, [0, 1], [reduce ? 0 : -160, reduce ? 0 : 200]);
  const shardOpacity = useTransform(progress, [0, 0.5, 1], [0.16, 0.46, 0.2]);
  const sweepX = useTransform(progress, [0, 1], [reduce ? 0 : -220, reduce ? 0 : 320]);
  const sweepOpacity = useTransform(progress, [0, 0.5, 1], [0.1, 0.36, 0.14]);
  const blurVeilOpacity = useTransform(progress, [0, 0.5, 1], [0.2, 0.3, 0.22]);

  const features = React.useMemo(
    () => [
      {
        icon: Wallet,
        title: t(locale, "Crypto-first checkout", "Checkout fokusiran na kripto"),
        desc: t(
          locale,
          "A flexible flow designed to make every phase fast, clear, and simple.",
          "Fleksibilan proces dizajniran da svaku fazu ucini brzom, jasnom i jednostavnom."
        ),
        pills:
          locale === "sr"
            ? [
                "Brza rezervacija",
                "Jasan tok",
                "Fleksibilno placanje",
                "Kripto-first",
              ]
            : ["Fast booking", "Clear flow", "Flexible payment", "Crypto-first"],
      },
      {
        icon: Lock,
        title: t(locale, "Escrow-ready workflows", "Tokovi spremni za escrow"),
        desc: t(
          locale,
          "Built to support escrow-like steps and transparent status tracking for both sides.",
          "Podrska za escrow korake i transparentno pracenje statusa za obe strane."
        ),
        pills:
          locale === "sr"
            ? [
                "Escrow-ready",
                "Jasni statusi",
                "Obe strane pokrivene",
                "Transparentan proces",
              ]
            : [
                "Escrow-ready",
                "Clear statuses",
                "Both sides covered",
                "Transparent process",
              ],
      },
      {
        icon: Shield,
        title: t(locale, "Security by design", "Bezbednost po dizajnu"),
        desc: t(
          locale,
          "Secure sign-in, controlled access, and integrations you can trust.",
          "Sigurna prijava, kontrolisan pristup i integracije kojima moze da se veruje."
        ),
        pills:
          locale === "sr"
            ? [
                "Sigurna prijava",
                "Kontrolisan pristup",
                "Pouzdane integracije",
                "Ugradjena zastita",
              ]
            : [
                "Secure sign-in",
                "Controlled access",
                "Trusted integrations",
                "Built-in protection",
              ],
      },
      {
        icon: Globe,
        title: t(locale, "Start local, scale global", "Pocni lokalno, siri globalno"),
        desc: t(
          locale,
          "Start in one market and grow without losing a consistent user experience.",
          "Pocni na jednom trzistu i rasti bez gubitka doslednosti u iskustvu."
        ),
        pills:
          locale === "sr"
            ? [
                "Lokalni start",
                "Globalno sirenje",
                "Dosledan UX",
                "Skalabilan model",
              ]
            : [
                "Local launch",
                "Global expansion",
                "Consistent UX",
                "Scalable model",
              ],
      },
    ],
    [locale]
  );

  return (
    <section id="features" ref={ref} className="rx-container py-20 sm:py-28">
      <div
        className="relative overflow-hidden rounded-[2rem] border border-[color:var(--border)] px-5 py-10 sm:px-10 sm:py-14"
        style={{
          background:
            "linear-gradient(160deg, color-mix(in srgb, var(--surface) 90%, transparent), color-mix(in srgb, var(--surface) 74%, transparent))",
        }}
      >
        <div className="pointer-events-none absolute inset-0">
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(1080px circle at 14% 14%, color-mix(in srgb, var(--gold) 30%, transparent), transparent 62%), radial-gradient(1020px circle at 88% 84%, color-mix(in srgb, var(--gold2) 24%, transparent), transparent 64%)",
            }}
          />

          <motion.div className="absolute inset-0" style={{ background: coreGlow }} />

          <motion.div
            className="absolute -inset-[22%]"
            style={{
              rotate: coneRotate,
              opacity: coneOpacity,
              background:
                "conic-gradient(from 175deg at 50% 50%, transparent 0deg, color-mix(in srgb, var(--gold) 34%, transparent) 52deg, transparent 112deg, color-mix(in srgb, var(--gold2) 30%, transparent) 206deg, transparent 274deg, transparent 360deg)",
              maskImage:
                "radial-gradient(circle at 50% 50%, transparent 0%, black 22%, black 76%, transparent 94%)",
              WebkitMaskImage:
                "radial-gradient(circle at 50% 50%, transparent 0%, black 22%, black 76%, transparent 94%)",
            }}
          />

          <motion.div
            className="absolute -inset-x-20 inset-y-0"
            style={{
              x: laneShiftX,
              opacity: laneOpacity,
              backgroundImage:
                "repeating-linear-gradient(116deg, color-mix(in srgb, var(--gold) 18%, var(--border)) 0 1px, transparent 1px 54px)",
              maskImage:
                "linear-gradient(to right, transparent, black 10%, black 90%, transparent)",
              WebkitMaskImage:
                "linear-gradient(to right, transparent, black 10%, black 90%, transparent)",
            }}
          />

          <motion.div
            className="absolute -left-[26%] top-[-20%] h-[86%] w-[96%] blur-3xl sm:blur-[88px]"
            style={{
              y: shardOneY,
              opacity: shardOpacity,
              background:
                "linear-gradient(128deg, transparent 8%, color-mix(in srgb, var(--gold) 64%, transparent) 48%, transparent 92%)",
              rotate: -16,
              clipPath: "polygon(0 0, 78% 0, 100% 100%, 18% 100%)",
            }}
            animate={reduce ? undefined : { scale: [1, 1.05, 1] }}
            transition={
              reduce
                ? undefined
                : { duration: 11, repeat: Infinity, ease: "easeInOut" }
            }
          />

          <motion.div
            className="absolute -right-[28%] -bottom-[24%] h-[88%] w-[98%] blur-3xl sm:blur-[92px]"
            style={{
              y: shardTwoY,
              opacity: shardOpacity,
              background:
                "linear-gradient(52deg, transparent 10%, color-mix(in srgb, var(--gold2) 58%, transparent) 52%, transparent 92%)",
              rotate: 14,
              clipPath: "polygon(12% 0, 100% 0, 84% 100%, 0 100%)",
            }}
            animate={reduce ? undefined : { scale: [1, 1.07, 1] }}
            transition={
              reduce
                ? undefined
                : { duration: 12.5, repeat: Infinity, ease: "easeInOut" }
            }
          />

          <motion.div
            className="absolute -inset-y-10 left-[-28%] w-[46%] blur-3xl sm:blur-[86px]"
            style={{
              x: sweepX,
              opacity: sweepOpacity,
              background:
                "linear-gradient(90deg, transparent 0%, color-mix(in srgb, var(--gold) 50%, transparent) 50%, transparent 100%)",
            }}
          />

          <motion.div
            className="absolute inset-0"
            style={{
              opacity: blurVeilOpacity,
              backdropFilter: "blur(1.8px)",
              WebkitBackdropFilter: "blur(1.8px)",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--surface) 18%, transparent), transparent 38%, color-mix(in srgb, var(--surface) 14%, transparent))",
            }}
          />
        </div>

        <div className="relative z-10">
          <SectionHeading
            eyebrow={t(locale, "Platform", "Platforma")}
            title={t(
              locale,
              "Built to feel premium for users and property partners",
              "Premium iskustvo za korisnike i partnere"
            )}
            desc={t(
              locale,
              "A landing page with a modern identity and clear storytelling through each section.",
              "Landing strana sa modernim identitetom i jasnom naracijom kroz svaki deo stranice."
            )}
          />

          <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2">
            {features.map((f, idx) => {
              const Icon = f.icon;
              return (
                <FadeIn
                  key={f.title}
                  delay={idx * 0.06}
                  className="rx-card group relative overflow-hidden p-6 backdrop-blur-sm"
                >
                  <div
                    className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                    style={{
                      background:
                        "linear-gradient(130deg, color-mix(in srgb, var(--gold) 14%, transparent), transparent 60%)",
                    }}
                  />

                  <div className="relative z-10">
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
                      {f.pills.map((t) => (
                        <span key={t} className="rx-pill">
                          <Check size={16} /> {t}
                        </span>
                      ))}
                    </div>
                  </div>
                </FadeIn>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
function StickyHowItWorks() {
  const locale = useLocale();
  const { resolvedTheme } = useTheme();
  const [previewTheme, setPreviewTheme] = React.useState<"light" | "dark" | null>(
    null
  );
  const [canUseWebm, setCanUseWebm] = React.useState<boolean | null>(null);

  React.useEffect(() => {
    setCanUseWebm(supportsWebmPlayback());
  }, []);

  React.useEffect(() => {
    if (resolvedTheme === "dark" || resolvedTheme === "light") {
      setPreviewTheme(resolvedTheme);
      return;
    }

    setPreviewTheme(getPreferredTheme());
  }, [resolvedTheme]);

  const previewVideoSrc =
    previewTheme === null || canUseWebm === null
      ? null
      : canUseWebm
        ? previewTheme === "dark"
          ? "/videos/dark_demo.webm"
          : "/videos/light_demo.webm"
        : "/videos/hero.mp4";
  const previewVideoFallbackSrc =
    canUseWebm === true ? "/videos/hero.mp4" : undefined;
  const steps = [
    {
      title: t(locale, "Discover and qualify", "Pronadji i proceni"),
      desc: t(
        locale,
        "Browse curated listings, verify availability, and see clear payment options.",
        "Pregledaj kurirane oglase, proveri dostupnost i vidi jasne opcije placanja."
      ),
      pills:
        locale === "sr"
          ? ["Kurirani oglasi", "Jasna dostupnost", "Opcije placanja"]
          : ["Curated listings", "Clear availability", "Payment options"],
    },
    {
      title: t(locale, "Reserve with crypto", "Rezervisi kriptom"),
      desc: t(
        locale,
        "Lock in intent with a deposit flow designed for reliability and transparency.",
        "Potvrdi rezervaciju ili kupovinu kroz depozitni tok koji je brz, transparentan i jednostavan za pracenje."
      ),
      pills:
        locale === "sr"
          ? ["Sigurna rezervacija", "Transparentan depozit", "Jasan status"]
          : ["Secure reservation", "Transparent deposit", "Clear status"],
    },
    {
      title: t(locale, "Partner coordination", "Koordinacija partnera"),
      desc: t(
        locale,
        "Agents and owners can track progress and required docs in a clean timeline view.",
        "Agenti i vlasnici prate napredak, dokumentaciju i sledece korake kroz preglednu vremensku liniju."
      ),
      pills:
        locale === "sr"
          ? [
              "Pracenje napretka",
              "Dokumentacija na jednom mestu",
              "Partner pregled",
            ]
          : ["Progress tracking", "Documentation in one place", "Partner view"],
    },
    {
      title: t(locale, "Finalize the transaction and get the keys", "Zavrsi transakciju i preuzmi kljuceve"),
      desc: t(
        locale,
        "Finalize the agreement with a smooth checkout and clear confirmation steps.",
        "Od checkout-a do kljuceva, svaki korak je jasan i lako razumljiv."
      ),
      pills:
        locale === "sr"
          ? ["Jasan checkout", "Potvrda koraka", "Spremno za useljenje"]
          : ["Clear checkout", "Step confirmation", "Ready to move in"],
    },
  ];

  const ref = React.useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const glow = useTransform(scrollYProgress, [0, 1], [0.1, 0.25]);

  return (
    <section id="how" ref={ref} className="relative py-20 sm:py-28">
      <div className="rx-container">
        <SectionHeading
          eyebrow={t(locale, "How it works", "Kako platforma funkcionise")}
          title={t(
            locale,
            "A modern flow for property purchases and reservations",
            "Savremen proces za kupovinu i rezervaciju nekretnina"
          )}
          desc={t(
            locale,
            "A clear overview of each step, from listing discovery to reservation or purchase, coordination, and final settlement.",
            "Jasan pregled svakog koraka, od pronalaska oglasa do rezervacije ili kupovine, koordinacije i finalnog prenosa sredstava."
          )}
        />

        <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-12">
          <motion.div
            className="rx-card md:col-span-5 p-6 md:sticky md:top-24 md:h-fit"
          >
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold">
                {t(locale, "Experience preview", "Pregled proizvoda")}
              </div>
              <span className="rx-pill">
                <Sparkles size={16} /> {t(locale, "Scroll storytelling", "Vodjena prica kroz kljucne korake")}
              </span>
            </div>

            <div className="mt-5 overflow-hidden rounded-2xl border border-[color:var(--border)]">
              <div className="relative aspect-[16/10]">
                {previewVideoSrc ? (
                  <VideoBackdrop
                    key={previewVideoSrc}
                    src={previewVideoSrc}
                    fallbackSrc={previewVideoFallbackSrc}
                    overlay={false}
                    zoom={1.05}
                  />
                ) : (
                  <div className="absolute inset-0 bg-[color:var(--surface)]/85" />
                )}
                <div
                  className="absolute inset-0 md:hidden"
                  style={{
                    background:
                      "linear-gradient(to top, rgba(0,0,0,0.22), rgba(0,0,0,0.02))",
                  }}
                />
                <div
                  className="absolute inset-0 hidden md:block"
                  style={{
                    background:
                      "linear-gradient(to top, rgba(0,0,0,0.55), rgba(0,0,0,0.08))",
                  }}
                />
                <div className="absolute bottom-4 left-4 right-4">
                  <div className="text-sm font-semibold text-white">
                    {t(
                      locale,
                      "A premium, calm UI built for trust",
                      "Premium UI izgradjen za da uliva poverenje"
                    )}
                  </div>
                  <div className="mt-1 text-xs text-white/80">
                    {t(
                      locale,
                      "A real product demo that showcases the platform experience.",
                      "Prikaz platforme kroz stvarni produkt demo."
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* <motion.div
              className="mt-6 rounded-2xl border border-[color:var(--border)] p-4"
              style={{
                boxShadow: "var(--shadow)",
                background:
                  "color-mix(in srgb, var(--surface))",
                opacity: glow,
              }}
            >
              <div className="text-xs font-semibold">
                {t(locale, "Design note", "Kako je iskustvo oblikovano")}
              </div>
              <div className="rx-muted mt-1 text-xs">
                {t(
                  locale,
                  "The experience is designed to guide users clearly through every step of the process.",
                  "Iskustvo je dizajnirano da vodi korisnika jasno kroz svaki korak procesa."
                )}
              </div>
            </motion.div> */}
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
                        {s.pills.map((t) => (
                          <span key={`${s.title}-${t}`} className="rx-pill">
                            <Check size={16} /> {t}
                          </span>
                        ))}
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
  const locale = useLocale();
  const listings =
    locale === "sr"
      ? [
          {
            city: "Beograd",
            type: "Stan",
            priceEur: "EUR 1.200/mes",
            priceBtc: "0.028 BTC/mes",
            tag: "Top lokacija",
            image: "/images/beograd.jpg",
          },
          {
            city: "Novi Sad",
            type: "Garsonjera",
            priceEur: "EUR 650/mes",
            priceBtc: "0.015 BTC/mes",
            tag: "Brzo useljenje",
            image: "/images/ns.jpg",
          },
          {
            city: "Budimpesta",
            type: "Loft",
            priceEur: "EUR 1.450/mes",
            priceBtc: "0.034 BTC/mes",
            tag: "EU sirenje",
            image: "/images/budapest.jpg",
          },
        ]
      : [
          {
            city: "Belgrade",
            type: "Apartment",
            priceEur: "EUR 1,200/mo",
            priceBtc: "0.028 BTC/mo",
            tag: "Prime location",
            image: "/images/beograd.jpg",
          },
          {
            city: "Novi Sad",
            type: "Studio",
            priceEur: "EUR 650/mo",
            priceBtc: "0.015 BTC/mo",
            tag: "Fast move-in",
            image: "/images/ns.jpg",
          },
          {
            city: "Budapest",
            type: "Loft",
            priceEur: "EUR 1,450/mo",
            priceBtc: "0.034 BTC/mo",
            tag: "EU expansion",
            image: "/images/budapest.jpg",
          },
        ];

  const ref = React.useRef<HTMLElement | null>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 90%", "end 10%"],
  });
  const progress = useSpring(scrollYProgress, {
    stiffness: 138,
    damping: 28,
    mass: 0.32,
  });

  const ribbonOneX = useTransform(progress, [0, 1], [reduce ? 0 : -130, reduce ? 0 : 105]);
  const ribbonOneY = useTransform(progress, [0, 1], [reduce ? 0 : 70, reduce ? 0 : -58]);
  const ribbonOneRotate = useTransform(progress, [0, 1], [reduce ? 0 : -6, reduce ? 0 : 8]);
  const ribbonTwoX = useTransform(progress, [0, 1], [reduce ? 0 : 102, reduce ? 0 : -126]);
  const ribbonTwoY = useTransform(progress, [0, 1], [reduce ? 0 : -56, reduce ? 0 : 78]);
  const ribbonTwoRotate = useTransform(progress, [0, 1], [reduce ? 0 : 7, reduce ? 0 : -6]);
  const streakY = useTransform(progress, [0, 1], [reduce ? 0 : -32, reduce ? 0 : 76]);
  const streakOpacity = useTransform(progress, [0, 0.5, 1], [0.04, 0.12, 0.05]);
  const accentX = useTransform(
    progress,
    [0, 1],
    [reduce ? "50%" : "22%", reduce ? "50%" : "78%"]
  );
  const accentY = useTransform(
    progress,
    [0, 1],
    [reduce ? "44%" : "24%", reduce ? "44%" : "68%"]
  );
  const accent = useMotionTemplate`radial-gradient(760px circle at ${accentX} ${accentY}, color-mix(in srgb, var(--gold) 23%, transparent), transparent 69%)`;

  return (
    <section id="listings" ref={ref} className="rx-container py-20 sm:py-28">
      <div
        className="relative overflow-hidden rounded-[2rem] border border-[color:var(--border)] px-5 py-10 sm:px-10 sm:py-14"
        style={{
          background:
            "linear-gradient(155deg, color-mix(in srgb, var(--surface) 90%, transparent), color-mix(in srgb, var(--surface) 72%, transparent))",
        }}
      >
        <div className="pointer-events-none absolute inset-0">
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(160deg, color-mix(in srgb, var(--surface) 94%, transparent), color-mix(in srgb, var(--surface) 74%, transparent))",
            }}
          />

          <motion.div className="absolute inset-0" style={{ background: accent }} />

          <motion.div
            className="absolute left-[-20%] top-[14%] h-[60%] w-[145%] rounded-[50%] blur-3xl sm:blur-[90px]"
            style={{
              x: ribbonOneX,
              y: ribbonOneY,
              rotate: ribbonOneRotate,
              opacity: 0.3,
              background:
                "linear-gradient(100deg, transparent 8%, color-mix(in srgb, var(--gold) 42%, transparent) 46%, transparent 90%)",
            }}
          />

          <motion.div
            className="absolute right-[-24%] top-[38%] h-[58%] w-[138%] rounded-[50%] blur-3xl sm:blur-[90px]"
            style={{
              x: ribbonTwoX,
              y: ribbonTwoY,
              rotate: ribbonTwoRotate,
              opacity: 0.25,
              background:
                "linear-gradient(84deg, transparent 12%, color-mix(in srgb, var(--gold2) 38%, transparent) 50%, transparent 92%)",
            }}
          />

          <motion.div
            className="absolute inset-x-0 top-0 h-[140%]"
            style={{
              y: streakY,
              opacity: streakOpacity,
              background:
                "linear-gradient(180deg, transparent 0%, color-mix(in srgb, var(--border) 46%, transparent) 48%, transparent 100%)",
            }}
          />
        </div>

        <div className="relative z-10">
          <SectionHeading
            eyebrow={t(locale, "Listings", "Oglasi")}
            title={t(
              locale,
              "Present listings in a clear and easy-to-scan layout",
              "Prikazi ponudu kroz jasan i pregledan raspored"
            )}
            desc={t(
              locale,
              "Listings are organized to help users quickly compare options, pricing, and key details.",
              "Oglasi su organizovani tako da korisnici lako uporede opcije, cene i kljucne detalje."
            )}
          />

          <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
            {listings.map((l, i) => (
              <FadeIn
                key={l.city}
                delay={i * 0.06}
                className="rx-card group overflow-hidden backdrop-blur-sm"
              >
                <div className="relative aspect-[16/10] overflow-hidden">
                  <Image
                    src={l.image}
                    alt={`${l.city} ${l.type}`}
                    fill
                    priority={i === 0}
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />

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
                    <div className="text-lg font-semibold text-[color:var(--text)] hover:text-white dark:text-[color:var(--text)]">
                      {l.city}
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                      <span className="rx-muted">{l.type}</span>
                      <span className="rx-muted">-</span>
                      <span className="rx-muted">{l.priceEur}</span>
                      <span className="text-[color:var(--gold)] font-semibold">
                        {l.priceBtc}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-5">
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-semibold">
                      {t(locale, "Crypto options", "Kripto opcije")}
                    </div>
                    <span className="rx-pill">
                      <Wallet size={16} className="shrink-0" /> USDC / ETH / BTC
                    </span>
                  </div>

                  <div className="rx-muted mt-3 text-sm">
                    {t(
                      locale,
                      "Everything you need in one place: deposit details, availability, and verified partner status.",
                      "Sve kljucne informacije na jednom mestu: depozit, dostupnost i verifikovan partner status."
                    )}
                  </div>

                  <a className="rx-btn rx-btn-ghost mt-5 w-full" href="#cta">
                    {t(locale, "Request access", "Zatrazi pristup")} <ArrowRight size={16} className="shrink-0" />
                  </a>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
function StatsStrip() {
  const locale = useLocale();
  const stats =
    locale === "sr"
      ? [
          { k: "Cilj lansiranja", v: "Srbija do Balkana" },
          { k: "Jasan tok od rezervacije do finalizacije", v: "Za kripto korisnike i partnere" },
          { k: "Moderan UX standard", v: "Premium iskustvo na mobilnom i desktopu" },
          { k: "Skalabilnost", v: "Regionalno do globalno" },
        ]
      : [
          { k: "Target launch", v: "Serbia to Balkans" },
          { k: "A clear journey from reservation to completion", v: "Built for crypto users and partners" },
          { k: "Modern UX standard", v: "Optimized for mobile and desktop" },
          { k: "Scalability", v: "Regional to global" },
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
  const locale = useLocale();
  const items = [
    {
      icon: Shield,
      title: t(locale, "Trust-oriented UX", "UX orijentisan na poverenje"),
      desc: t(
        locale,
        "Clear steps, confirmations, and visible states reduce user anxiety.",
        "Jasni koraci, potvrde i vidljiva stanja smanjuju nesigurnost korisnika."
      ),
    },
    {
      icon: Lock,
      title: t(locale, "Privacy and safety", "Privatnost i sigurnost"),
      desc: t(
        locale,
        "Minimize sensitive exposure, use least-privilege integrations, keep flows auditable.",
        "Smanjite izlozenost osetljivih podataka, oslonite se na integracije sa strogo kontrolisanim pristupom i proverljive tokove."
      ),
    },
    {
      icon: Check,
      title: t(locale, "Support for partners", "Podrska za partnere"),
      desc: t(
        locale,
        "Enable verified partner profiles, efficient dispute resolution, and easy access to documentation.",
        "Omogucite proverene profile partnera, efikasno resavanje sporova i lak pregled dokumentacije."
      ),
    },
  ];

  return (
    <section id="security" className="rx-container py-20 sm:py-28">
      <SectionHeading
        eyebrow={t(locale, "Security", "Bezbednost")}
        title={t(
          locale,
          "Designed to inspire trust in high-value transactions",
          "Osmisljeno da uliva poverenje u transakcijama visoke vrednosti"
        )}
        desc={t(
          locale,
          "This section highlights the safeguards, operational processes, and policies that build trust.",
          "Ova sekcija istice bezbednosne mere, operativne procese i politike koje grade poverenje."
        )}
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
  const locale = useLocale();
  const ref = React.useRef<HTMLElement | null>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 95%", "end 5%"],
  });
  const progress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 28,
    mass: 0.35,
  });

  const orbLeftX = useTransform(
    progress,
    [0, 1],
    [reduce ? 0 : -140, reduce ? 0 : 180]
  );
  const orbLeftY = useTransform(
    progress,
    [0, 1],
    [reduce ? 0 : -90, reduce ? 0 : 150]
  );
  const orbRightX = useTransform(
    progress,
    [0, 1],
    [reduce ? 0 : 170, reduce ? 0 : -200]
  );
  const orbRightY = useTransform(
    progress,
    [0, 1],
    [reduce ? 0 : 140, reduce ? 0 : -120]
  );
  const meshX = useTransform(
    progress,
    [0, 1],
    [reduce ? 0 : -50, reduce ? 0 : 56]
  );
  const meshY = useTransform(
    progress,
    [0, 1],
    [reduce ? 0 : -90, reduce ? 0 : 110]
  );
  const meshRotate = useTransform(
    progress,
    [0, 1],
    [reduce ? 0 : -4, reduce ? 0 : 4]
  );
  const meshOpacity = useTransform(progress, [0, 0.5, 1], [0.14, 0.42, 0.18]);
  const beamX = useTransform(progress, [0, 1], [reduce ? 0 : -140, reduce ? 0 : 84]);
  const beamY = useTransform(progress, [0, 1], [reduce ? 0 : -110, reduce ? 0 : 120]);
  const beamOpacity = useTransform(progress, [0, 0.5, 1], [0.08, 0.45, 0.14]);
  const particleY = useTransform(progress, [0, 1], [reduce ? 0 : 140, reduce ? 0 : -140]);
  const particleOpacity = useTransform(progress, [0, 0.5, 1], [0.06, 0.26, 0.08]);
  const scanY = useTransform(progress, [0, 1], [reduce ? 0 : -140, reduce ? 0 : 460]);
  const shellRotate = useTransform(progress, [0, 1], [reduce ? 0 : -0.7, reduce ? 0 : 0.7]);
  const spotlightX = useTransform(
    progress,
    [0, 1],
    [reduce ? "50%" : "12%", reduce ? "50%" : "86%"]
  );
  const spotlightY = useTransform(
    progress,
    [0, 1],
    [reduce ? "48%" : "16%", reduce ? "48%" : "72%"]
  );
  const spotlight = useMotionTemplate`radial-gradient(820px circle at ${spotlightX} ${spotlightY}, color-mix(in srgb, var(--gold) 32%, transparent), transparent 64%)`;

  const quotes =
    locale === "sr"
      ? [
          {
            name: "Pregledan tok za korisnike i partnere",
            role: "Agencija / Vlasnik",
            text: "Jasni koraci od pocetka do kraja",
            badge: "Jasna struktura",
          },
          {
            name: "Sigurnije iskustvo za kupce i zakupce",
            role: "Zakupac / Kupac",
            text: "Transparentan proces bez nejasnih koraka",
            badge: "Transparentan status",
          },
          {
            name: "Statusi, dokumentacija i sledeci koraci na jednom mestu",
            role: "Back office",
            text: "Koordinacija koja drzi sve strane u toku",
            badge: "Partner pregled",
          },
        ]
      : [
          {
            name: "A clear flow for users and partners",
            role: "Agency / Owner",
            text: "Clear steps from start to finish.",
            badge: "Clear structure",
          },
          {
            name: "A safer experience for buyers and renters",
            role: "Tenant / Buyer",
            text: "A transparent process without unclear steps.",
            badge: "Transparent status",
          },
          {
            name: "Statuses, documentation, and next steps in one place",
            role: "Back office",
            text: "Coordination that keeps all sides aligned.",
            badge: "Partner overview",
          },
        ];

  return (
    <section ref={ref} className="rx-container py-20 sm:py-28">
      <div
        className="relative overflow-hidden rounded-[2rem] border border-[color:var(--border)] px-5 py-10 sm:px-10 sm:py-14"
        style={{
          background:
            "linear-gradient(160deg, color-mix(in srgb, var(--surface) 88%, transparent), color-mix(in srgb, var(--surface) 74%, transparent))",
        }}
      >
        <div className="pointer-events-none absolute inset-0">
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(1050px circle at 12% 10%, color-mix(in srgb, var(--gold) 28%, transparent), transparent 60%), radial-gradient(960px circle at 90% 18%, color-mix(in srgb, var(--gold2) 22%, transparent), transparent 62%)",
            }}
          />
          <motion.div
            className="absolute inset-0"
            style={{ rotate: shellRotate, background: spotlight }}
          />

          <motion.div
            className="absolute -left-20 -top-16 h-52 w-52 rounded-full blur-3xl sm:h-72 sm:w-72"
            style={{
              x: orbLeftX,
              y: orbLeftY,
              background:
                "radial-gradient(circle at 45% 45%, color-mix(in srgb, var(--gold) 52%, transparent), transparent 72%)",
              opacity: 0.64,
            }}
            animate={
              reduce ? undefined : { scale: [1, 1.08, 1], rotate: [0, 7, 0] }
            }
            transition={
              reduce
                ? undefined
                : { duration: 10, repeat: Infinity, ease: "easeInOut" }
            }
          />

          <motion.div
            className="absolute -bottom-20 -right-20 h-56 w-56 rounded-full blur-3xl sm:h-80 sm:w-80"
            style={{
              x: orbRightX,
              y: orbRightY,
              background:
                "radial-gradient(circle at 55% 40%, color-mix(in srgb, var(--gold2) 55%, transparent), transparent 72%)",
              opacity: 0.56,
            }}
            animate={
              reduce ? undefined : { scale: [1, 1.1, 1], rotate: [0, -6, 0] }
            }
            transition={
              reduce
                ? undefined
                : { duration: 12, repeat: Infinity, ease: "easeInOut" }
            }
          />

          <motion.div
            className="absolute inset-0"
            style={{
              x: meshX,
              y: meshY,
              rotate: meshRotate,
              opacity: meshOpacity,
              backgroundImage:
                "repeating-linear-gradient(0deg, color-mix(in srgb, var(--border) 45%, transparent) 0 1px, transparent 1px 34px), repeating-linear-gradient(90deg, color-mix(in srgb, var(--border) 35%, transparent) 0 1px, transparent 1px 34px)",
              maskImage:
                "linear-gradient(to bottom, transparent, black 18%, black 82%, transparent)",
              WebkitMaskImage:
                "linear-gradient(to bottom, transparent, black 18%, black 82%, transparent)",
            }}
          />

          <motion.div
            className="absolute inset-0"
            style={{
              y: particleY,
              opacity: particleOpacity,
              backgroundImage:
                "radial-gradient(color-mix(in srgb, var(--gold) 36%, transparent) 1.4px, transparent 1.4px)",
              backgroundSize: "28px 28px",
              maskImage:
                "linear-gradient(to bottom, transparent, black 12%, black 88%, transparent)",
              WebkitMaskImage:
                "linear-gradient(to bottom, transparent, black 12%, black 88%, transparent)",
            }}
          />

          <motion.div
            className="absolute -left-[24%] -top-8 h-72 w-[170%] blur-3xl sm:h-96"
            style={{
              x: beamX,
              y: beamY,
              opacity: beamOpacity,
              background:
                "linear-gradient(100deg, transparent 6%, color-mix(in srgb, var(--gold) 36%, transparent) 48%, transparent 88%)",
              rotate: -10,
            }}
          />

          <motion.div
            className="absolute left-0 right-0 h-24"
            style={{
              y: scanY,
              opacity: beamOpacity,
              background:
                "linear-gradient(180deg, transparent 0%, color-mix(in srgb, var(--gold2) 42%, transparent) 50%, transparent 100%)",
            }}
          />
        </div>

        <div className="relative z-10">
          <SectionHeading
            eyebrow={t(locale, "Trust at every step", "Poverenje u svakom koraku")}
            title={t(locale, "RealChainX is designed so every phase feels clear, safe, and professional.", "RealChainX je osmisljen da svaka faza procesa deluje jasno, sigurno i profesionalno.")}
            desc={t(
              locale,
              "This section highlights the elements that make RealChainX secure, clear, and ready for serious transactions.",
              "Ova sekcija istice elemente koji RealChainX cine sigurnim, preglednim i spremnim za ozbiljne transakcije."
            )}
          />

          <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
            {quotes.map((q, i) => (
              <FadeIn
                key={q.name}
                delay={i * 0.06}
                className="rx-card group relative overflow-hidden p-6 backdrop-blur-sm"
              >
                <div
                  className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                  style={{
                    background:
                      "linear-gradient(130deg, color-mix(in srgb, var(--gold) 14%, transparent), transparent 60%)",
                  }}
                />
                <div className="relative z-10">
                  <div className="text-sm leading-relaxed">{q.text}</div>
                  <div className="mt-5 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-semibold">{q.name}</div>
                      <div className="rx-muted text-xs">{q.role}</div>
                    </div>
                    <span className="rx-pill ml-1">
                      <Sparkles size={16} /> {q.badge}
                    </span>
                  </div>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
function FAQ() {
  const locale = useLocale();
  const faqs =
    locale === "sr"
      ? [
          {
            q: "Da li je RealChainX vec aktivan?",
            a: "RealChainX je spreman za sledeci korak, a trenutno okupljamo partnere za lansiranje.",
          },
          {
            q: "Koja kripto sredstva su podrzana?",
            a: "Podrzana su odabrana sredstva prilagodjena jednostavnom, preglednom i pouzdanom iskustvu placanja.",
          },
          {
            q: "Kako izgleda proces kupovine?",
            a: "Proces vodi korisnika od rezervacije i potvrde uslova, preko potrebne dokumentacije, do finalizacije transakcije kroz jasan i transparentan tok.",
          },
          {
            q: "Koja trzista su prioritet?",
            a: "Platforma je postavljena da pocne na lokalnom trzistu, a zatim da se siri regionalno i medjunarodno bez promene kvaliteta iskustva.",
          },
        ]
      : [
          {
            q: "Is RealChainX already active?",
            a: "RealChainX is ready for the next step, and we are currently onboarding partners for launch.",
          },
          {
            q: "Which crypto assets are supported?",
            a: "Selected assets are supported, tailored to a simple, clear, and reliable payment experience.",
          },
          {
            q: "What does the buying process look like?",
            a: "The process guides users from reservation and terms confirmation, through required documentation, to transaction finalization in a clear and transparent flow.",
          },
          {
            q: "Which markets are priority?",
            a: "The platform is set up to start in the local market, then expand regionally and internationally without changing the quality of the experience.",
          },
        ];

  return (
    <section id="faq" className="rx-container py-20 sm:py-28">
      <SectionHeading
        eyebrow="FAQ"
        title={t(locale, "Answer the questions that block trust", "Otklonite nedoumice koje usporavaju odluku")}
        desc={t(
          locale,
          "Keep the tone calm, direct, and transparent. High-value products win on clarity.",
          "Neka komunikacija bude direktna, smirena i transparentna. Jasnoca gradi poverenje tamo gde je ono najvaznije."
        )}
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
  const locale = useLocale();
  const ref = React.useRef<HTMLElement | null>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 92%", "end 8%"],
  });
  const progress = useSpring(scrollYProgress, {
    stiffness: 192,
    damping: 22,
    mass: 0.34,
  });
  const panelTopY = useTransform(progress, [0, 1], [reduce ? 0 : 158, reduce ? 0 : -186]);
  const panelBottomY = useTransform(progress, [0, 1], [reduce ? 0 : -164, reduce ? 0 : 214]);
  const panelTopOpacity = useTransform(progress, [0, 0.5, 1], [0.18, 0.44, 0.2]);
  const panelBottomOpacity = useTransform(progress, [0, 0.5, 1], [0.16, 0.4, 0.18]);
  const latticeY = useTransform(progress, [0, 1], [reduce ? 0 : 96, reduce ? 0 : -122]);
  const latticeOpacity = useTransform(progress, [0, 0.5, 1], [0.12, 0.3, 0.14]);
  const dustY = useTransform(progress, [0, 1], [reduce ? 0 : -62, reduce ? 0 : 122]);
  const dustOpacity = useTransform(progress, [0, 0.5, 1], [0.08, 0.18, 0.1]);
  const sweepY = useTransform(progress, [0, 1], [reduce ? 0 : -240, reduce ? 0 : 430]);
  const sweepOpacity = useTransform(progress, [0, 0.5, 1], [0.1, 0.34, 0.14]);
  const blurVeilOpacity = useTransform(progress, [0, 0.5, 1], [0.18, 0.3, 0.22]);
  const blurOverlayOpacity = useTransform(progress, [0, 0.5, 1], [0.18, 0.32, 0.22]);
  const glowPrimaryY = useTransform(
    progress,
    [0, 1],
    [reduce ? "46%" : "18%", reduce ? "46%" : "76%"]
  );
  const glowSecondaryY = useTransform(
    progress,
    [0, 1],
    [reduce ? "54%" : "84%", reduce ? "54%" : "22%"]
  );
  const glowPrimary = useMotionTemplate`radial-gradient(980px circle at 26% ${glowPrimaryY}, color-mix(in srgb, var(--gold) 40%, transparent), transparent 72%)`;
  const glowSecondary = useMotionTemplate`radial-gradient(920px circle at 74% ${glowSecondaryY}, color-mix(in srgb, var(--gold2) 32%, transparent), transparent 74%)`;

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
      setErrorMessage(
        t(locale, "Enter a valid email address.", "Unesite validnu email adresu.")
      );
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
            ? t(
                locale,
                "Too many requests. Please try again in a minute.",
                "Previse zahteva. Pokusajte ponovo za minut."
              )
            : t(
                locale,
                "Could not join waitlist. Please try again.",
                "Nije moguce pridruziti se listi cekanja. Pokusajte ponovo."
              ));
        setErrorMessage(message);
        return;
      }

      setSuccessMessage(
        data?.alreadyJoined
          ? t(locale, "You are already on the waitlist.", "Vec ste na listi cekanja.")
          : t(
              locale,
              "You are in. We will reach out with updates soon.",
              "Prijavljeni ste. Uskoro vam saljemo novosti."
            )
      );
      setEmail("");
    } catch {
      setErrorMessage(
        t(locale, "Network error. Please try again.", "Mrezna greska. Pokusajte ponovo.")
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section id="cta" ref={ref} className="rx-container py-20 sm:py-28">
      <div
        className="rx-card relative overflow-hidden p-8 sm:p-12"
        style={{
          background:
            "linear-gradient(160deg, color-mix(in srgb, var(--surface) 88%, transparent), color-mix(in srgb, var(--surface) 72%, transparent))",
        }}
      >
        <div className="pointer-events-none absolute inset-0">
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(1020px circle at 14% 16%, color-mix(in srgb, var(--gold) 32%, transparent), transparent 66%), radial-gradient(980px circle at 86% 80%, color-mix(in srgb, var(--gold2) 28%, transparent), transparent 68%)",
            }}
          />

          <motion.div className="absolute inset-0" style={{ background: glowPrimary }} />
          <motion.div className="absolute inset-0" style={{ background: glowSecondary }} />

          <motion.div
            className="absolute -inset-x-16 -inset-y-6"
            style={{
              y: latticeY,
              opacity: latticeOpacity,
              backgroundImage:
                "repeating-linear-gradient(118deg, color-mix(in srgb, var(--gold) 14%, var(--border)) 0 1px, transparent 1px 46px), repeating-linear-gradient(62deg, color-mix(in srgb, var(--gold2) 12%, var(--border)) 0 1px, transparent 1px 46px)",
              maskImage:
                "linear-gradient(to bottom, transparent, black 14%, black 86%, transparent)",
              WebkitMaskImage:
                "linear-gradient(to bottom, transparent, black 14%, black 86%, transparent)",
            }}
            animate={reduce ? undefined : { x: [0, 18, 0] }}
            transition={
              reduce
                ? undefined
                : { duration: 9, repeat: Infinity, ease: "easeInOut" }
            }
          />

          <motion.div
            className="absolute -left-[26%] top-[-34%] h-[84%] w-[160%] blur-3xl sm:blur-[96px]"
            style={{
              y: panelTopY,
              opacity: panelTopOpacity,
              background:
                "linear-gradient(128deg, transparent 10%, color-mix(in srgb, var(--gold) 56%, transparent) 48%, transparent 90%)",
              rotate: -13,
              clipPath: "polygon(0 0, 86% 0, 100% 100%, 14% 100%)",
            }}
            animate={reduce ? undefined : { scale: [1, 1.11, 1], x: [0, 22, 0] }}
            transition={
              reduce
                ? undefined
                : { duration: 8.5, repeat: Infinity, ease: "easeInOut" }
            }
          />

          <motion.div
            className="absolute -right-[28%] -bottom-[32%] h-[84%] w-[156%] blur-3xl sm:blur-[96px]"
            style={{
              y: panelBottomY,
              opacity: panelBottomOpacity,
              background:
                "linear-gradient(52deg, transparent 12%, color-mix(in srgb, var(--gold2) 52%, transparent) 52%, transparent 92%)",
              rotate: 12,
              clipPath: "polygon(10% 0, 100% 0, 88% 100%, 0 100%)",
            }}
            animate={reduce ? undefined : { scale: [1, 1.12, 1], x: [0, -20, 0] }}
            transition={
              reduce
                ? undefined
                : { duration: 9.5, repeat: Infinity, ease: "easeInOut" }
            }
          />

          <motion.div
            className="absolute inset-0"
            style={{
              y: dustY,
              opacity: dustOpacity,
              backgroundImage:
                "radial-gradient(color-mix(in srgb, var(--gold) 30%, transparent) 1.1px, transparent 1.1px)",
              backgroundSize: "24px 24px",
              maskImage:
                "linear-gradient(to bottom, transparent, black 16%, black 84%, transparent)",
              WebkitMaskImage:
                "linear-gradient(to bottom, transparent, black 16%, black 84%, transparent)",
            }}
          />

          <motion.div
            className="absolute -inset-x-10 top-[-28%] h-[46%] blur-3xl"
            style={{
              y: sweepY,
              opacity: sweepOpacity,
              background:
                "linear-gradient(180deg, transparent 0%, color-mix(in srgb, var(--gold) 46%, transparent) 52%, transparent 100%)",
            }}
            animate={reduce ? undefined : { scale: [1, 1.1, 1], x: [0, 30, 0] }}
            transition={
              reduce
                ? undefined
                : { duration: 7.5, repeat: Infinity, ease: "easeInOut" }
            }
          />

          <motion.div
            className="absolute -inset-y-8 inset-x-0"
            style={{
              opacity: blurVeilOpacity,
              backdropFilter: "blur(1.2px)",
              WebkitBackdropFilter: "blur(1.2px)",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--surface) 20%, transparent), transparent 34%, color-mix(in srgb, var(--surface) 14%, transparent))",
            }}
          />

          <motion.div
            className="absolute -inset-x-8 -inset-y-12"
            style={{
              opacity: blurOverlayOpacity,
              backdropFilter: "blur(3.8px)",
              WebkitBackdropFilter: "blur(3.8px)",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--surface) 18%, transparent), transparent 36%, color-mix(in srgb, var(--surface) 14%, transparent))",
            }}
          />
        </div>

        <div className="relative z-10">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            <div className="md:col-span-7">
              <div className="rx-pill w-fit">
                <Sparkles size={16} />
                <span>{t(locale, "Early access", "Rani pristup")}</span>
              </div>
              <h3 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl font-display">
                {t(
                  locale,
                  "Be among the first to experience RealChainX",
                  "Budite medju prvima koji ce iskusiti RealChainX"
                )}
              </h3>
              <p className="rx-muted mt-3 max-w-xl text-base">
                {t(
                  locale,
                  "Sign up to receive launch updates, platform access information, and next steps for users and partners.",
                  "Prijavite se da dobijete novosti o lansiranju, pristupu platformi i narednim koracima za korisnike i partnere."
                )}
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
                    placeholder={t(locale, "Email for early access", "Unesite email")}
                    autoComplete="email"
                    inputMode="email"
                    aria-label={t(locale, "Email for early access", "Unesite email")}
                    aria-invalid={Boolean(errorMessage)}
                    disabled={isSubmitting}
                  />
                  <button
                    className="rx-btn rx-btn-primary whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-70"
                    type="submit"
                    disabled={isSubmitting}
                  >
                    {isSubmitting
                      ? t(locale, "Joining...", "Prijavljivanje...")
                      : t(locale, "Join waitlist", "Pridruzi se listi cekanja")} <ArrowRight size={16} />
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
                <div className="text-sm font-semibold">
                  {t(locale, "What you get", "Sta mozete da ocekujete")}
                </div>
                <div className="mt-4 space-y-3 text-sm">
                  {(locale === "sr"
                    ? [
                        "Rani pristup platformi i novim funkcijama",
                        "Novosti o lansiranju i razvoju proizvoda",
                        "Uvid u tok rezervacije, kupovine i partner koordinacije",
                        "Informacije o podrzanim trzistima, partnerima i narednim koracima",
                      ]
                    : [
                        "Early access to the platform and new features",
                        "Launch and product development updates",
                        "Insight into reservation, purchase, and partner coordination flows",
                        "Information on supported markets, partners, and next steps",
                      ]
                  ).map((t) => (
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
                  {t(locale, "Back to top", "Nazad na vrh")} <ArrowRight size={16} />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
function Footer() {
  const locale = useLocale();
  const footerLinks =
    locale === "sr"
      ? [
          { label: "Privatnost", href: "/privacy" },
          { label: "Uslovi", href: "/terms" },
          { label: "Partneri", href: "/partners" },
          { label: "Kontakt", href: "/contact" },
        ]
      : [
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
              &copy; {new Date().getFullYear()} RealChainX. {t(locale, "All rights reserved.", "Sva prava zadrzana.")}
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
  const [locale, setLocale] = React.useState<Locale>("en");

  React.useEffect(() => {
    const storedLocale =
      typeof window !== "undefined"
        ? window.localStorage.getItem(LOCALE_STORAGE_KEY)
        : null;
    const initialLocale = normalizeLocale(storedLocale ?? readLocaleFromCookie());
    setLocale(initialLocale);
    document.documentElement.lang = localeToHtmlLang(initialLocale);
  }, []);

  const handleLocaleChange = React.useCallback((nextLocale: Locale) => {
    setLocale(nextLocale);
    persistLocale(nextLocale);
  }, []);

  return (
    <LocaleContext.Provider value={locale}>
      <ScrollProgress />
      <Header locale={locale} onLocaleChange={handleLocaleChange} />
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
    </LocaleContext.Provider>
  );
}
