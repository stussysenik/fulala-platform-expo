/**
 * EU allergen registry (Regulation No. 1169/2011, Annex II).
 *
 * Menu items carry `allergenNumbers: number[]` (1-14). This registry maps a
 * number to its trilingual label so a badge reads the same in cs/en/zh and the
 * legend sheet can list the full set. The order is the legal order — keep it.
 */
export interface Allergen {
  num: number;
  en: string;
  cs: string;
  zh: string;
}

export const ALLERGENS: Allergen[] = [
  { num: 1, en: "Cereals containing gluten", cs: "Obiloviny obsahující lepek", zh: "含麸质谷物" },
  { num: 2, en: "Crustaceans", cs: "Korýši", zh: "甲壳类" },
  { num: 3, en: "Eggs", cs: "Vejce", zh: "蛋" },
  { num: 4, en: "Fish", cs: "Ryby", zh: "鱼" },
  { num: 5, en: "Peanuts", cs: "Arašídy", zh: "花生" },
  { num: 6, en: "Soybeans", cs: "Sójové boby", zh: "大豆" },
  { num: 7, en: "Milk", cs: "Mléko", zh: "奶" },
  { num: 8, en: "Nuts", cs: "Ořechy", zh: "坚果" },
  { num: 9, en: "Celery", cs: "Celer", zh: "芹菜" },
  { num: 10, en: "Mustard", cs: "Hořčice", zh: "芥菜" },
  { num: 11, en: "Sesame", cs: "Sezam", zh: "芝麻" },
  { num: 12, en: "Sulphites", cs: "Siřičitany", zh: "亚硫酸盐" },
  { num: 13, en: "Lupin", cs: "Lupina", zh: "羽扇豆" },
  { num: 14, en: "Molluscs", cs: "Měkýši", zh: "软体动物" },
];

const BY_NUM = new Map(ALLERGENS.map((a) => [a.num, a]));

export function allergenLabel(num: number, lang: "en" | "cs" | "zh"): string {
  return BY_NUM.get(num)?.[lang] ?? String(num);
}

/** Resolve an item's allergen numbers to labels in the guest's language. */
export function allergenLabels(nums: number[] | undefined, lang: "en" | "cs" | "zh"): string[] {
  if (!nums) return [];
  return nums.map((n) => allergenLabel(n, lang)).filter(Boolean);
}
