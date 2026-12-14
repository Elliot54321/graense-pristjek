"use client";

import Link from "next/link";
import { useBasket } from "./basket";

/** "Indkøbsliste" in the blue header: white, with the item count on a yellow dot. */
export function BasketLink() {
  const count = useBasket().length;
  return (
    <Link
      href="/liste"
      aria-label={count ? `Indkøbsliste, ${count} ${count === 1 ? "vare" : "varer"}` : undefined}
      className="flex min-h-10 items-center gap-2 rounded-lg bg-white px-3 text-sm font-semibold text-brand hover:bg-brand-soft"
    >
      Indkøbsliste
      {count > 0 && (
        <span aria-hidden className="flex h-6 min-w-6 items-center justify-center rounded-full bg-signal px-1.5 text-xs font-bold text-zinc-900">
          {count}
        </span>
      )}
    </Link>
  );
}
