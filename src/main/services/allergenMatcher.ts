import {
  type MatchStatus,
  type OpenFoodFactsProduct,
  type ProductAnalysisSummary,
  type ProductNutriments,
  type ToleranceItem,
  type ToleranceMatchResult,
} from '../types/models';

type SynonymRule = {
  key: string;
  label: string;
  terms: string[];
  broadTags?: string[];
  nutrimentKey?: keyof ProductNutriments;
  secondaryNutrimentKey?: keyof ProductNutriments;
  nutrimentLabel?: string;
  supportsLimit?: boolean;
};

export const SYNONYM_RULES: SynonymRule[] = [
  {
    key: 'sugar',
    label: 'Şeker',
    terms: [
      'seker',
      'sugar',
      'sugars',
      'added-sugar',
      'added sugar',
      'sucre',
      'zucker',
      'sucrose',
      'sakaroz',
      'glucose',
      'glikoz',
      'fructose',
      'fruktoz',
      'dextrose',
      'dekstroz',
      'maltose',
      'maltoz',
      'misir surubu',
      'corn syrup',
      'glucose-fructose',
      'invert sugar',
      'cane sugar',
      'kamis sekeri',
      'pancar sekeri',
      'esmer seker',
      'pudra sekeri',
      'honey',
      'syrup',
      'surup',
      'karamel',
      'caramel',
    ],
    nutrimentKey: 'sugars100g',
    secondaryNutrimentKey: 'addedSugars100g',
    nutrimentLabel: 'Şeker',
    supportsLimit: true,
  },
  {
    key: 'hazelnut',
    label: 'Fındık',
    terms: ['findik', 'hazelnut', 'hazelnuts', 'noisette', 'haselnuss', 'corylus'],
    broadTags: ['en:nuts', 'en:tree-nut', 'nuts'],
  },
  {
    key: 'milk',
    label: 'Süt',
    terms: [
      'sut',
      'milk',
      'lait',
      'milch',
      'dairy',
      'whey',
      'peynir alti suyu',
      'skimmed-milk-powder',
      'milk-powder',
      'sut tozu',
      'casein',
      'kazein',
      'butter',
      'tereyagi',
      'cream',
      'krema',
      'yogurt',
      'cheese',
      'peynir',
    ],
  },
  {
    key: 'lactose',
    label: 'Laktoz',
    terms: [
      'laktoz',
      'lactose',
      'milk',
      'sut',
      'whey',
      'dairy',
      'milk-powder',
      'skimmed-milk-powder',
      'sut tozu',
    ],
  },
  {
    key: 'gluten',
    label: 'Gluten',
    terms: [
      'gluten',
      'bugday',
      'wheat',
      'ble',
      'weizen',
      'arpa',
      'barley',
      'cavdar',
      'rye',
      'spelt',
      'kavuzlu bugday',
      'yulaf',
      'oat',
      'oats',
      'malt',
      'semolina',
      'irmik',
    ],
  },
  {
    key: 'soy',
    label: 'Soya',
    terms: [
      'soya',
      'soy',
      'soja',
      'soybean',
      'soybeans',
      'soy lecithin',
      'soya lesitini',
      'lecithin',
      'lesitin',
      'e322',
    ],
  },
  {
    key: 'peanut',
    label: 'Yer Fıstığı',
    terms: [
      'yer fistigi',
      'peanut',
      'peanuts',
      'arachide',
      'erdnuss',
      'yerfistigi',
    ],
  },
  {
    key: 'nuts',
    label: 'Kuruyemiş',
    terms: [
      'kuruyemis',
      'sert kabuklu',
      'tree-nut',
      'nuts',
      'badem',
      'almond',
      'almonds',
      'ceviz',
      'walnut',
      'walnuts',
      'antep fistigi',
      'pistachio',
      'kaju',
      'cashew',
      'pecan',
      'macadamia',
      'findik',
      'hazelnut',
    ],
  },
  {
    key: 'egg',
    label: 'Yumurta',
    terms: ['yumurta', 'egg', 'eggs', 'oeuf', 'albumin', 'albumen'],
  },
  {
    key: 'sesame',
    label: 'Susam',
    terms: ['susam', 'sesame', 'tahin', 'tahini'],
  },
  {
    key: 'salt',
    label: 'Tuz / Sodyum',
    terms: ['tuz', 'salt', 'sel', 'salz', 'sodyum', 'sodium'],
    nutrimentKey: 'salt100g',
    nutrimentLabel: 'Tuz',
    supportsLimit: true,
  },
  {
    key: 'fat',
    label: 'Yağ',
    terms: ['yag', 'fat', 'oil', 'vegetable-oil', 'saturated-fat'],
    nutrimentKey: 'fat100g',
    nutrimentLabel: 'Yağ',
    supportsLimit: true,
  },
  {
    key: 'saturated_fat',
    label: 'Doymuş Yağ',
    terms: ['doymus yag', 'saturated-fat', 'saturated fat', 'palm-oil', 'palm oil'],
    nutrimentKey: 'saturatedFat100g',
    nutrimentLabel: 'Doymuş Yağ',
    supportsLimit: true,
  },
  {
    key: 'palm_oil',
    label: 'Palm Yağı',
    terms: ['palm', 'palm-oil', 'palm oil', 'palmiye', 'huile de palme'],
  },
  {
    key: 'cocoa',
    label: 'Kakao / Çikolata',
    terms: ['kakao', 'cocoa', 'cacao', 'cikolata', 'chocolate'],
  },
  {
    key: 'sweetener',
    label: 'Tatlandırıcı',
    terms: [
      'tatlandirici',
      'sweetener',
      'aspartame',
      'aspartam',
      'sucralose',
      'sukraloz',
      'stevia',
      'acesulfame',
      'saccharin',
      'e950',
      'e951',
      'e952',
      'e954',
      'e955',
      'e960',
    ],
  },
  {
    key: 'fish',
    label: 'Balık',
    terms: ['balik', 'fish', 'poisson', 'ton baligi', 'tuna', 'somon', 'salmon'],
  },
  {
    key: 'shellfish',
    label: 'Kabuklu Deniz Ürünleri',
    terms: ['kabuklu', 'shellfish', 'crustaceans', 'karides', 'shrimp', 'yengec', 'crab'],
  },
  {
    key: 'celery',
    label: 'Kereviz',
    terms: ['kereviz', 'celery', 'celeri'],
  },
  {
    key: 'mustard',
    label: 'Hardal',
    terms: ['hardal', 'mustard', 'moutarde'],
  },
  {
    key: 'sulfite',
    label: 'Sülfit',
    terms: ['sulfit', 'sulfite', 'sulphite', 'so2', 'e220', 'e221', 'e222', 'e223', 'e224'],
  },
  {
    key: 'caffeine',
    label: 'Kafein',
    terms: ['kafein', 'caffeine', 'kahve', 'coffee'],
  },
];

export const PRESET_TOLERANCES: Array<{
  key: string;
  label: string;
  supportsLimit?: boolean;
}> = [
  {key: 'sugar', label: 'Şeker', supportsLimit: true},
  {key: 'hazelnut', label: 'Fındık'},
  {key: 'milk', label: 'Süt'},
  {key: 'lactose', label: 'Laktoz'},
  {key: 'gluten', label: 'Gluten'},
  {key: 'soy', label: 'Soya'},
  {key: 'peanut', label: 'Yer Fıstığı'},
  {key: 'nuts', label: 'Kuruyemiş'},
  {key: 'egg', label: 'Yumurta'},
  {key: 'sesame', label: 'Susam'},
  {key: 'palm_oil', label: 'Palm Yağı'},
  {key: 'salt', label: 'Tuz / Sodyum', supportsLimit: true},
  {key: 'sweetener', label: 'Tatlandırıcı'},
  {key: 'cocoa', label: 'Kakao / Çikolata'},
];

export function normalizeText(value: string): string {
  return value
    .toLocaleLowerCase('tr-TR')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/İ/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function cleanTagText(tag: string): string {
  return tag.replace(/^[a-z]{2}:/i, '').trim();
}

function findMatchingRule(queryOrKey: string): SynonymRule | undefined {
  const norm = normalizeText(queryOrKey);
  if (!norm) {
    return undefined;
  }

  return SYNONYM_RULES.find(rule => {
    if (normalizeText(rule.key) === norm || normalizeText(rule.label) === norm) {
      return true;
    }
    return rule.terms.some(term => normalizeText(term) === norm);
  });
}

function textContainsTerm(haystackNormalized: string, rawTerm: string): boolean {
  const term = normalizeText(rawTerm);
  if (!term || !haystackNormalized) {
    return false;
  }
  if (term.length <= 3) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`).test(haystackNormalized);
  }
  return haystackNormalized.includes(term);
}

function listContainsAnyTerm(items: string[], terms: string[]): string | null {
  for (const item of items) {
    const normItem = normalizeText(cleanTagText(item));
    for (const term of terms) {
      if (textContainsTerm(normItem, term)) {
        return cleanTagText(item);
      }
    }
  }
  return null;
}

export function buildToleranceKey(label: string): string {
  const rule = findMatchingRule(label);
  return rule ? rule.key : normalizeText(label).replace(/\s+/g, '_');
}

export function supportsNumericLimit(keyOrLabel: string): boolean {
  const rule = findMatchingRule(keyOrLabel);
  return Boolean(rule?.supportsLimit);
}

export function evaluateToleranceAgainstProduct(
  tolerance: ToleranceItem,
  product: OpenFoodFactsProduct,
): ToleranceMatchResult {
  const rule = findMatchingRule(tolerance.key) || findMatchingRule(tolerance.label);
  const terms = rule
    ? Array.from(new Set([...rule.terms, tolerance.label]))
    : [tolerance.label];

  const matchedIn: string[] = [];
  const normIngredients = normalizeText(product.ingredientsText);
  const normAllergensRaw = normalizeText(product.allergensRaw);
  const normTracesRaw = normalizeText(product.tracesRaw);
  const normName = normalizeText(product.productName);

  // 1. Besin değeri kontrolü (Şeker, Tuz, Yağ vb.)
  let numericValue: number | undefined;
  let secondaryNumericValue: number | undefined;
  if (rule?.nutrimentKey) {
    const val = product.nutriments[rule.nutrimentKey];
    if (typeof val === 'number' && !Number.isNaN(val)) {
      numericValue = val;
    }
  }
  if (rule?.secondaryNutrimentKey) {
    const secVal = product.nutriments[rule.secondaryNutrimentKey];
    if (typeof secVal === 'number' && !Number.isNaN(secVal)) {
      secondaryNumericValue = secVal;
    }
  }

  // 2. Doğrudan içindekiler, alerjenler, katkı maddeleri kontrolü
  let directHit = false;
  if (terms.some(t => textContainsTerm(normIngredients, t))) {
    matchedIn.push('İçindekiler metni');
    directHit = true;
  }

  const matchedIngTag = listContainsAnyTerm(product.ingredientsTags, terms);
  if (matchedIngTag) {
    matchedIn.push(`İçerik etiketi (${matchedIngTag})`);
    directHit = true;
  }

  const matchedAllergenTag = listContainsAnyTerm(product.allergensTags, terms);
  if (matchedAllergenTag || terms.some(t => textContainsTerm(normAllergensRaw, t))) {
    matchedIn.push(
      matchedAllergenTag ? `Alerjen etiketi (${matchedAllergenTag})` : 'Alerjenler',
    );
    directHit = true;
  }

  const matchedAdditiveTag = listContainsAnyTerm(product.additivesTags, terms);
  if (matchedAdditiveTag) {
    matchedIn.push(`Katkı maddesi (${matchedAdditiveTag})`);
    directHit = true;
  }

  // 3. Ürün adı (fallback ipucu)
  const nameHit = !directHit && terms.some(t => textContainsTerm(normName, t));
  if (nameHit) {
    matchedIn.push('Ürün adı');
  }

  // 4. İz miktar (traces) ve geniş kategori kontrolü
  let warningHit = false;
  const matchedTraceTag = listContainsAnyTerm(product.tracesTags, terms);
  if (matchedTraceTag || terms.some(t => textContainsTerm(normTracesRaw, t))) {
    matchedIn.push(
      matchedTraceTag ? `İz miktar (${matchedTraceTag})` : 'İz miktar (traces)',
    );
    warningHit = true;
  }

  if (!directHit && rule?.broadTags && rule.broadTags.length > 0) {
    const broadMatch = listContainsAnyTerm(
      [...product.allergensTags, ...product.ingredientsTags],
      rule.broadTags,
    );
    if (broadMatch) {
      matchedIn.push(`Genel alerjen grubu (${broadMatch})`);
      warningHit = true;
    }
  }

  // 5. Besin değeri üzerinden şeker/tuz/yağ tespiti
  if (numericValue !== undefined && numericValue > 0) {
    const extraText =
      secondaryNumericValue !== undefined && secondaryNumericValue > 0
        ? ` (ilave: ${secondaryNumericValue.toFixed(1)} g)`
        : '';
    matchedIn.push(`Besin değeri: ${numericValue.toFixed(1)} g/100g${extraText}`);
  }

  // Durum karar mekanizması
  const hasLimit =
    tolerance.level === 'limit' &&
    typeof tolerance.maxPer100g === 'number' &&
    !Number.isNaN(tolerance.maxPer100g);

  if (numericValue !== undefined && hasLimit) {
    const maxVal = tolerance.maxPer100g as number;
    if (numericValue > maxVal) {
      return {
        tolerance,
        status: 'danger',
        reason: `${rule?.nutrimentLabel || tolerance.label} limiti aşıldı (${numericValue.toFixed(1)} g/100g > ${maxVal} g).`,
        matchedIn,
        valuePer100g: numericValue,
      };
    }
    if (numericValue > 0 || directHit) {
      return {
        tolerance,
        status: 'warning',
        reason: `İçeriyor ancak limitin altında (${numericValue.toFixed(1)} g/100g ≤ ${maxVal} g).`,
        matchedIn,
        valuePer100g: numericValue,
      };
    }
  }

  if (directHit) {
    const valueHint =
      numericValue !== undefined && numericValue > 0
        ? ` (${numericValue.toFixed(1)} g/100g)`
        : '';
    return {
      tolerance,
      status: 'danger',
      reason: `İçerikte tespit edildi${valueHint}.`,
      matchedIn,
      valuePer100g: numericValue,
    };
  }

  if (numericValue !== undefined && numericValue > 0) {
    return {
      tolerance,
      status: 'danger',
      reason: `Besin tablosunda bulundu (${numericValue.toFixed(1)} g/100g).`,
      matchedIn,
      valuePer100g: numericValue,
    };
  }

  if (warningHit || nameHit) {
    return {
      tolerance,
      status: 'warning',
      reason: warningHit
        ? 'İz miktar veya benzer alerjen grubu tespit edildi. Etiketi kontrol edin.'
        : 'Ürün adında eşleşme görünüyor. İçindekileri doğrulayın.',
      matchedIn,
      valuePer100g: numericValue,
    };
  }

  return {
    tolerance,
    status: 'safe',
    reason: 'Kayıtlı içerik, alerjen ve besin verilerinde eşleşme bulunmadı.',
    matchedIn: [],
    valuePer100g: numericValue,
  };
}

export function analyzeProduct(
  product: OpenFoodFactsProduct,
  tolerances: ToleranceItem[],
  quickQuery?: string,
): ProductAnalysisSummary {
  const list = [...tolerances];

  const trimmedQuery = (quickQuery || '').trim();
  if (trimmedQuery) {
    const qKey = buildToleranceKey(trimmedQuery);
    const alreadyExists = list.some(
      t =>
        normalizeText(t.label) === normalizeText(trimmedQuery) ||
        (t.key && t.key === qKey),
    );
    if (!alreadyExists) {
      list.unshift({
        id: 'quick-query',
        label: trimmedQuery,
        key: qKey,
        level: 'avoid',
      });
    }
  }

  const results = list.map(t => evaluateToleranceAgainstProduct(t, product));

  let dangerCount = 0;
  let warningCount = 0;
  let safeCount = 0;

  results.forEach(res => {
    if (res.status === 'danger') {
      dangerCount += 1;
    } else if (res.status === 'warning') {
      warningCount += 1;
    } else {
      safeCount += 1;
    }
  });

  let overallStatus: MatchStatus = 'safe';
  if (dangerCount > 0) {
    overallStatus = 'danger';
  } else if (warningCount > 0) {
    overallStatus = 'warning';
  }

  return {
    overallStatus,
    dangerCount,
    warningCount,
    safeCount,
    results,
  };
}
