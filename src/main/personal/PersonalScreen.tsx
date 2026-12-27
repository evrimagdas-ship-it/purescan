import React, {useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import {
  PRESET_TOLERANCES,
  buildToleranceKey,
  normalizeText,
  supportsNumericLimit,
} from '../services/allergenMatcher';
import {auth, db, isFirebaseConfigured} from '../services/firebase';
import {styles} from '../styles/theme';
import {
  type FirestoreRecord,
  type ToleranceItem,
  type ToleranceLevel,
} from '../types/models';

type PersonalScreenProps = {
  tolerances: ToleranceItem[];
  onAddTolerance: (item: ToleranceItem) => void;
  onRemoveTolerance: (id: string) => void;
  onGoToScan: () => void;
};

export default function PersonalScreen({
  tolerances,
  onAddTolerance,
  onRemoveTolerance,
  onGoToScan,
}: PersonalScreenProps) {
  // Kişisel tolerans formu
  const [toleranceName, setToleranceName] = useState('');
  const [toleranceLevel, setToleranceLevel] = useState<ToleranceLevel>('avoid');
  const [maxGramsInput, setMaxGramsInput] = useState('');
  const [toleranceNote, setToleranceNote] = useState('');

  // Firebase Auth & Firestore CRUD
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [currentUser, setCurrentUser] = useState<User | null>(auth.currentUser);
  const [authLoading, setAuthLoading] = useState(false);
  const [recordTitle, setRecordTitle] = useState('');
  const [recordNote, setRecordNote] = useState('');
  const [records, setRecords] = useState<FirestoreRecord[]>([]);
  const [recordsLoading, setRecordsLoading] = useState(false);

  const canLimit =
    toleranceName.trim().length > 0 && supportsNumericLimit(toleranceName);

  const isToleranceAdded = (key: string, label: string) =>
    tolerances.some(
      t =>
        t.key === key || normalizeText(t.label) === normalizeText(label),
    );

  const handleTogglePreset = (preset: {
    key: string;
    label: string;
    supportsLimit?: boolean;
  }) => {
    const existing = tolerances.find(
      t =>
        t.key === preset.key ||
        normalizeText(t.label) === normalizeText(preset.label),
    );
    if (existing) {
      onRemoveTolerance(existing.id);
      return;
    }
    onAddTolerance({
      id: `tol-${preset.key}-${Date.now()}`,
      label: preset.label,
      key: preset.key,
      level: 'avoid',
    });
  };

  const handleCreateCustomTolerance = () => {
    const cleanLabel = toleranceName.trim();
    if (!cleanLabel) {
      Alert.alert('Eksik Bilgi', 'Lütfen bir tolerans veya alerjen adı girin.');
      return;
    }

    const key = buildToleranceKey(cleanLabel);
    if (isToleranceAdded(key, cleanLabel)) {
      Alert.alert('Zaten Ekli', `"${cleanLabel}" tolerans listenizde zaten var.`);
      return;
    }

    let maxPer100g: number | undefined;
    if (toleranceLevel === 'limit' && canLimit && maxGramsInput.trim()) {
      const parsed = Number(maxGramsInput.trim().replace(',', '.'));
      if (Number.isNaN(parsed) || parsed < 0) {
        Alert.alert('Geçersiz Limit', 'Lütfen 0 veya daha büyük sayısal bir gram değeri girin.');
        return;
      }
      maxPer100g = parsed;
    }

    onAddTolerance({
      id: `tol-${Date.now()}`,
      label: cleanLabel,
      key,
      level: maxPer100g !== undefined ? 'limit' : 'avoid',
      maxPer100g,
      note: toleranceNote.trim() || undefined,
    });

    setToleranceName('');
    setMaxGramsInput('');
    setToleranceNote('');
    setToleranceLevel('avoid');
  };

  const fetchUserRecords = async (uid: string) => {
    if (!isFirebaseConfigured) {
      return;
    }
    setRecordsLoading(true);
    try {
      const q = query(
        collection(db, 'purescan_records'),
        where('uid', '==', uid),
        orderBy('createdAt', 'desc'),
      );
      const snap = await getDocs(q);
      const list: FirestoreRecord[] = snap.docs.map(d => ({
        id: d.id,
        title: String(d.data().title || ''),
        note: String(d.data().note || ''),
        uid: String(d.data().uid || ''),
      }));
      setRecords(list);
    } catch {
      // İndeks veya bağlantı hatası durumunda mevcut listeyi koru
    } finally {
      setRecordsLoading(false);
    }
  };

  const handleLogin = async () => {
    if (!isFirebaseConfigured) {
      Alert.alert(
        'Firebase Ayarları Eksik',
        'Bulut girişi için src/main/services/firebase.ts dosyasına kendi Firebase proje bilgilerinizi girin. Toleranslarınız şimdilik cihazda yerel olarak kaydediliyor.',
      );
      return;
    }
    if (!email.trim() || password.length < 6) {
      Alert.alert(
        'Eksik Bilgi',
        'Geçerli bir e-posta ve en az 6 karakterli şifre girin.',
      );
      return;
    }
    setAuthLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      setCurrentUser(cred.user);
      await fetchUserRecords(cred.user.uid);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Giriş yapılamadı.';
      Alert.alert('Giriş Hatası', message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!isFirebaseConfigured) {
      Alert.alert(
        'Firebase Ayarları Eksik',
        'Bulut kaydı için src/main/services/firebase.ts dosyasına kendi Firebase proje bilgilerinizi girin. Toleranslarınız şimdilik cihazda yerel olarak kaydediliyor.',
      );
      return;
    }
    if (!email.trim() || password.length < 6) {
      Alert.alert(
        'Eksik Bilgi',
        'Geçerli bir e-posta ve en az 6 karakterli şifre girin.',
      );
      return;
    }
    setAuthLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password,
      );
      setCurrentUser(cred.user);
      await fetchUserRecords(cred.user.uid);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Kayıt oluşturulamadı.';
      Alert.alert('Kayıt Hatası', message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setCurrentUser(null);
    setRecords([]);
  };

  const handleAddRecord = async () => {
    if (!currentUser || !recordTitle.trim()) {
      return;
    }
    await addDoc(collection(db, 'purescan_records'), {
      uid: currentUser.uid,
      title: recordTitle.trim(),
      note: recordNote.trim(),
      createdAt: serverTimestamp(),
    });
    setRecordTitle('');
    setRecordNote('');
    await fetchUserRecords(currentUser.uid);
  };

  const handleDeleteRecord = async (id: string) => {
    await deleteDoc(doc(db, 'purescan_records', id));
    setRecords(prev => prev.filter(item => item.id !== id));
  };

  return (
    <ScrollView
      style={styles.flexOne}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator
      persistentScrollbar
      nestedScrollEnabled
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag">
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Kişisel Toleranslarım</Text>
        <Text style={styles.cardDescription}>
          Kaçındığınız alerjenleri veya maddeleri seçin. Barkod tarandığında
          ürün tüm bu maddelere göre otomatik analiz edilir.
        </Text>

        <Text style={styles.label}>Hızlı Seçim</Text>
        <View style={styles.chipWrap}>
          {PRESET_TOLERANCES.map(preset => {
            const active = isToleranceAdded(preset.key, preset.label);
            return (
              <Pressable
                key={preset.key}
                onPress={() => handleTogglePreset(preset)}
                style={[styles.chip, active && styles.chipActive]}>
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {active ? `✓ ${preset.label}` : `+ ${preset.label}`}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.label}>Özel Tolerans / Madde Ekle</Text>
        <TextInput
          value={toleranceName}
          onChangeText={setToleranceName}
          placeholder="Örn: Şeker, Glikoz şurubu, Tarçın, E322"
          style={styles.input}
        />

        {canLimit && (
          <>
            <Text style={styles.label}>Tolerans Türü</Text>
            <View style={styles.modeRow}>
              <Pressable
                onPress={() => setToleranceLevel('avoid')}
                style={[
                  styles.modeBtn,
                  toleranceLevel === 'avoid' && styles.modeBtnActive,
                ]}>
                <Text
                  style={[
                    styles.modeBtnText,
                    toleranceLevel === 'avoid' && styles.modeBtnTextActive,
                  ]}>
                  Kesinlikle Kaçın
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setToleranceLevel('limit')}
                style={[
                  styles.modeBtn,
                  toleranceLevel === 'limit' && styles.modeBtnActive,
                ]}>
                <Text
                  style={[
                    styles.modeBtnText,
                    toleranceLevel === 'limit' && styles.modeBtnTextActive,
                  ]}>
                  Limit (g / 100g)
                </Text>
              </Pressable>
            </View>

            {toleranceLevel === 'limit' && (
              <>
                <Text style={styles.label}>Maksimum Miktar (g / 100g)</Text>
                <TextInput
                  value={maxGramsInput}
                  onChangeText={setMaxGramsInput}
                  placeholder="Örn: 5"
                  keyboardType="numeric"
                  style={styles.input}
                />
              </>
            )}
          </>
        )}

        <Text style={styles.label}>Kısa Not (İsteğe bağlı)</Text>
        <TextInput
          value={toleranceNote}
          onChangeText={setToleranceNote}
          placeholder="Örn: İlave şekerden kaçınıyorum"
          style={styles.input}
        />

        <Pressable
          onPress={handleCreateCustomTolerance}
          style={styles.primaryBtn}>
          <Text style={styles.btnText}>Tolerans Ekle</Text>
        </Pressable>

        <Text style={styles.label}>
          Aktif Tolerans Listesi ({tolerances.length})
        </Text>
        {tolerances.length === 0 ? (
          <Text style={styles.emptyText}>
            Henüz tolerans eklenmedi. Yukarıdan seçebilir veya özel madde
            ekleyebilirsiniz.
          </Text>
        ) : (
          tolerances.map(item => (
            <View key={item.id} style={styles.recordItem}>
              <View style={styles.flexOne}>
                <Text style={styles.rowTitle}>{item.label}</Text>
                <Text style={styles.rowSub}>
                  {item.level === 'limit' && item.maxPer100g !== undefined
                    ? `Limit: en fazla ${item.maxPer100g} g / 100g`
                    : 'Kesinlikle kaçın'}
                  {item.note ? ` • ${item.note}` : ''}
                </Text>
              </View>
              <Pressable
                onPress={() => onRemoveTolerance(item.id)}
                style={styles.deleteSmallBtn}>
                <Text style={styles.btnTextSmall}>Sil</Text>
              </Pressable>
            </View>
          ))
        )}

        <Pressable onPress={onGoToScan} style={styles.secondaryBtn}>
          <Text style={styles.btnText}>Ürün Barkodu Tara / Sorgula</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        {!currentUser ? (
          <>
            <Text style={styles.cardTitle}>Hesap Girişi / Kayıt (Firebase)</Text>
            {!isFirebaseConfigured && (
              <Text style={styles.helperText}>
                Not: Firebase proje anahtarları henüz girilmedi. Toleranslarınız
                şu anda cihazınızda otomatik kaydedilir.
              </Text>
            )}

            <Text style={styles.label}>E-posta</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="ornek@mail.com"
              autoCapitalize="none"
              keyboardType="email-address"
              style={styles.input}
            />

            <Text style={styles.label}>Şifre</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="En az 6 karakter"
              secureTextEntry
              style={styles.input}
            />

            {authLoading ? (
              <ActivityIndicator style={styles.mt12} color="#0f766e" />
            ) : (
              <View style={styles.btnRow}>
                <Pressable
                  onPress={handleLogin}
                  style={[styles.primaryBtn, styles.flexOne, styles.noMarginTop]}>
                  <Text style={styles.btnText}>Giriş Yap</Text>
                </Pressable>
                <Pressable
                  onPress={handleRegister}
                  style={[
                    styles.secondaryBtn,
                    styles.flexOne,
                    styles.noMarginTop,
                  ]}>
                  <Text style={styles.btnText}>Kayıt Ol</Text>
                </Pressable>
              </View>
            )}
          </>
        ) : (
          <>
            <Text style={styles.cardTitle}>Bulut Kayıtları (Firestore)</Text>
            <Text style={styles.rowSub}>Kullanıcı: {currentUser.email}</Text>

            <Text style={styles.label}>Kayıt Başlığı</Text>
            <TextInput
              value={recordTitle}
              onChangeText={setRecordTitle}
              placeholder="Örn: Fındıksız Atıştırmalık"
              style={styles.input}
            />

            <Text style={styles.label}>Not</Text>
            <TextInput
              value={recordNote}
              onChangeText={setRecordNote}
              placeholder="Kısa not ekle..."
              style={styles.input}
            />

            <View style={styles.btnRow}>
              <Pressable
                onPress={handleAddRecord}
                style={[styles.primaryBtn, styles.flexOne, styles.noMarginTop]}>
                <Text style={styles.btnText}>Ekle</Text>
              </Pressable>
              <Pressable
                onPress={handleLogout}
                style={[styles.dangerBtn, styles.noMarginTop]}>
                <Text style={styles.btnText}>Çıkış</Text>
              </Pressable>
            </View>

            {recordsLoading ? (
              <ActivityIndicator style={styles.mt12} color="#0f766e" />
            ) : (
              records.map(rec => (
                <View key={rec.id} style={styles.recordItem}>
                  <View style={styles.flexOne}>
                    <Text style={styles.rowTitle}>{rec.title}</Text>
                    {rec.note ? <Text style={styles.rowSub}>{rec.note}</Text> : null}
                  </View>
                  <Pressable
                    onPress={() => handleDeleteRecord(rec.id)}
                    style={styles.deleteSmallBtn}>
                    <Text style={styles.btnTextSmall}>Sil</Text>
                  </Pressable>
                </View>
              ))
            )}
          </>
        )}
      </View>
    </ScrollView>
  );
}
