import {
  Bed, BookOpen, Brush, Code, Droplet, Dumbbell, Footprints, GlassWater, Heart, Leaf, Lightbulb, Moon, Music,
  Pencil, Scissors, Sparkles, Sun, Utensils, Wallet, type LucideIcon,
} from 'lucide-react';

/** Saved by name. Never rename or remove one that a habit may be using. */
export const HABIT_ICONS: Record<string, { Icon: LucideIcon; label: string }> = {
  droplet: { Icon: Droplet, label: 'Drop' },
  moon: { Icon: Moon, label: 'Moon' },
  sun: { Icon: Sun, label: 'Sun' },
  scissors: { Icon: Scissors, label: 'Scissors' },
  lightbulb: { Icon: Lightbulb, label: 'Light bulb' },
  wallet: { Icon: Wallet, label: 'Wallet' },
  dumbbell: { Icon: Dumbbell, label: 'Dumbbell' },
  footprints: { Icon: Footprints, label: 'Footprints' },
  book: { Icon: BookOpen, label: 'Book' },
  pencil: { Icon: Pencil, label: 'Pencil' },
  code: { Icon: Code, label: 'Code' },
  water: { Icon: GlassWater, label: 'Glass of water' },
  food: { Icon: Utensils, label: 'Food' },
  bed: { Icon: Bed, label: 'Bed' },
  heart: { Icon: Heart, label: 'Heart' },
  leaf: { Icon: Leaf, label: 'Leaf' },
  music: { Icon: Music, label: 'Music' },
  brush: { Icon: Brush, label: 'Brush' },
};

export function HabitIcon({ name, size = 20 }: { name: string; size?: number }) {
  const Icon = HABIT_ICONS[name]?.Icon ?? Sparkles;
  return <Icon size={size} aria-hidden />;
}
