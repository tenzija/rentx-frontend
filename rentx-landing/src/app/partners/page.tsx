import type { Metadata } from "next";
import { Building2, Globe2, Handshake, ShieldCheck, Wallet } from "lucide-react";
import FooterPageLayout from "@/components/footer-pages/FooterPageLayout";

export const metadata: Metadata = {
  title: "Partners | RealChainX",
  description:
    "Partner with RealChainX as an agency, property owner, or service provider and scale crypto-ready real estate operations.",
};

const partnerBenefits = [
  {
    icon: Building2,
    title: "Property operator toolkit",
    text: "Manage inventory, reservation states, and onboarding with a clean interface built for execution speed.",
  },
  {
    icon: Wallet,
    title: "Crypto-enabled settlement",
    text: "Support modern payment preferences while keeping the process understandable for mainstream renters and buyers.",
  },
  {
    icon: ShieldCheck,
    title: "Trust-first controls",
    text: "Leverage verification workflows, transparent status updates, and auditable transaction timelines.",
  },
  {
    icon: Globe2,
    title: "Regional to global scale",
    text: "Launch in one market, then replicate operational patterns across additional geographies without redesigning flows.",
  },
];

const partnerTracks = [
  {
    title: "Agency Partners",
    description: "Best for brokerages and agencies that need portfolio-level listing management and booking coordination.",
  },
  {
    title: "Property Owners",
    description: "Best for independent owners that want streamlined tenant or buyer intake with crypto-first options.",
  },
  {
    title: "Service Integrators",
    description: "Best for escrow, compliance, and data vendors integrating into the RealChainX transaction lifecycle.",
  },
];

export default function PartnersPage() {
  return (
    <FooterPageLayout
      currentRoute="/partners"
      eyebrow="Partnerships"
      title="Build The Future Of Crypto Real Estate With Us"
      description="RealChainX partners with agencies, owners, and infrastructure providers to deliver premium transaction experiences across markets."
    >
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {partnerBenefits.map((item) => {
          const Icon = item.icon;
          return (
            <article key={item.title} className="rx-card p-6">
              <div className="flex items-start gap-3">
                <div
                  className="grid h-10 w-10 place-items-center rounded-2xl"
                  style={{
                    background: "linear-gradient(135deg, var(--gold), var(--gold2))",
                    color: "#0A0A0B",
                  }}
                >
                  <Icon size={18} />
                </div>
                <div>
                  <h2 className="text-lg font-semibold">{item.title}</h2>
                  <p className="rx-muted mt-2 text-sm leading-relaxed">{item.text}</p>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      <section className="rx-card p-6 sm:p-8">
        <h2 className="text-xl font-semibold font-display">Partner Tracks</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          {partnerTracks.map((track) => (
            <article key={track.title} className="rounded-2xl border border-[color:var(--border)] p-5">
              <h3 className="text-base font-semibold">{track.title}</h3>
              <p className="rx-muted mt-2 text-sm leading-relaxed">{track.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="rx-card p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-semibold font-display">Start A Partnership Conversation</h2>
            <p className="rx-muted mt-2 text-sm leading-relaxed">
              Share your portfolio, market focus, or integration capability. We will coordinate a scoped onboarding
              path with your team.
            </p>
          </div>
          <a className="rx-btn rx-btn-primary whitespace-nowrap" href="mailto:partners@realchainx.net">
            <Handshake size={16} /> Contact partners team
          </a>
        </div>
      </section>
    </FooterPageLayout>
  );
}
