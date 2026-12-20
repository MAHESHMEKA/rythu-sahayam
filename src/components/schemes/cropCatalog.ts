import type { CategoryMeta } from '../../config/categories';

export const CATEGORY_ACCENT_STYLES: Record<
  CategoryMeta['accentStyle'],
  { box: string; pill: string }
> = {
  green: {
    box: 'bg-[#EEFBF3] text-[#0E4D24]',
    pill: 'bg-[#DCFCE7] text-[#14532D]',
  },
  teal: {
    box: 'bg-[#E0F2FE] text-[#075985]',
    pill: 'bg-[#E0F2FE] text-[#075985]',
  },
  amber: {
    box: 'bg-[#FEF3C7] text-[#9A4D06]',
    pill: 'bg-[#FEF3C7] text-[#854D0E]',
  },
  emergency: {
    box: 'bg-[#FCEFB4] text-[#9A4D06]',
    pill: 'bg-[#FCEFB4] text-[#9A4D06]',
  },
};

export interface CropCatalogItem {
  value: string;
  labelKey:
    | 'crops.paddy'
    | 'crops.cotton'
    | 'crops.maize'
    | 'crops.groundnut'
    | 'crops.pulses'
    | 'crops.chilli'
    | 'crops.horticulture'
    | 'crops.vegetables'
    | 'crops.sugarcane'
    | 'crops.millets'
    | 'crops.turmeric'
    | 'crops.mango'
    | 'crops.banana'
    | 'crops.oilseeds';
}

export const CROP_CATALOG: CropCatalogItem[] = [
  { value: 'Paddy', labelKey: 'crops.paddy' },
  { value: 'Cotton', labelKey: 'crops.cotton' },
  { value: 'Maize', labelKey: 'crops.maize' },
  { value: 'Groundnut', labelKey: 'crops.groundnut' },
  { value: 'Pulses', labelKey: 'crops.pulses' },
  { value: 'Chilli', labelKey: 'crops.chilli' },
  { value: 'Horticulture', labelKey: 'crops.horticulture' },
  { value: 'Vegetables', labelKey: 'crops.vegetables' },
  { value: 'Sugarcane', labelKey: 'crops.sugarcane' },
  { value: 'Millets', labelKey: 'crops.millets' },
  { value: 'Turmeric', labelKey: 'crops.turmeric' },
  { value: 'Mango', labelKey: 'crops.mango' },
  { value: 'Banana', labelKey: 'crops.banana' },
  { value: 'Oilseeds', labelKey: 'crops.oilseeds' },
];
