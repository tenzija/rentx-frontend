import type { Metadata } from "next";
import { Database, Globe, Lock, Shield } from "lucide-react";
import FooterPageLayout from "@/components/footer-pages/FooterPageLayout";

export const metadata: Metadata = {
  title: "Privacy Policy | RealChainX",
  description:
    "How RealChainX collects, uses, secures, and protects personal information across the RentX platform.",
};

const principles = [
  {
    icon: Database,
    title: "Minimal collection",
    text: "We collect only the information needed to operate listings, waitlist access, support, and account security.",
  },
  {
    icon: Shield,
    title: "Purpose-bound usage",
    text: "Personal data is used for platform operations, fraud prevention, legal obligations, and service improvements.",
  },
  {
    icon: Lock,
    title: "Security controls",
    text: "Sensitive workflows are protected with role-based access, transport security, and ongoing monitoring.",
  },
  {
    icon: Globe,
    title: "Transparent transfers",
    text: "When data is processed across regions, we use safeguards required by applicable privacy frameworks.",
  },
];

export default function PrivacyPage() {
  return (
    <FooterPageLayout
      currentRoute="/privacy"
      eyebrow="Policy"
      title="Privacy Policy"
      description="Last updated: February 27, 2026. This summary explains our current data handling approach for the landing and dashboard surfaces."
    >
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {principles.map((item) => {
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
        <h2 className="text-xl font-semibold font-display">Information We Collect</h2>
        <ul className="rx-muted mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed">
          <li>Contact details provided via waitlist or support requests.</li>
          <li>Account and wallet-related identifiers used for authentication and platform integrity.</li>
          <li>Usage data such as pages viewed, interaction events, and request metadata.</li>
          <li>Compliance records required for fraud controls and jurisdiction-specific obligations.</li>
        </ul>
      </section>

      <section className="rx-card p-6 sm:p-8">
        <h2 className="text-xl font-semibold font-display">How We Use Information</h2>
        <p className="rx-muted mt-4 text-sm leading-relaxed">
          We use personal data to deliver services, maintain platform reliability, communicate product updates, and
          protect users and partners against abuse. We do not sell personal data. If processing purposes materially
          change, we update this page and any required notices.
        </p>
      </section>

      <section className="rx-card p-6 sm:p-8">
        <h2 className="text-xl font-semibold font-display">Retention, Rights, and Contact</h2>
        <p className="rx-muted mt-4 text-sm leading-relaxed">
          Data is retained only as long as needed for service delivery, legal compliance, and dispute handling. You may
          request access, correction, deletion, or export of your data where permitted by law. Contact{" "}
          <a className="text-[color:var(--gold)] hover:underline" href="mailto:privacy@realchainx.net">
            privacy@realchainx.net
          </a>{" "}
          for privacy requests.
        </p>
      </section>
    </FooterPageLayout>
  );
}
