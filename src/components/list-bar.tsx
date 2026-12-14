"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useBasket } from "./basket";

/**
 * The shopping list as a bar at the bottom of the screen (design "Vejskilt", 2026-12-13): shown
 * once the list has items, on every page but the list itself, so "Se listen" is always one tap
 * away while searching. It only counts items - the price comparison stays on /liste, so this
 * makes no requests. A spacer of the same height keeps the bar from covering the footer.
 */
export function ListBar() {
  const count = useBasket().length;
  const pathname = usePathname();
  if (!count || pathname === "/liste") return null;
  return (
    <>
      <div aria-hidden className="h-24" />
      <div className="fixed inset-x-0 bottom-0 z-20 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-4">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 rounded-2xl bg-zinc-900 py-2.5 pl-4 pr-2.5 text-white shadow-[0_8px_24px_rgba(17,24,39,0.25)] sm:pl-5">
          <p className="min-w-0">
            <span className="block text-xs text-zinc-300">Din indkøbsliste</span>
            <span className="block font-display text-lg font-bold leading-tight">
              {count} {count === 1 ? "vare" : "varer"}
            </span>
          </p>
          <Link
            href="/liste"
            className="flex min-h-11 shrink-0 items-center rounded-xl bg-signal px-4 text-sm font-bold text-zinc-900 hover:bg-signal-dark"
          >
            Se billigste butik
          </Link>
        </div>
      </div>
    </>
  );
}
