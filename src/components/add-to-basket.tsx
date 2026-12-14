"use client";

import type { BasketItem } from "@/catalog/types";
import { addToBasket, useBasket } from "./basket";
import { ItemStepper } from "./item-stepper";

/**
 * "Sæt på listen" (the shopping list is called "basket" in code). Once the item is on
 * the list, the button turns into − / + so the quantity can be set right there.
 * variant "secondary": outlined, for the many per-pack buttons so the family's main button stands out.
 */
export function AddToBasket({
  item,
  label = "Sæt på listen",
  variant = "primary",
  className = "",
  full = false,
}: {
  item: BasketItem;
  label?: string;
  variant?: "primary" | "secondary";
  className?: string;
  /** Fill the container's width (button and stepper), for narrow cards. */
  full?: boolean;
}) {
  const onList = useBasket().find((i) => i.key === item.key);
  if (onList) {
    return (
      <div className={className}>
        <ItemStepper item={onList} full={full} />
        <p className="mt-0.5 text-xs font-medium text-brand">På listen ✓</p>
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={() => addToBasket(item)}
      className={`min-h-11 cursor-pointer rounded-lg px-3 ${full ? "w-full" : ""} py-2 text-sm font-medium transition-colors ${
        variant === "primary"
          ? "border border-brand bg-brand text-white hover:border-brand-dark hover:bg-brand-dark"
          : "border border-zinc-300 bg-white text-zinc-900 hover:border-brand hover:bg-brand-soft hover:text-brand-dark"
      } ${className}`}
    >
      {label}
    </button>
  );
}
