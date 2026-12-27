import {type OpenFoodFactsProduct} from '../types/models';
import {cleanTagText} from './allergenMatcher';

const OFF_FIELDS = [
  'product_name',
  'product_name_tr',
  'brands',
  'allergens',
  'allergens_tags',
  'traces',
  'traces_tags',
  'ingredients_text',
  'ingredients_text_tr',
  'ingredients_text_en',
  'ingredients_text_fr',
  'ingredients_tags',
  'additives_tags',
  'nutriments',
  'nutriscore_grade',
  'image_front_small_url',
].join(',');

function toOptionalNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && !Number.isNaN(value)) {
    return value;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value.replace(',', '.'));
    return Number.isNaN(parsed) ? undefined : parsed;
  }
  return undefined;
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item): item is string => typeof item === 'string');
}

export async function fetchProductByBarcode(
  rawBarcode: string,
): Promise<{product: OpenFoodFactsProduct | null; error: string | null}> {
  const barcode = rawBarcode.trim();
  if (!barcode) {
    return {product: null, error: 'Lütfen geçerli bir barkod girin.'};
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 12000);

  try {
    const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(
      barcode,
    )}.json?fields=${OFF_FIELDS}`;

    const response = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'PureScan/1.0 (React Native allergy scanner)',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    if (data.status !== 1 || !data.product) {
      return {product: null, error: 'Bu barkod için ürün kaydı bulunamadı.'};
    }

    const p = data.product;
    const nut = (p.nutriments && typeof p.nutriments === 'object' ? p.nutriments : {}) as Record<
      string,
      unknown
    >;

    const product: OpenFoodFactsProduct = {
      barcode,
      productName:
        String(p.product_name_tr || p.product_name || '').trim() || 'Bilinmeyen Ürün',
      brands: String(p.brands || '').trim() || 'Marka Belirtilmemiş',
      allergensRaw: String(p.allergens || '').trim(),
      allergensTags: toStringArray(p.allergens_tags),
      tracesRaw: String(p.traces || '').trim(),
      tracesTags: toStringArray(p.traces_tags),
      ingredientsText: String(
        p.ingredients_text_tr ||
          p.ingredients_text ||
          p.ingredients_text_en ||
          p.ingredients_text_fr ||
          '',
      ).trim(),
      ingredientsTags: toStringArray(p.ingredients_tags),
      additivesTags: toStringArray(p.additives_tags),
      nutriments: {
        sugars100g: toOptionalNumber(nut.sugars_100g ?? nut.sugars),
        addedSugars100g: toOptionalNumber(
          nut['added-sugars_100g'] ?? nut['added-sugars'],
        ),
        salt100g: toOptionalNumber(nut.salt_100g ?? nut.salt),
        sodium100g: toOptionalNumber(nut.sodium_100g ?? nut.sodium),
        fat100g: toOptionalNumber(nut.fat_100g ?? nut.fat),
        saturatedFat100g: toOptionalNumber(
          nut['saturated-fat_100g'] ?? nut['saturated-fat'],
        ),
        carbohydrates100g: toOptionalNumber(
          nut.carbohydrates_100g ?? nut.carbohydrates,
        ),
        proteins100g: toOptionalNumber(nut.proteins_100g ?? nut.proteins),
        energyKcal100g: toOptionalNumber(
          nut['energy-kcal_100g'] ?? nut['energy-kcal'],
        ),
      },
      nutriscoreGrade: p.nutriscore_grade ? String(p.nutriscore_grade) : undefined,
      imageUrl: p.image_front_small_url ? String(p.image_front_small_url) : undefined,
    };

    return {product, error: null};
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') {
      return {
        product: null,
        error: 'Sunucu yanıt vermedi (zaman aşımı). Tekrar deneyin.',
      };
    }
    return {
      product: null,
      error: 'API isteği sırasında hata oluştu. İnternet bağlantısını kontrol edin.',
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

export function formatAllergenSummary(product: OpenFoodFactsProduct): string {
  if (product.allergensTags.length > 0) {
    return product.allergensTags.map(cleanTagText).join(', ');
  }
  if (product.allergensRaw) {
    return product.allergensRaw;
  }
  return 'Kayıtlı alerjen etiketi yok';
}

export function formatTracesSummary(product: OpenFoodFactsProduct): string {
  if (product.tracesTags.length > 0) {
    return product.tracesTags.map(cleanTagText).join(', ');
  }
  return product.tracesRaw;
}
