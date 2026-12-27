import {
  ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Award, BadgePercent, Bitcoin, Book, Briefcase, Building, Bus, Car, Coffee, Coins, CreditCard, Dog, Dumbbell, FileText,
  Film, Fuel, Gamepad2, Gem, Gift, GraduationCap, HeartPulse, Home, Key, Landmark, Laptop, Music, Percent, Phone, PieChart,
  PiggyBank, Plane, Plug, Repeat, Shield, Shirt, ShoppingBag, ShoppingBasket, Sparkles, Store, Tag, TrendingUp, Umbrella,
  Undo2, Users, Utensils, Wallet, Wifi, Wrench, type LucideIcon,
} from "lucide-react";

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  tag: Tag, utensils: Utensils, coffee: Coffee, "shopping-basket": ShoppingBasket, "shopping-bag": ShoppingBag, shirt: Shirt,
  car: Car, bus: Bus, fuel: Fuel, plane: Plane, home: Home, key: Key, building: Building, plug: Plug, wifi: Wifi,
  phone: Phone, wrench: Wrench, "heart-pulse": HeartPulse, dumbbell: Dumbbell, film: Film, music: Music, gamepad: Gamepad2,
  "graduation-cap": GraduationCap, book: Book, sparkles: Sparkles, users: Users, dog: Dog, shield: Shield, umbrella: Umbrella,
  briefcase: Briefcase, laptop: Laptop, store: Store, percent: Percent, coins: Coins, award: Award,
  "badge-percent": BadgePercent, gift: Gift, "undo-2": Undo2, "trending-up": TrendingUp, "pie-chart": PieChart,
  landmark: Landmark, repeat: Repeat, gem: Gem, "file-text": FileText, bitcoin: Bitcoin, "piggy-bank": PiggyBank,
  wallet: Wallet, "credit-card": CreditCard,
};

/** Stands in for a category on movements that have none, such as transfers. */
export function MovementIcon({ direction, className = "size-9 rounded-xl" }: { direction?: string | null; className?: string }) {
  const Icon = direction === "in" ? ArrowDownLeft : direction === "out" ? ArrowUpRight : ArrowLeftRight;
  const tone = direction === "in" ? "bg-income/12 text-income" : direction === "out" ? "bg-expense/12 text-expense" : "bg-muted text-muted-foreground";
  return (
    <span className={`grid shrink-0 place-items-center ${tone} ${className}`}>
      <Icon className="size-1/2" aria-hidden />
    </span>
  );
}

export function CategoryIcon({ icon, color, className = "size-9 rounded-xl" }: { icon: string; color: string; className?: string }) {
  const Icon = CATEGORY_ICONS[icon] ?? Tag;
  return (
    <span className={`grid shrink-0 place-items-center ${className}`} style={{ backgroundColor: `${color}22`, color }}>
      <Icon className="size-1/2" aria-hidden />
    </span>
  );
}
