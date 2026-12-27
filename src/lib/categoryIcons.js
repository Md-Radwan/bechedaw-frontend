import {
  Baby,
  Bike,
  BookOpen,
  Car,
  Guitar,
  Home,
  Palette,
  Shirt,
  Smartphone,
  Sofa,
  Sparkles,
  Wrench,
} from "lucide-react";

const RULES = [
  { re: /electron|phone|mobile|laptop|computer|gadget|tech|camera/i, icon: Smartphone },
  { re: /furnitur|sofa|home\s*&\s*decor|interior/i, icon: Sofa },
  { re: /fashion|cloth|apparel|wear|beauty|health/i, icon: Shirt },
  { re: /book|stationery|education|magazine/i, icon: BookOpen },
  { re: /home|living|kitchen|appliance|garden/i, icon: Home },
  { re: /sport|outdoor|fitness|cycle|bike/i, icon: Bike },
  { re: /kid|toy|baby|children/i, icon: Baby },
  { re: /music|instrument|guitar/i, icon: Guitar },
  { re: /vehicle|car|motor|parts/i, icon: Car },
  { re: /art|collectible|craft|antique/i, icon: Palette },
  { re: /tool|agricultur|farm|hardware/i, icon: Wrench },
];

export function categoryIcon(name = "") {
  const match = RULES.find((rule) => rule.re.test(name));
  return match?.icon || Sparkles;
}

export const CATEGORY_ICON_CHOICES = [
  { key: "sparkles", label: "General", icon: Sparkles },
  { key: "phone", label: "Electronics", icon: Smartphone },
  { key: "sofa", label: "Furniture", icon: Sofa },
  { key: "shirt", label: "Fashion", icon: Shirt },
  { key: "book", label: "Books", icon: BookOpen },
  { key: "home", label: "Home & Living", icon: Home },
  { key: "bike", label: "Sports & Outdoors", icon: Bike },
  { key: "baby", label: "Kids & Toys", icon: Baby },
  { key: "guitar", label: "Musical Instruments", icon: Guitar },
  { key: "car", label: "Vehicles & Parts", icon: Car },
  { key: "palette", label: "Art & Collectibles", icon: Palette },
  { key: "wrench", label: "Tools & Agriculture", icon: Wrench },
];
