import React, {type ElementRef, useCallback, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableWithoutFeedback,
  View,
} from 'react-native';

type RiskLevel = 'High' | 'Medium';

interface AllergenEntry {
  id: string;
  name: string;
  keywords: string;
  riskLevel: RiskLevel;
}

interface FormErrors {
  name?: string;
  keywords?: string;
}

interface ProductResult {
  barcode: string;
  productName: string;
  brands: string;
  ingredientsText: string;
  allergens: string[];
}

type TextInputInstance = ElementRef<typeof TextInput>;

export default function App() {
  const nameInputRef = useRef<TextInputInstance>(null);
  const barcodeInputRef = useRef<TextInputInstance>(null);

  const [name, setName] = useState('');
  const [keywords, setKeywords] = useState('');
  const [riskLevel, setRiskLevel] = useState<RiskLevel>('High');
  const [errors, setErrors] = useState<FormErrors>({});
  const [savedItems, setSavedItems] = useState<AllergenEntry[]>([]);

  const [barcode, setBarcode] = useState('8690504010105');
  const [product, setProduct] = useState<ProductResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const focusNameInput = () => {
    (nameInputRef.current as {focus?: () => void} | null)?.focus?.();
  };

  const focusBarcodeInput = () => {
    (barcodeInputRef.current as {focus?: () => void} | null)?.focus?.();
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};
    const trimmedName = name.trim();
    const trimmedKeywords = keywords.trim();

    if (!trimmedName) {
      newErrors.name = 'Alerjen veya yasakli madde adi bos birakilamaz.';
    } else if (trimmedName.length < 2) {
      newErrors.name = 'Ad alani en az 2 karakter olmalidir.';
    }

    if (!trimmedKeywords) {
      newErrors.keywords = 'En az bir anahtar kelime veya icerik etiketi girin.';
    } else if (trimmedKeywords.length < 3) {
      newErrors.keywords = 'Anahtar kelimeler en az 3 karakter olmalidir.';
    }

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) {
      focusNameInput();
      return false;
    }
    return true;
  };

  const handleSave = () => {
    Keyboard.dismiss();
    if (!validateForm()) {
      return;
    }

    const entry: AllergenEntry = {
      id: Date.now().toString(),
      name: name.trim(),
      keywords: keywords.trim(),
      riskLevel,
    };

    setSavedItems(prev => [entry, ...prev]);
    setName('');
    setKeywords('');
    setRiskLevel('High');
    setErrors({});
    Alert.alert('Kaydedildi', `"${entry.name}" alerjen profiline eklendi.`);
  };

  const fetchProduct = useCallback(
    async (targetCode: string, isPullRefresh = false) => {
      const cleanCode = targetCode.trim();
      if (!/^\d{8,14}$/.test(cleanCode)) {
        setProduct(null);
        setApiError('Gecerli bir barkod girin (8-14 haneli sayi).');
        if (!isPullRefresh) {
          focusBarcodeInput();
        }
        setRefreshing(false);
        return;
      }

      if (isPullRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setApiError(null);

      try {
        const res = await fetch(
          `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(
            cleanCode,
          )}.json`,
          {
            headers: {
              Accept: 'application/json',
              'User-Agent': 'PureScanApp/1.0',
            },
          },
        );

        if (!res.ok) {
          throw new Error(`API hatasi (${res.status}). Baglantiyi kontrol edin.`);
        }

        const data = await res.json();
        if (data.status !== 1 || !data.product) {
          throw new Error('Bu barkoda ait urun veritabaninda bulunamadi.');
        }

        const p = data.product;
        const parsedAllergens: string[] = Array.isArray(p.allergens_tags)
          ? p.allergens_tags
              .map((t: string) =>
                t.replace(/^[a-z]{2}:/i, '').replace(/-/g, ' ').toLowerCase(),
              )
              .filter(Boolean)
          : [];

        setProduct({
          barcode: cleanCode,
          productName:
            p.product_name_tr?.trim() || p.product_name?.trim() || 'Isimsiz Urun',
          brands: p.brands?.trim() || 'Marka bilgisi yok',
          ingredientsText:
            p.ingredients_text_tr?.trim() ||
            p.ingredients_text?.trim() ||
            'Icerik bilgisi bulunamadi.',
          allergens: parsedAllergens,
        });
      } catch (err) {
        setProduct(null);
        setApiError(
          err instanceof Error ? err.message : 'Veri cekilirken hata olustu.',
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [],
  );

  const handleRefresh = () => {
    void fetchProduct(product?.barcode || barcode, true);
  };

  const matchedRisks = product
    ? savedItems.filter(item => {
        const terms = item.keywords
          .split(',')
          .map(k => k.trim().toLowerCase())
          .filter(Boolean);
        const hay = `${product.ingredientsText.toLowerCase()} ${product.allergens.join(' ')}`;
        return terms.some(term => hay.includes(term));
      })
    : [];

  return (
    <SafeAreaView style={styles.safeArea}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={styles.container}
            keyboardShouldPersistTaps="handled"
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
            }>
            <Text style={styles.title}>PureScan</Text>
            <Text style={styles.subtitle}>
              9. Hafta Alerjen Formu + 10. Hafta API & Yenileme
            </Text>

            <View style={styles.card}>
              <Text style={styles.sectionHeading}>1. Alerjen Kurali Ekle</Text>

              <Text style={styles.label}>Alerjen / Yasakli Madde Adi *</Text>
              <TextInput
                ref={nameInputRef}
                style={[styles.input, errors.name ? styles.inputError : null]}
                placeholder="Orn: Yer Fistigi, Gluten, Sut"
                placeholderTextColor="#888888"
                value={name}
                onChangeText={text => {
                  setName(text);
                  if (errors.name) {
                    setErrors(prev => ({...prev, name: undefined}));
                  }
                }}
                returnKeyType="next"
              />
              {errors.name ? (
                <Text style={styles.errorText}>{errors.name}</Text>
              ) : null}

              <Text style={styles.label}>Icerik / Etiket Anahtar Kelimeleri *</Text>
              <TextInput
                style={[
                  styles.input,
                  errors.keywords ? styles.inputError : null,
                ]}
                placeholder="Orn: milk, sut, gluten, peanut"
                placeholderTextColor="#888888"
                value={keywords}
                onChangeText={text => {
                  setKeywords(text);
                  if (errors.keywords) {
                    setErrors(prev => ({...prev, keywords: undefined}));
                  }
                }}
                returnKeyType="done"
                onSubmitEditing={handleSave}
              />
              {errors.keywords ? (
                <Text style={styles.errorText}>{errors.keywords}</Text>
              ) : null}

              <Text style={styles.label}>Hassasiyet / Risk Seviyesi</Text>
              <View style={styles.riskRow}>
                <Pressable
                  style={[
                    styles.riskButton,
                    riskLevel === 'High' && styles.riskButtonActive,
                  ]}
                  onPress={() => setRiskLevel('High')}>
                  <Text
                    style={[
                      styles.riskText,
                      riskLevel === 'High' && styles.riskTextActive,
                    ]}>
                    Yuksek Risk
                  </Text>
                </Pressable>

                <Pressable
                  style={[
                    styles.riskButton,
                    riskLevel === 'Medium' && styles.riskButtonActive,
                  ]}
                  onPress={() => setRiskLevel('Medium')}>
                  <Text
                    style={[
                      styles.riskText,
                      riskLevel === 'Medium' && styles.riskTextActive,
                    ]}>
                    Dikkat / Iz Miktar
                  </Text>
                </Pressable>
              </View>

              <Pressable style={styles.submitButton} onPress={handleSave}>
                <Text style={styles.submitText}>Kaydet ve Dogrula</Text>
              </Pressable>
            </View>

            <View style={styles.listSection}>
              <Text style={styles.listTitle}>
                Eklenen Kurallar ({savedItems.length})
              </Text>
              {savedItems.map(item => (
                <View key={item.id} style={styles.itemCard}>
                  <Text style={styles.itemTitle}>
                    {item.name} -{' '}
                    {item.riskLevel === 'High' ? 'Yuksek Risk' : 'Dikkat'}
                  </Text>
                  <Text style={styles.itemSub}>Anahtarlar: {item.keywords}</Text>
                </View>
              ))}
            </View>

            <View style={[styles.card, styles.apiCard]}>
              <Text style={styles.sectionHeading}>
                2. Urun Sorgula (Open Food Facts)
              </Text>
              <Text style={styles.label}>Barkod Numarasi</Text>
              <TextInput
                ref={barcodeInputRef}
                style={styles.input}
                value={barcode}
                onChangeText={setBarcode}
                keyboardType="numeric"
                placeholder="8-14 haneli barkod"
                placeholderTextColor="#888888"
                onSubmitEditing={() => void fetchProduct(barcode, false)}
              />

              <Pressable
                style={styles.apiButton}
                onPress={() => void fetchProduct(barcode, false)}
                disabled={loading}>
                <Text style={styles.submitText}>
                  {loading ? 'Yukleniyor...' : 'API ile Urun Getir'}
                </Text>
              </Pressable>

              {loading ? (
                <View style={styles.centerBox}>
                  <ActivityIndicator size="large" color="#0F766E" />
                  <Text style={styles.itemSub}>Urun verisi cekiliyor...</Text>
                </View>
              ) : null}

              {!loading && apiError ? (
                <View style={styles.apiErrorBox}>
                  <Text style={styles.errorText}>{apiError}</Text>
                </View>
              ) : null}

              {!loading && !apiError && product ? (
                <View style={styles.resultBox}>
                  <Text style={styles.itemTitle}>{product.productName}</Text>
                  <Text style={styles.itemSub}>Marka: {product.brands}</Text>
                  <Text style={styles.itemSub}>
                    Icerik: {product.ingredientsText}
                  </Text>
                  <Text style={styles.matchText}>
                    {matchedRisks.length > 0
                      ? `Risk Bulundu: ${matchedRisks.map(r => r.name).join(', ')}`
                      : 'Kayitli kurallarla eslesen risk bulunamadi.'}
                  </Text>
                </View>
              ) : null}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </TouchableWithoutFeedback>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    backgroundColor: '#F4F6F9',
  },
  container: {
    padding: 20,
    paddingBottom: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
  },
  subtitle: {
    fontSize: 14,
    color: '#4B5563',
    marginTop: 4,
    marginBottom: 18,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    elevation: 2,
  },
  apiCard: {
    marginTop: 18,
  },
  sectionHeading: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 6,
    marginTop: 10,
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: '#111827',
    backgroundColor: '#FAFAFA',
  },
  inputError: {
    borderColor: '#DC2626',
    backgroundColor: '#FEF2F2',
  },
  errorText: {
    color: '#DC2626',
    fontSize: 12,
    marginTop: 4,
  },
  riskRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  riskButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    alignItems: 'center',
  },
  riskButtonActive: {
    backgroundColor: '#1D4ED8',
    borderColor: '#1D4ED8',
  },
  riskText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
  },
  riskTextActive: {
    color: '#FFFFFF',
  },
  submitButton: {
    marginTop: 18,
    backgroundColor: '#0F766E',
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
  },
  apiButton: {
    marginTop: 14,
    backgroundColor: '#1D4ED8',
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  listSection: {
    marginTop: 22,
  },
  listTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 10,
  },
  itemCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#0F766E',
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  itemSub: {
    fontSize: 13,
    color: '#4B5563',
    marginTop: 4,
  },
  centerBox: {
    marginTop: 16,
    alignItems: 'center',
    gap: 8,
  },
  apiErrorBox: {
    marginTop: 14,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  resultBox: {
    marginTop: 16,
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  matchText: {
    marginTop: 8,
    fontSize: 13,
    fontWeight: '700',
    color: '#0F766E',
  },
});