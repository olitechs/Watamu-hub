import Link from "next/link";

import { MotionToggle } from "@/components/motion";
import {
  CONTACT_EMAIL,
  CONTACT_WHATSAPP,
  CONTACT_WHATSAPP_LABEL,
  SOCIAL_LINKS,
} from "@/lib/site";

// Static year: `new Date()` is not allowed during prerender (Cache Components).
const YEAR = 2026;

/**
 * Site footer: contact details, quick links, socials and the short
 * licence/legal line. Server component — no interactivity needed.
 */
export function SiteFooter() {
  return (
    <footer className="bg-night text-white/80">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="font-heading text-lg font-semibold text-white">
              Watamu<span className="text-sun">Hub</span>
            </p>
            <p className="mt-3 text-sm leading-relaxed text-white/70">
              A boutique coastal agency for villas, beachfront homes and land in
              Watamu, Kilifi County.
            </p>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-white">Contact</h2>
            <ul className="mt-3 space-y-2 text-sm text-white/70">
              <li>
                <a
                  className="hover:text-white hover:underline hover:underline-offset-4"
                  href={`https://wa.me/${CONTACT_WHATSAPP}`}
                >
                  WhatsApp: {CONTACT_WHATSAPP_LABEL}
                </a>
              </li>
              <li>
                <a
                  className="hover:text-white hover:underline hover:underline-offset-4"
                  href={`mailto:${CONTACT_EMAIL}`}
                >
                  {CONTACT_EMAIL}
                </a>
              </li>
              <li className="text-white/60">Watamu town, Kilifi County, Kenya</li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-white">Explore</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link className="text-white/70 hover:text-white hover:underline hover:underline-offset-4" href="/properties">
                  Properties
                </Link>
              </li>
              <li>
                <Link className="text-white/70 hover:text-white hover:underline hover:underline-offset-4" href="/activities">
                  Activities
                </Link>
              </li>
              <li>
                <Link className="text-white/70 hover:text-white hover:underline hover:underline-offset-4" href="/fundis">
                  Fundi Finder
                </Link>
              </li>
              <li>
                <Link className="text-white/70 hover:text-white hover:underline hover:underline-offset-4" href="/fundis/join">
                  Join as a fundi
                </Link>
              </li>
              <li>
                <Link className="text-white/70 hover:text-white hover:underline hover:underline-offset-4" href="/properties#enquire">
                  Book a viewing
                </Link>
              </li>
              <li>
                <Link className="text-white/70 hover:text-white hover:underline hover:underline-offset-4" href="/villas">
                  Villa Sync
                </Link>
              </li>
              <li>
                <Link className="text-white/70 hover:text-white hover:underline hover:underline-offset-4" href="/status">
                  Status Board
                </Link>
              </li>
              <li>
                <Link className="text-white/70 hover:text-white hover:underline hover:underline-offset-4" href="/transport">
                  Transport Guide
                </Link>
              </li>
              <li>
                <Link className="text-white/70 hover:text-white hover:underline hover:underline-offset-4" href="/catch">
                  Catch Board
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-white">Follow</h2>
            {/*
              Official social handles are not confirmed yet (see
              `src/lib/site.ts` → SOCIAL_LINKS). Accounts with `href: null`
              render as clearly marked "coming soon" placeholders instead of
              linking to a platform homepage.
            */}
            <ul className="mt-3 space-y-2 text-sm">
              {SOCIAL_LINKS.map((social) => (
                <li key={social.label}>
                  {social.href ? (
                    <a
                      className="text-white/70 hover:text-white hover:underline hover:underline-offset-4"
                      href={social.href}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      {social.label}
                    </a>
                  ) : (
                    <span className="text-white/70">
                      {social.label}{" "}
                      <span className="text-xs text-white/70">
                        — coming soon
                      </span>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-white/10 pt-6 text-xs leading-relaxed text-white/50 sm:flex-row sm:items-end sm:justify-between">
          <p className="max-w-3xl">
            © {YEAR} Watamu Hub. Property listings are illustrative demo
            content. Estate agency operations in Kenya are subject to the Estate Agents Act
            (Cap. 533); verification and licence details are provided on request.
          </p>
          <MotionToggle />
        </div>
      </div>
    </footer>
  );
}
