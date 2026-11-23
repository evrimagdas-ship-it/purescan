import React, {useState} from 'react';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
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

export default function App(): React.JSX.Element {
  const [name, setName] = useState<string>('');
  const [keywords, setKeywords] = useState<string>('');
  const [riskLevel, setRiskLevel] = useState<RiskLevel>('High');
  const [errors, setErrors] = useState<FormErrors>({});
  const [savedItems, setSavedItems] = useState<AllergenEntry[]>([]);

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
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = (): void => {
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

  return (
    <SafeAreaView style={styles.safeArea}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={styles.container}
            keyboardShouldPersistTaps="handled">
            <Text style={styles.title}>PureScan - Alerjen Profili</Text>
            <Text style={styles.subtitle}>
              9. Hafta Form ve Dogrulama Demosu
            </Text>

            <View style={styles.card}>
              <Text style={styles.label}>Alerjen / Yasakli Madde Adi *</Text>
              <TextInput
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
                placeholder="Orn: yer fistigi, fistik yagi, arachis"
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
    marginTop: 2,
  },
});