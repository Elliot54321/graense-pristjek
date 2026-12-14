import type { FamilyResult, Shop } from "@/catalog/types";
import { DEFAULT_SORT, type SortId } from "@/catalog/sort";
import { COUPON_NOTE } from "./badges";
import { CARD_GRID } from "./card-grid";
import { FamilyMore, type ResultSource } from "./family-more";
import { PopularCard } from "./popular-card";

/**
 * The first page of search or category results as item cards, like the front page's popular
 * items (since 2026-12-13): "Vælg variant" opens a family's full card with every pack and shop.
 * Then "Vis flere resultater" for the rest (FamilyMore). page: where "Fejl?" returns to.
 */
export function FamilyList({
  families,
  shops,
  page,
  source,
  sort = DEFAULT_SORT,
  next,
}: {
  families: FamilyResult[];
  shops: Shop[];
  page: string;
  source: ResultSource;
  /** The order the families come in ("Vis flere" fetches the rest in the same one). */
  sort?: SortId;
  /** Where the second page starts; null when this page held everything. */
  next: number | null;
}) {
  const hasCoupon = families.some((f) => f.packs.some((p) => p.offers.some((o) => o.coupon)));
  return (
    <>
      <ul className={`mt-6 ${CARD_GRID}`}>
        {families.map((f) => (
          <PopularCard key={f.id} family={f} shops={shops} page={page} showSaving={sort === "forskel"} />
        ))}
      </ul>
      {/* Keyed by the search/category and order: moving from Øl to Vin, or to another order, starts a fresh list. */}
      <FamilyMore
        key={`${JSON.stringify(source)} ${sort}`}
        source={source}
        sort={sort}
        shops={shops}
        page={page}
        next={next}
      />
      {hasCoupon && <p className="mt-4 text-xs text-zinc-500">{COUPON_NOTE}</p>}
    </>
  );
}
