export type TabKey = 'personal' | 'scan' | 'products';

export type ToleranceLevel = 'avoid' | 'limit';

export type ToleranceItem = {
  id: string;
  label: string;
  key: string;
  level: ToleranceLevel;
  maxPer100g?: number;
  note?: string;
};

export type ProductItem = {
  id: string;
  name: string;
  brand: string;
  barcode: string;
  allergens: string[];
  category: 'Güvenli' | 'Dikkat' | 'Alerjenli';
};

export type FirestoreRecord = {
  id: string;
  title: string;
  note: string;
  uid: string;
};

export type ProductNutriments = {
  sugars100g?: number;
  addedSugars100g?: number;
  salt100g?: number;
  sodium100g?: number;
  fat100g?: number;
  saturatedFat100g?: number;
  carbohydrates100g?: number;
  proteins100g?: number;
  energyKcal100g?: number;
};

export type OpenFoodFactsProduct = {
  barcode: string;
  productName: string;
  brands: string;
  allergensRaw: string;
  allergensTags: string[];
  tracesRaw: string;
  tracesTags: string[];
  ingredientsText: string;
  ingredientsTags: string[];
  additivesTags: string[];
  nutriments: ProductNutriments;
  nutriscoreGrade?: string;
  imageUrl?: string;
};

export type MatchStatus = 'danger' | 'warning' | 'safe';

export type ToleranceMatchResult = {
  tolerance: ToleranceItem;
  status: MatchStatus;
  reason: string;
  matchedIn: string[];
  valuePer100g?: number;
};

export type ProductAnalysisSummary = {
  overallStatus: MatchStatus;
  dangerCount: number;
  warningCount: number;
  safeCount: number;
  results: ToleranceMatchResult[];
};

export const INITIAL_PRODUCTS: ProductItem[] = [
  {
    id: '1',
    name: 'Nutella Kakaolu Fındık Kreması',
    brand: 'Ferrero',
    barcode: '3017620422003',
    allergens: ['Şeker', 'Fındık', 'Süt', 'Soya'],
    category: 'Alerjenli',
  },
  {
    id: '2',
    name: 'Sade Yulaf Ezmesi',
    brand: 'Yayla',
    barcode: '8690001112233',
    allergens: ['Gluten (İz)'],
    category: 'Dikkat',
  },
  {
    id: '3',
    name: 'Doğal Kaynak Suyu',
    brand: 'Pınar',
    barcode: '8690504001122',
    allergens: [],
    category: 'Güvenli',
  },
  {
    id: '4',
    name: 'Tam Buğday Kraker',
    brand: 'Ülker',
    barcode: '8690106009988',
    allergens: ['Gluten', 'Susam'],
    category: 'Alerjenli',
  },
];

export const DEFAULT_TOLERANCES: ToleranceItem[] = [
  {
    id: 'tol-sugar',
    label: 'Şeker',
    key: 'sugar',
    level: 'avoid',
    note: 'İlave şeker ve yüksek şeker oranı',
  },
  {
    id: 'tol-hazelnut',
    label: 'Fındık',
    key: 'hazelnut',
    level: 'avoid',
    note: 'Fındık ve izleri',
  },
];
