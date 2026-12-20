import {
  Droplets,
  GraduationCap,
  HeartHandshake,
  Landmark,
  Leaf,
  ShieldCheck,
  Sprout,
  Store,
  Tractor,
  TriangleAlert,
  Wallet,
  Wheat,
} from 'lucide-react';
import type { CategoryIconName } from '../../config/categories';

const ICON_COMPONENTS: Record<CategoryIconName, typeof Sprout> = {
  Wallet,
  ShieldCheck,
  Sprout,
  Droplets,
  Wheat,
  Tractor,
  Landmark,
  TriangleAlert,
  Leaf,
  Store,
  GraduationCap,
  HeartHandshake,
};

export interface CategoryIconProps {
  name: CategoryIconName;
  className?: string;
}

export function CategoryIcon({ name, className = 'h-5 w-5' }: CategoryIconProps) {
  const Icon = ICON_COMPONENTS[name] ?? Sprout;
  return <Icon className={className} aria-hidden="true" />;
}
