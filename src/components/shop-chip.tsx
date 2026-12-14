import type { Shop } from "@/catalog/types";

/**
 * One colour per shop, so people learn the shops at a glance (design "Vejskilt", 2026-12-13).
 * Our own colours, never the shops' logos. All dark enough for white text (4.5:1 or more);
 * the two BorderShop stores share a hue in two shades.
 */
const SHOP_COLORS: Record<string, string> = {
  fleggaard: "#b45309",
  calle: "#1d4ed8",
  poetzsch: "#0f766e",
  scandipark: "#9f1239",
  bordershop: "#5b21b6",
  "bordershop-rostock": "#7e22ce",
};

/** A shop's colour; a neutral grey for a shop added later and not given one yet. */
export const shopColor = (shopId: string) => SHOP_COLORS[shopId] ?? "#52525b";

/** The shop's name on its colour: "Scandinavian Park" as a small label. */
export function ShopChip({ shopId, shops, className = "" }: { shopId: string; shops: Map<string, Shop>; className?: string }) {
  return (
    <span
      style={{ backgroundColor: shopColor(shopId) }}
      className={`inline-block max-w-full truncate rounded-md px-1.5 align-middle text-xs font-semibold leading-5 text-white ${className}`}
    >
      {shops.get(shopId)?.name ?? shopId}
    </span>
  );
}
