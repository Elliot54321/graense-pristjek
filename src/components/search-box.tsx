"use client";

import { ArrowRight, Search } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";

/**
 * The pill-shaped search field (front page, category pages, search results). A plain GET form
 * to /sog, so it works without JavaScript. An empty search (nothing or only spaces) goes to the
 * front page instead of an empty results page - or does nothing when already there; /sog itself
 * redirects an empty q to "/" for the no-JavaScript case.
 */
export function SearchBox({ query }: { query: string }) {
  const router = useRouter();
  const pathname = usePathname();
  return (
    <form
      action="/sog"
      role="search"
      onSubmit={(e) => {
        const input = e.currentTarget.elements.namedItem("q") as HTMLInputElement;
        if (input.value.trim()) return;
        e.preventDefault();
        input.value = "";
        if (pathname !== "/") router.push("/");
      }}
      className="flex items-center gap-2 rounded-full bg-white p-1.5 pl-4 text-zinc-900 shadow-sm"
    >
      <Search aria-hidden className="h-5 w-5 shrink-0 text-zinc-500" />
      <input
        name="q"
        defaultValue={query}
        placeholder="Søg fx cola, øl, haribo…"
        aria-label="Søg efter en vare"
        className="min-w-0 flex-1 bg-transparent py-2 text-base outline-none placeholder:text-zinc-500"
        autoComplete="off"
        enterKeyHint="search"
      />
      <button
        type="submit"
        aria-label="Søg"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white hover:bg-emerald-700"
      >
        <ArrowRight aria-hidden className="h-5 w-5" />
      </button>
    </form>
  );
}
