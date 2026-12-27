import {
  analyzeProduct,
  buildToleranceKey,
  normalizeText,
} from '../src/main/services/allergenMatcher';
import {type OpenFoodFactsProduct} from '../src/main/types/models';

const nutellaSample: OpenFoodFactsProduct = {
  barcode: '3017620422003',
  productName: 'Nutella',
  brands: 'Ferrero, Nutella',
  allergensRaw: 'milk, nuts, soybeans',
  allergensTags: ['en:milk', 'en:nuts', 'en:soybeans'],
  tracesRaw: '',
  tracesTags: [],
  ingredientsText:
    'sugar, palm oil, HAZELNUTS (13%), skimmed MILK powder (8.7%), low-fat cocoa (7.4%), emulsifiers: lecithins (SOYA), vanillin.',
  ingredientsTags: [
    'en:sugar',
    'en:added-sugar',
    'en:palm-oil',
    'en:hazelnut',
    'en:skimmed-milk-powder',
    'en:cocoa',
    'en:e322',
    'en:vanillin',
  ],
  additivesTags: ['en:e322'],
  nutriments: {
    sugars100g: 56.3,
    addedSugars100g: 52.13,
    fat100g: 30.9,
    saturatedFat100g: 10.6,
    salt100g: 0.107,
    energyKcal100g: 539,
  },
};

describe('allergenMatcher', () => {
  test('normalizes Turkish characters properly', () => {
    expect(normalizeText('Şeker')).toBe('seker');
    expect(normalizeText('Fındık')).toBe('findik');
    expect(normalizeText('İzmir Sütü')).toBe('izmir sutu');
  });

  test('detects sugar in Nutella via ingredients, tags, and nutriments', () => {
    const result = analyzeProduct(nutellaSample, [
      {id: '1', label: 'Şeker', key: buildToleranceKey('Şeker'), level: 'avoid'},
    ]);
    expect(result.overallStatus).toBe('danger');
    expect(result.results[0].status).toBe('danger');
    expect(result.results[0].valuePer100g).toBe(56.3);
    expect(result.results[0].matchedIn).toContain('İçindekiler metni');
  });

  test('detects hazelnut, milk, soy, palm oil and marks gluten as safe', () => {
    const result = analyzeProduct(nutellaSample, [
      {id: '1', label: 'Fındık', key: 'hazelnut', level: 'avoid'},
      {id: '2', label: 'Süt', key: 'milk', level: 'avoid'},
      {id: '3', label: 'Soya', key: 'soy', level: 'avoid'},
      {id: '4', label: 'Palm Yağı', key: 'palm_oil', level: 'avoid'},
      {id: '5', label: 'Gluten', key: 'gluten', level: 'avoid'},
    ]);
    expect(result.dangerCount).toBe(4);
    expect(result.safeCount).toBe(1);
    const gluten = result.results.find(r => r.tolerance.key === 'gluten');
    expect(gluten?.status).toBe('safe');
  });

  test('respects numeric gram limits for sugar', () => {
    const lowLimit = analyzeProduct(nutellaSample, [
      {id: '1', label: 'Şeker', key: 'sugar', level: 'limit', maxPer100g: 10},
    ]);
    expect(lowLimit.results[0].status).toBe('danger');

    const highLimit = analyzeProduct(nutellaSample, [
      {id: '1', label: 'Şeker', key: 'sugar', level: 'limit', maxPer100g: 60},
    ]);
    expect(highLimit.results[0].status).toBe('warning');
  });

  test('supports quick Turkish search query even when sugar is only in nutriments', () => {
    const nutrimentsOnly: OpenFoodFactsProduct = {
      ...nutellaSample,
      ingredientsText: '',
      ingredientsTags: [],
      allergensRaw: '',
      allergensTags: [],
    };
    const result = analyzeProduct(nutrimentsOnly, [], 'şeker');
    expect(result.overallStatus).toBe('danger');
    expect(result.results[0].valuePer100g).toBe(56.3);
  });

  test('detects trace allergens as warning', () => {
    const withTraces: OpenFoodFactsProduct = {
      ...nutellaSample,
      ingredientsText: 'oats',
      ingredientsTags: ['en:oats'],
      allergensRaw: '',
      allergensTags: [],
      tracesRaw: 'sesame',
      tracesTags: ['en:sesame'],
    };
    const result = analyzeProduct(withTraces, [
      {id: '1', label: 'Susam', key: 'sesame', level: 'avoid'},
    ]);
    expect(result.overallStatus).toBe('warning');
  });
});
