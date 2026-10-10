import {
  Apple,
  Baby,
  Beef,
  CakeSlice,
  Carrot,
  Croissant,
  CupSoda,
  Egg,
  Fish,
  Milk,
  Package,
  ShoppingBasket,
  Snowflake,
  Soup,
  Wheat,
  type LucideIcon,
} from "lucide-react";

// Белый список иконок категорий (значение хранится в categories.icon)
export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  croissant: Croissant,
  carrot: Carrot,
  apple: Apple,
  milk: Milk,
  beef: Beef,
  fish: Fish,
  soup: Soup,
  wheat: Wheat,
  package: Package,
  egg: Egg,
  "cake-slice": CakeSlice,
  snowflake: Snowflake,
  baby: Baby,
  "cup-soda": CupSoda,
  "shopping-basket": ShoppingBasket,
};

export const CATEGORY_ICON_NAMES = Object.keys(CATEGORY_ICONS);

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = CATEGORY_ICONS[name] ?? Package;
  return <Icon className={className} aria-hidden />;
}
