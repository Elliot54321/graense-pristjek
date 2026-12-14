import type { Metadata } from "next";
import { Archivo, Geist, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import Link from "next/link";
import { Suspense } from "react";
import { BasketLink } from "@/components/basket-link";
import { Freshness } from "@/components/freshness";
import { ListBar } from "@/components/list-bar";
import { MobileMenu, SiteNav } from "@/components/site-nav";
import { visibleCategories } from "@/components/visible-categories";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// Headings, prices and the logo (a variable font: every weight in one file).
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // Pages set their own title ("Din indkøbsliste"); the template adds the site name.
  title: { default: `${SITE_NAME} – find den billigste grænsebutik`, template: `%s – ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  // The share card (app/opengraph-image.tsx) is added automatically.
  openGraph: { siteName: SITE_NAME, locale: "da_DK", type: "website", url: "/", description: SITE_DESCRIPTION },
  twitter: { card: "summary_large_image" },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // For the "Kategorier" menus; cached for an hour like the category pages (categoryCounts).
  const categories = await visibleCategories();
  return (
    <html lang="da" className={`${geistSans.variable} ${geistMono.variable} ${archivo.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        {/* Road-sign blue with the logo's "grænsen" in signal yellow (design "Vejskilt"). */}
        <header className="sticky top-0 z-10 bg-brand text-white">
          <div className="relative mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3">
            {/* One word like the domain, but two-toned so "Pris" and "grænsen" read apart. */}
            <Link href="/" aria-label={SITE_NAME} className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
              <span aria-hidden>
                Pris<span className="text-signal">grænsen</span>
              </span>
            </Link>
            <SiteNav categories={categories} />
            <div className="flex items-center gap-2 md:ml-auto">
              <BasketLink />
              <MobileMenu categories={categories} />
            </div>
          </div>
        </header>
        <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pt-6 pb-5 sm:pt-8">{children}</div>
        {/* Full-width band; inside, the price info and the page links share the width on wider screens. */}
        <footer className="mt-10 border-t border-zinc-200 bg-white">
          <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-8 text-sm text-zinc-600 md:grid-cols-[2fr_1fr]">
            <div>
              <p className="font-display text-base font-extrabold tracking-tight text-brand">
                Pris<span className="text-brand-dark">grænsen</span>
              </p>
              <p className="mt-2">
                Sammenligner priserne hos Fleggaard, Calle, Poetzsch, Scandinavian Park og BorderShop, så du kan se, hvor
                din indkøbsliste bliver billigst. Siden er uafhængig og ikke tilknyttet nogen af butikkerne.
              </p>
              <div className="mt-3 text-xs text-zinc-500">
                Priserne hentes fra butikkernes hjemmesider og aviser hver nat og kan afvige fra priserne i butikken.
                <Suspense>
                  <Freshness />
                </Suspense>
              </div>
            </div>
            <nav aria-label="Sidefod">
              <p className="font-semibold text-zinc-900">Sider</p>
              <ul className="mt-2 flex flex-col">
                {[
                  { href: "/guide", label: "Sådan gør du" },
                  { href: "/om", label: "Om os – priser og dine data" },
                  { href: "/kontakt", label: "Kontakt" },
                  { href: "/liste", label: "Din indkøbsliste" },
                ].map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="inline-flex min-h-9 items-center underline-offset-2 hover:underline">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </footer>
        {/* The shopping list at the bottom of the screen once it has items (not on the list itself). */}
        <ListBar />
        {/* Cookie-free page-view counts (Vercel Web Analytics); no consent banner needed. */}
        <Analytics />
      </body>
    </html>
  );
}
