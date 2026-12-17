import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: {
    default: "Admin · Watamu Hub",
    template: "%s · Admin · Watamu Hub",
  },
  robots: { index: false, follow: false },
};

/**
 * Root layout for everything under /admin. Keeps admin screens out of search
 * engines; the actual auth guard lives in the `(dashboard)` layout + each page
 * (and `/admin/login` renders its own public sign-in screen).
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return children;
}
