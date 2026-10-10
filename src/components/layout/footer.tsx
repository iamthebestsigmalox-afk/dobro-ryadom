import Link from "next/link";
import { Mail, MessageCircle, Phone } from "lucide-react";
import { getI18n } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n";
import { Logo } from "./logo";

export async function Footer() {
  const { t } = await getI18n();
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  const phone = process.env.NEXT_PUBLIC_CONTACT_PHONE;
  const telegram = process.env.NEXT_PUBLIC_CONTACT_TELEGRAM;

  const platform = [
    { href: "/catalog", label: t.nav.catalog },
    { href: "/map", label: t.nav.map },
    { href: "/for-stores", label: t.nav.forStores },
    { href: "/volunteers", label: t.nav.volunteers },
    { href: "/organizations", label: t.nav.organizations },
    { href: "/about", label: t.nav.about },
  ];
  const documents = [
    { href: "/safety", label: t.footer.safetyRules },
    { href: "/privacy", label: t.footer.privacy },
    { href: "/terms", label: t.footer.terms },
  ];

  const linkClass = "text-sm text-muted transition hover:text-accent-text";

  return (
    <footer className="mt-auto border-t border-line bg-bg-subtle">
      <div className="container-page grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="max-w-sm space-y-4">
          <Logo name={t.brand.name} tagline={t.brand.tagline} />
          <p className="text-sm leading-relaxed text-muted">{t.footer.about}</p>
          <p className="text-xs font-medium text-subtle">{t.footer.disclaimer}</p>
        </div>
        <FooterColumn title={t.footer.platform}>
          {platform.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className={linkClass}>
                {l.label}
              </Link>
            </li>
          ))}
        </FooterColumn>
        <FooterColumn title={t.footer.documents}>
          {documents.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className={linkClass}>
                {l.label}
              </Link>
            </li>
          ))}
        </FooterColumn>
        <FooterColumn title={t.footer.contacts}>
          {email ? (
            <li>
              <a href={`mailto:${email}`} className={`${linkClass} inline-flex items-center gap-2`}>
                <Mail className="size-4" /> {email}
              </a>
            </li>
          ) : null}
          {phone ? (
            <li>
              <a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className={`${linkClass} inline-flex items-center gap-2`}>
                <Phone className="size-4" /> {phone}
              </a>
            </li>
          ) : null}
          {telegram ? (
            <li>
              <a href={`https://t.me/${telegram.replace(/^@/, "")}`} target="_blank" rel="noopener noreferrer" className={`${linkClass} inline-flex items-center gap-2`}>
                <MessageCircle className="size-4" /> {t.footer.telegram}
              </a>
            </li>
          ) : null}
          <li>
            <Link href="/#contact" className={linkClass}>
              {t.footer.contactForm}
            </Link>
          </li>
        </FooterColumn>
      </div>
      <div className="border-t border-line">
        <div className="container-page flex flex-col gap-2 py-6 text-xs text-subtle sm:flex-row sm:items-center sm:justify-between">
          <p>{fmt(t.common.copyright, { year: new Date().getFullYear() })}</p>
          <p>{t.brand.name} · {t.brand.tagline}</p>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-4 text-sm font-bold text-fg">{title}</h3>
      <ul className="space-y-2.5">{children}</ul>
    </div>
  );
}
