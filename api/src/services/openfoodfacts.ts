const OFF_API = 'https://world.openfoodfacts.org/api/v2/product';

export type ProductInfo = {
  barcode: string;
  name: string;
  serving: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  allergens: string[];
  emoji: string;
};

function num(value: unknown, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function pickEmoji(categories?: string) {
  const c = (categories || '').toLowerCase();
  if (c.includes('yogurt') || c.includes('dairy')) return '🥛';
  if (c.includes('chocolate')) return '🍫';
  if (c.includes('beverage') || c.includes('juice')) return '🥤';
  if (c.includes('snack')) return '🍪';
  return '🥫';
}

export async function fetchProductByBarcode(barcode: string): Promise<ProductInfo | null> {
  const res = await fetch(`${OFF_API}/${barcode}.json`);
  if (!res.ok) return null;

  const data = (await res.json()) as {
    status: number;
    product?: Record<string, unknown>;
  };
  if (data.status !== 1 || !data.product) return null;

  const p = data.product;
  const nutriments = (p.nutriments as Record<string, unknown>) || {};

  return {
    barcode,
    name: String(p.product_name || p.generic_name || 'Unknown product'),
    serving: String(p.serving_size || 'per 100g'),
    calories: Math.round(num(nutriments['energy-kcal_100g'] ?? nutriments.energy_kcal_100g)),
    protein: num(nutriments.proteins_100g),
    carbs: num(nutriments.carbohydrates_100g),
    fat: num(nutriments.fat_100g),
    allergens: ((p.allergens_tags as string[]) || []).map((a) => a.replace('en:', '')),
    emoji: pickEmoji(String(p.categories || '')),
  };
}
