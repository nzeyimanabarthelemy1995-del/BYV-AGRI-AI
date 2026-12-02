import { PawPrint, Egg, Fish, Bug } from "lucide-react";

// Livestock category metadata. These are filter contexts over the existing
// Livestock entity (filtered by species) — NOT separate entities.
export const LIVESTOCK_CATEGORIES = [
  { value: "cattle", label: "Cattle", noun: "cattle", icon: PawPrint, description: "Dairy and beef cattle — individual animals and herds." },
  { value: "goats", label: "Goats", noun: "goats", icon: PawPrint, description: "Meat and dairy goats." },
  { value: "sheep", label: "Sheep", noun: "sheep", icon: PawPrint, description: "Sheep flocks for meat and wool." },
  { value: "pigs", label: "Pigs", noun: "pigs", icon: PawPrint, description: "Pigs and swine." },
  { value: "poultry", label: "Poultry", noun: "poultry", icon: Egg, description: "Chickens, ducks and other poultry flocks." },
  { value: "rabbits", label: "Rabbits", noun: "rabbits", icon: PawPrint, description: "Rabbit colonies and hutches." },
  { value: "fish", label: "Fish", noun: "fish", icon: Fish, description: "Fish and aquaculture ponds." },
  { value: "bees", label: "Bees", noun: "bees", icon: Bug, description: "Bee colonies and apiculture." },
];

export const findCategory = (value) => LIVESTOCK_CATEGORIES.find((c) => c.value === value);