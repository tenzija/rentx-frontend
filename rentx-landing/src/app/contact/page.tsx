import type { Metadata } from "next";
import { Clock3, Headphones, Mail, MessageSquareText, Users } from "lucide-react";
import FooterPageLayout from "@/components/footer-pages/FooterPageLayout";

export const metadata: Metadata = {
  title: "Contact | RealChainX",
  description:
    "Contact RealChainX for support, partnerships, and product inquiries related to RentX landing and dashboard experiences.",
};

const channels = [
  {
    icon: Mail,
    title: "General",
    detail: "hello@realchainx.net",
    href: "mailto:hello@realchainx.net",
    note: "Product questions, launch details, and platform overviews.",
  },
  {
    icon: Headphones,
    title: "Support",
    detail: "support@realchainx.net",
    href: "mailto:support@realchainx.net",
    note: "Account issues, booking flow help, and dashboard troubleshooting.",
  },
  {
    icon: Users,
    title: "Partnerships",
    detail: "partners@realchainx.net",
    href: "mailto:partners@realchainx.net",
    note: "Agency onboarding, integrations, and market expansion initiatives.",
  },
];

export default function ContactPage() {
  return (
    <FooterPageLayout
      currentRoute="/contact"
      eyebrow="Contact"
      title="Reach The RealChainX Team"
      description="We respond quickly to operational, legal, and partnership requests. Use the channel that best matches your request type."
    >
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {channels.map((channel) => {
          const Icon = channel.icon;
          return (
            <article key={channel.title} className="rx-card p-6">
              <div
                className="grid h-10 w-10 place-items-center rounded-2xl"
                style={{
                  background: "linear-gradient(135deg, var(--gold), var(--gold2))",
                  color: "#0A0A0B",
                }}
              >
                <Icon size={18} />
              </div>
              <h2 className="mt-4 text-lg font-semibold">{channel.title}</h2>
              <a
                href={channel.href}
                className="mt-2 inline-flex text-sm font-medium text-[color:var(--gold)] transition hover:opacity-90"
              >
                {channel.detail}
              </a>
              <p className="rx-muted mt-3 text-sm leading-relaxed">{channel.note}</p>
            </article>
          );
        })}
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <article className="rx-card p-6 sm:p-8">
          <h2 className="flex items-center gap-2 text-xl font-semibold font-display">
            <Clock3 size={18} /> Response Window
          </h2>
          <p className="rx-muted mt-3 text-sm leading-relaxed">
            Standard response time is within 1 business day for general and support requests. Partnership and legal
            inquiries are typically answered within 2 business days.
          </p>
        </article>
        <article className="rx-card p-6 sm:p-8">
          <h2 className="flex items-center gap-2 text-xl font-semibold font-display">
            <MessageSquareText size={18} /> Preferred Details
          </h2>
          <ul className="rx-muted mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed">
            <li>Your full name and company (if applicable).</li>
            <li>The route and feature you are referencing.</li>
            <li>Any relevant transaction or booking identifier.</li>
            <li>A clear statement of the issue or partnership goal.</li>
          </ul>
        </article>
      </section>
    </FooterPageLayout>
  );
}
