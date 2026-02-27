import type { Metadata } from "next";
import { CircleCheck, Scale, Wallet, ShieldAlert } from "lucide-react";
import FooterPageLayout from "@/components/footer-pages/FooterPageLayout";

export const metadata: Metadata = {
  title: "Terms of Service | RealChainX",
  description:
    "Terms governing use of RealChainX services, including account responsibilities, platform conduct, and transaction limitations.",
};

const highlights = [
  {
    icon: Scale,
    title: "Use of service",
    text: "Using RealChainX means you agree to lawful use, honest information, and compliance with applicable regulations.",
  },
  {
    icon: Wallet,
    title: "Transaction responsibility",
    text: "Users remain responsible for wallet custody, network fees, and validating destination addresses before settlement.",
  },
  {
    icon: ShieldAlert,
    title: "Risk and limitations",
    text: "Digital asset values and network conditions can change rapidly; platform availability is provided without guaranteed uptime.",
  },
  {
    icon: CircleCheck,
    title: "Partner standards",
    text: "Property partners must provide accurate listing details and maintain clear communication through the booking flow.",
  },
];

export default function TermsPage() {
  return (
    <FooterPageLayout
      currentRoute="/terms"
      eyebrow="Legal"
      title="Terms of Service"
      description="Last updated: February 27, 2026. These terms outline account, platform, and transactional expectations for RealChainX users and partners."
    >
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {highlights.map((item) => {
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
        <h2 className="text-xl font-semibold font-display">Core Terms</h2>
        <ul className="rx-muted mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed">
          <li>Accounts must be created with accurate information and secured credentials.</li>
          <li>Listings and bookings are subject to partner confirmation and legal documentation requirements.</li>
          <li>Users are responsible for tax, reporting, and legal obligations tied to their transactions.</li>
          <li>Abusive behavior, fraud, and unauthorized platform use may result in suspension or termination.</li>
        </ul>
      </section>

      <section className="rx-card p-6 sm:p-8">
        <h2 className="text-xl font-semibold font-display">No Financial or Legal Advice</h2>
        <p className="rx-muted mt-4 text-sm leading-relaxed">
          Content on RealChainX is provided for informational purposes and does not constitute legal, tax, or
          investment advice. Users should obtain independent professional advice before making high-value decisions.
        </p>
      </section>

      <section className="rx-card p-6 sm:p-8">
        <h2 className="text-xl font-semibold font-display">Questions About Terms</h2>
        <p className="rx-muted mt-4 text-sm leading-relaxed">
          Legal inquiries can be sent to{" "}
          <a className="text-[color:var(--gold)] hover:underline" href="mailto:legal@realchainx.net">
            legal@realchainx.net
          </a>
          . Continued use of the platform after policy updates constitutes acceptance of revised terms.
        </p>
      </section>
    </FooterPageLayout>
  );
}
