import { getShops, popularFamilies } from "@/catalog/data";
import type { FamilyResult, Shop } from "@/catalog/types";
import { CategoryRow } from "@/components/category-row";
import { PopularGrid } from "@/components/popular-grid";
import { SearchBox } from "@/components/search-box";
import { shopColor } from "@/components/shop-chip";
import { AREAS } from "@/catalog/trips";
import { ArrowRight } from "lucide-react";

/**
 * The front page. It doesn't read the address (search results live on /sog), so Next.js
 * prerenders it - popular items included - stores it on Vercel and rebuilds it in the
 * background when the cached data is an hour old (cacheLife "hours" in catalog/data.ts).
 * Every visitor gets the ready-made page, and search engines see the items.
 */
export default async function Home() {
  // If the database is slow or down while the page is built, build it without the items
  // rather than failing the whole deploy; the browser then loads them (PopularMore).
  const [families, shops] = await Promise.all([popularFamilies(0), getShops()]).catch((e: unknown) => {
    console.error("Front page: popular items not prerendered:", e);
    return [[], []] as [FamilyResult[], Shop[]];
  });
  return (
    <main>
      {/* Road-sign blue (design "Vejskilt"); on wide screens the shops and where they are sit beside the search. */}
      <section className="flex flex-wrap items-center gap-8 rounded-3xl bg-brand px-5 py-8 text-white sm:px-10 sm:py-12">
        <div className="min-w-0 flex-[999_1_30rem]">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-signal">
            <ArrowRight aria-hidden className="h-3.5 w-3.5" strokeWidth={2.5} />
            Padborg · Handewitt · Puttgarden · Rostock
          </p>
          <h1 className="mt-3 text-balance font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
            Find det billigste ved grænsen
          </h1>
          <p className="mt-3 max-w-xl text-balance text-[15px] text-blue-100 sm:mt-4 sm:text-lg">
            Sammenlign priser hos Fleggaard, Calle, Poetzsch, Scandinavian Park og BorderShop – og se hvor hele din
            indkøbsliste bliver billigst.
          </p>
          <div className="mt-6 max-w-2xl sm:mt-8">
            <SearchBox query="" />
          </div>
        </div>
        <ShopsBox shops={shops} />
      </section>
      <CategoryRow large />
      <PopularGrid families={families} shops={shops} />
    </main>
  );
}

/**
 * Where the shops are, grouped by crossing, each on its colour (the same colour as its price
 * labels). Wide screens only: on phones the line above the headline says it in one row.
 */
function ShopsBox({ shops }: { shops: Shop[] }) {
  const byId = new Map(shops.map((s) => [s.id, s]));
  return (
    <div className="hidden flex-[1_1_17rem] rounded-2xl border border-white/20 bg-white/10 p-5 lg:block">
      <p className="font-display text-lg font-bold">Butikkerne vi sammenligner</p>
      <ul className="mt-3 flex flex-col gap-3 text-sm">
        {AREAS.map((a) => (
          <li key={a.id}>
            <p className="mb-1.5 text-blue-100">{a.name}</p>
            <div className="flex flex-wrap gap-1.5">
              {a.shops.map((id) => (
                <span key={id} style={{ backgroundColor: shopColor(id) }} className="rounded-md px-2 py-0.5 text-[13px] font-semibold">
                  {a.storeNames?.[id] ?? byId.get(id)?.name ?? id}
                </span>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
