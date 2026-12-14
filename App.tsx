import React, {type ElementRef, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  TouchableWithoutFeedback,
  View,
} from 'react-native';

import {initializeApp} from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';

// Firebase Console -> Project settings -> Your apps (Web) kısmından kendi bilgilerinle güncelle
const firebaseConfig = {
  apiKey: 'SENIN_API_KEY',
  authDomain: 'SENIN_PROJECT_ID.firebaseapp.com',
  projectId: 'SENIN_PROJECT_ID',
  storageBucket: 'SENIN_PROJECT_ID.appspot.com',
  messagingSenderId: 'SENIN_SENDER_ID',
  appId: 'SENIN_APP_ID',
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

type ActiveTab = 'w9_10' | 'w11' | 'w12';
type RiskLevel = 'High' | 'Medium';
type CatalogRisk = 'Yüksek Risk' | 'Orta Risk' | 'Güvenli';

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

interface CatalogProduct {
  id: string;
  name: string;
  brand: string;
  barcode: string;
  allergens: string[];
  risk: CatalogRisk;
}

interface FirestoreRecord {
  id: string;
  productName: string;
  allergenNote: string;
  isSafe: boolean;
  userId: string;
}

type TextInputInstance = ElementRef<typeof TextInput>;

const CATALOG_PRODUCTS: CatalogProduct[] = [
  {
    id: 'c1',
    name: 'Fındıklı Sütlü Çikolata',
    brand: 'PureChoco',
    barcode: '869000010001',
    allergens: ['Süt', 'Fındık', 'Soya Lesitini'],
    risk: 'Yüksek Risk',
  },
  {
    id: 'c2',
    name: 'Tam Buğday Kraker',
    brand: 'FitBite',
    barcode: '869000010002',
    allergens: ['Gluten', 'Susam'],
    risk: 'Orta Risk',
  },
  {
    id: 'c3',
    name: 'Şekersiz Yulaf Sütü',
    brand: 'BioDrink',
    barcode: '869000010003',
    allergens: ['Eser miktarda gluten içerebilir'],
    risk: 'Orta Risk',
  },
  {
    id: 'c4',
    name: 'Organik Elma Püresi',
    brand: 'NatureBaby',
    barcode: '869000010004',
    allergens: ['Alerjen bulunamadı'],
    risk: 'Güvenli',
  },
  {
    id: 'c5',
    name: 'Katkısız Badem Ezmesi',
    brand: 'NutPure',
    barcode: '869000010005',
    allergens: ['Badem (Sert Kabuklu Yemiş)'],
    risk: 'Yüksek Risk',
  },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('w9_10');

  // --- 9. & 10. HAFTA STATE'LERİ ---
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

  // --- 11. HAFTA STATE'LERİ (FlatList + Arama + SectionList) ---
  const [searchQuery, setSearchQuery] = useState('');

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return CATALOG_PRODUCTS;
    }
    return CATALOG_PRODUCTS.filter(
      item =>
        item.name.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.barcode.includes(q) ||
        item.allergens.some(a => a.toLowerCase().includes(q)),
    );
  }, [searchQuery]);

  const groupedSections = useMemo(() => {
    const high = CATALOG_PRODUCTS.filter(p => p.risk === 'Yüksek Risk');
    const medium = CATALOG_PRODUCTS.filter(p => p.risk === 'Orta Risk');
    const safe = CATALOG_PRODUCTS.filter(p => p.risk === 'Güvenli');

    return [
      {title: 'Yüksek Alerjen Riski', data: high},
      {title: 'Orta / Eser Miktar Riski', data: medium},
      {title: 'Güvenli Ürünler', data: safe},
    ].filter(sec => sec.data.length > 0);
  }, []);

  // --- 12. HAFTA STATE'LERİ (Firebase Auth + Firestore CRUD) ---
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [fsProductName, setFsProductName] = useState('');
  const [fsAllergenNote, setFsAllergenNote] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [records, setRecords] = useState<FirestoreRecord[]>([]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, currentUser => {
      setUser(currentUser);
      setAuthLoading(false);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!user) {
      setRecords([]);
      return;
    }

    const q = query(
      collection(db, 'purescan_records'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc'),
    );

    const unsub = onSnapshot(
      q,
      snap => {
        const list: FirestoreRecord[] = snap.docs.map(d => ({
          id: d.id,
          productName: d.data().productName ?? '',
          allergenNote: d.data().allergenNote ?? '',
          isSafe: Boolean(d.data().isSafe),
          userId: d.data().userId ?? '',
        }));
        setRecords(list);
      },
      err => {
        console.warn('Firestore okuma hatası:', err.message);
      },
    );

    return unsub;
  }, [user]);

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

  // 12. HAFTA İŞLEMLERİ
  const handleRegister = async () => {
    if (!email.trim() || password.length < 6) {
      Alert.alert('Hata', 'Geçerli e-posta ve en az 6 karakter şifre girin.');
      return;
    }
    try {
      await createUserWithEmailAndPassword(auth, email.trim(), password);
      Alert.alert('Başarılı', 'Kayıt tamamlandı ve giriş yapıldı.');
    } catch (err: unknown) {
      Alert.alert(
        'Kayıt Hatası',
        err instanceof Error ? err.message : 'Kayıt başarısız.',
      );
    }
  };

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Hata', 'E-posta ve şifre girin.');
      return;
    }
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err: unknown) {
      Alert.alert(
        'Giriş Hatası',
        err instanceof Error ? err.message : 'Giriş başarısız.',
      );
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setEditingId(null);
      setFsProductName('');
      setFsAllergenNote('');
    } catch (err: unknown) {
      Alert.alert(
        'Çıkış Hatası',
        err instanceof Error ? err.message : 'Çıkış yapılamadı.',
      );
    }
  };

  const handleSaveOrUpdateRecord = async () => {
    if (!user) {
      return;
    }
    if (!fsProductName.trim() || !fsAllergenNote.trim()) {
      Alert.alert('Uyarı', 'Ürün adı ve alerjen bilgisini doldurun.');
      return;
    }

    try {
      if (editingId) {
        await updateDoc(doc(db, 'purescan_records', editingId), {
          productName: fsProductName.trim(),
          allergenNote: fsAllergenNote.trim(),
        });
        setEditingId(null);
      } else {
        await addDoc(collection(db, 'purescan_records'), {
          productName: fsProductName.trim(),
          allergenNote: fsAllergenNote.trim(),
          isSafe: false,
          userId: user.uid,
          createdAt: serverTimestamp(),
        });
      }
      setFsProductName('');
      setFsAllergenNote('');
    } catch (err: unknown) {
      Alert.alert(
        'Firestore Hatası',
        err instanceof Error ? err.message : 'İşlem başarısız.',
      );
    }
  };

  const handleToggleSafe = async (item: FirestoreRecord) => {
    try {
      await updateDoc(doc(db, 'purescan_records', item.id), {
        isSafe: !item.isSafe,
      });
    } catch (err: unknown) {
      Alert.alert(
        'Güncelleme Hatası',
        err instanceof Error ? err.message : 'Durum güncellenemedi.',
      );
    }
  };

  const handleStartEdit = (item: FirestoreRecord) => {
    setEditingId(item.id);
    setFsProductName(item.productName);
    setFsAllergenNote(item.allergenNote);
  };

  const handleDeleteRecord = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'purescan_records', id));
      if (editingId === id) {
        setEditingId(null);
        setFsProductName('');
        setFsAllergenNote('');
      }
    } catch (err: unknown) {
      Alert.alert(
        'Silme Hatası',
        err instanceof Error ? err.message : 'Kayıt silinemedi.',
      );
    }
  };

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
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                enabled={activeTab === 'w9_10'}
              />
            }>
            <Text style={styles.title}>PureScan</Text>
            <Text style={styles.subtitle}>
              9-10. Hafta Form & API • 11. Hafta Listeler • 12. Hafta Firebase
            </Text>

            <View style={styles.tabRow}>
              <Pressable
                style={[styles.tabBtn, activeTab === 'w9_10' && styles.tabBtnActive]}
                onPress={() => setActiveTab('w9_10')}>
                <Text
                  style={[
                    styles.tabText,
                    activeTab === 'w9_10' && styles.tabTextActive,
                  ]}>
                  9-10. Hafta
                </Text>
              </Pressable>

              <Pressable
                style={[styles.tabBtn, activeTab === 'w11' && styles.tabBtnActive]}
                onPress={() => setActiveTab('w11')}>
                <Text
                  style={[
                    styles.tabText,
                    activeTab === 'w11' && styles.tabTextActive,
                  ]}>
                  11. Hafta
                </Text>
              </Pressable>

              <Pressable
                style={[styles.tabBtn, activeTab === 'w12' && styles.tabBtnActive]}
                onPress={() => setActiveTab('w12')}>
                <Text
                  style={[
                    styles.tabText,
                    activeTab === 'w12' && styles.tabTextActive,
                  ]}>
                  12. Hafta
                </Text>
              </Pressable>
            </View>

            {/* ==================== 9. VE 10. HAFTA ==================== */}
            {activeTab === 'w9_10' ? (
              <>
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
                      <Text style={styles.itemSub}>
                        Anahtarlar: {item.keywords}
                      </Text>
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
                          ? `Risk Bulundu: ${matchedRisks
                              .map(r => r.name)
                              .join(', ')}`
                          : 'Kayitli kurallarla eslesen risk bulunamadi.'}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </>
            ) : null}

            {/* ==================== 11. HAFTA: LISTELER ==================== */}
            {activeTab === 'w11' ? (
              <>
                <View style={styles.card}>
                  <Text style={styles.sectionHeading}>
                    FlatList + Arama Filtresi
                  </Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Ürün, marka, barkod veya alerjen ara..."
                    placeholderTextColor="#888888"
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                  />

                  <FlatList
                    data={filteredCatalog}
                    keyExtractor={item => item.id}
                    scrollEnabled={false}
                    style={{marginTop: 12}}
                    ListEmptyComponent={
                      <Text style={styles.emptyText}>
                        Aramayla eşleşen ürün bulunamadı.
                      </Text>
                    }
                    renderItem={({item}) => (
                      <View style={styles.itemCard}>
                        <Text style={styles.itemTitle}>
                          {item.name} ({item.risk})
                        </Text>
                        <Text style={styles.itemSub}>
                          Marka: {item.brand} • Barkod: {item.barcode}
                        </Text>
                        <Text style={styles.itemSub}>
                          Alerjenler: {item.allergens.join(', ')}
                        </Text>
                      </View>
                    )}
                  />
                </View>

                <View style={[styles.card, styles.apiCard]}>
                  <Text style={styles.sectionHeading}>
                    SectionList (Risk Gruplarına Göre)
                  </Text>
                  <SectionList
                    sections={groupedSections}
                    keyExtractor={item => `sec-${item.id}`}
                    scrollEnabled={false}
                    renderSectionHeader={({section: {title}}) => (
                      <View style={styles.sectionHeaderBox}>
                        <Text style={styles.sectionHeaderText}>{title}</Text>
                      </View>
                    )}
                    renderItem={({item}) => (
                      <View style={styles.sectionItem}>
                        <Text style={styles.itemTitle}>{item.name}</Text>
                        <Text style={styles.itemSub}>
                          {item.allergens.join(' • ')}
                        </Text>
                      </View>
                    )}
                  />
                </View>
              </>
            ) : null}

            {/* ==================== 12. HAFTA: FIREBASE ==================== */}
            {activeTab === 'w12' ? (
              <View style={styles.card}>
                {authLoading ? (
                  <View style={styles.centerBox}>
                    <ActivityIndicator size="large" color="#0F766E" />
                    <Text style={styles.itemSub}>Oturum kontrol ediliyor...</Text>
                  </View>
                ) : !user ? (
                  <>
                    <Text style={styles.sectionHeading}>
                      Firebase Giriş / Kayıt
                    </Text>

                    <Text style={styles.label}>E-posta</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="ornek@mail.com"
                      placeholderTextColor="#888888"
                      autoCapitalize="none"
                      keyboardType="email-address"
                      value={email}
                      onChangeText={setEmail}
                    />

                    <Text style={styles.label}>Şifre</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="En az 6 karakter"
                      placeholderTextColor="#888888"
                      secureTextEntry
                      value={password}
                      onChangeText={setPassword}
                    />

                    <View style={styles.riskRow}>
                      <Pressable style={styles.submitButton} onPress={handleLogin}>
                        <Text style={styles.submitText}>Giriş Yap</Text>
                      </Pressable>
                      <Pressable style={styles.apiButton} onPress={handleRegister}>
                        <Text style={styles.submitText}>Kayıt Ol</Text>
                      </Pressable>
                    </View>
                  </>
                ) : (
                  <>
                    <View style={styles.userBar}>
                      <Text style={styles.userEmail} numberOfLines={1}>
                        {user.email}
                      </Text>
                      <Pressable style={styles.logoutBtn} onPress={handleLogout}>
                        <Text style={styles.logoutText}>Çıkış Yap</Text>
                      </Pressable>
                    </View>

                    <Text style={styles.sectionHeading}>
                      {editingId
                        ? 'Firestore Kaydını Güncelle'
                        : 'Firestore’a Yeni Kayıt Ekle'}
                    </Text>

                    <Text style={styles.label}>Ürün Adı</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Örn: Fındıklı Gofret"
                      placeholderTextColor="#888888"
                      value={fsProductName}
                      onChangeText={setFsProductName}
                    />

                    <Text style={styles.label}>Alerjen / Not</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Örn: Fındık, süt tozu"
                      placeholderTextColor="#888888"
                      value={fsAllergenNote}
                      onChangeText={setFsAllergenNote}
                    />

                    <View style={styles.riskRow}>
                      <Pressable
                        style={styles.submitButton}
                        onPress={handleSaveOrUpdateRecord}>
                        <Text style={styles.submitText}>
                          {editingId ? 'Güncelle' : 'Ekle'}
                        </Text>
                      </Pressable>
                      {editingId ? (
                        <Pressable
                          style={styles.cancelBtn}
                          onPress={() => {
                            setEditingId(null);
                            setFsProductName('');
                            setFsAllergenNote('');
                          }}>
                          <Text style={styles.cancelText}>İptal</Text>
                        </Pressable>
                      ) : null}
                    </View>

                    <Text style={[styles.listTitle, {marginTop: 20}]}>
                      Firestore Kayıtları ({records.length})
                    </Text>

                    {records.length === 0 ? (
                      <Text style={styles.emptyText}>Henüz kayıt yok.</Text>
                    ) : (
                      records.map(item => (
                        <View key={item.id} style={styles.itemCard}>
                          <Text style={styles.itemTitle}>
                            {item.productName} —{' '}
                            {item.isSafe ? 'Güvenli' : 'Riskli'}
                          </Text>
                          <Text style={styles.itemSub}>{item.allergenNote}</Text>
                          <View style={styles.actionRow}>
                            <Pressable
                              style={styles.smallBtn}
                              onPress={() => handleToggleSafe(item)}>
                              <Text style={styles.smallBtnText}>Durum Değiştir</Text>
                            </Pressable>
                            <Pressable
                              style={styles.smallBtn}
                              onPress={() => handleStartEdit(item)}>
                              <Text style={styles.smallBtnText}>Düzenle</Text>
                            </Pressable>
                            <Pressable
                              style={styles.deleteBtn}
                              onPress={() => handleDeleteRecord(item.id)}>
                              <Text style={styles.deleteBtnText}>Sil</Text>
                            </Pressable>
                          </View>
                        </View>
                      ))
                    )}
                  </>
                )}
              </View>
            ) : null}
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
    fontSize: 13,
    color: '#4B5563',
    marginTop: 4,
    marginBottom: 14,
  },
  tabRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: '#0F766E',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#374151',
  },
  tabTextActive: {
    color: '#FFFFFF',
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
    flex: 1,
    marginTop: 14,
    backgroundColor: '#0F766E',
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
  },
  apiButton: {
    flex: 1,
    marginTop: 14,
    backgroundColor: '#1D4ED8',
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
  },
  cancelBtn: {
    marginTop: 14,
    backgroundColor: '#E5E7EB',
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 10,
    justifyContent: 'center',
  },
  cancelText: {
    color: '#1F2937',
    fontWeight: '700',
    fontSize: 14,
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
    borderWidth: 1,
    borderColor: '#E5E7EB',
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
  sectionHeaderBox: {
    backgroundColor: '#E6FFFA',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    marginTop: 12,
    marginBottom: 6,
  },
  sectionHeaderText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F766E',
  },
  sectionItem: {
    backgroundColor: '#F9FAFB',
    padding: 10,
    borderRadius: 8,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  userBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: '#F0FDFA',
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  userEmail: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#0F766E',
  },
  logoutBtn: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  logoutText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  smallBtn: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  smallBtnText: {
    color: '#1D4ED8',
    fontSize: 12,
    fontWeight: '700',
  },
  deleteBtn: {
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  deleteBtnText: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyText: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
    marginVertical: 12,
  },
});