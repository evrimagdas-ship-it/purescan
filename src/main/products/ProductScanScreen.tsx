import React, {useMemo, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import {analyzeProduct} from '../services/allergenMatcher';
import {
  formatAllergenSummary,
  formatTracesSummary,
} from '../services/openFoodFacts';
import {styles} from '../styles/theme';
import {
  type MatchStatus,
  type OpenFoodFactsProduct,
  type ToleranceItem,
} from '../types/models';
import BarcodeCameraModal from './BarcodeCameraModal';

type ProductScanScreenProps = {
  barcodeInput: string;
  onChangeBarcode: (value: string) => void;
  apiLoading: boolean;
  refreshing: boolean;
  apiError: string | null;
  fetchedProduct: OpenFoodFactsProduct | null;
  tolerances: ToleranceItem[];
  onLookupBarcode: (code: string, isRefresh?: boolean) => void;
  onGoToPersonal: () => void;
};

function getStatusStyles(status: MatchStatus) {
  if (status === 'danger') {
    return {
      container: styles.statusBannerDanger,
      title: styles.statusTitleDanger,
      badge: 'RİSKLİ',
    };
  }
  if (status === 'warning') {
    return {
      container: styles.statusBannerWarning,
      title: styles.statusTitleWarning,
      badge: 'DİKKAT',
    };
  }
  return {
    container: styles.statusBannerSafe,
    title: styles.statusTitleSafe,
    badge: 'UYGUN',
  };
}

export default function ProductScanScreen({
  barcodeInput,
  onChangeBarcode,
  apiLoading,
  refreshing,
  apiError,
  fetchedProduct,
  tolerances,
  onLookupBarcode,
  onGoToPersonal,
}: ProductScanScreenProps) {
  const [quickFilter, setQuickFilter] = useState('');
  const [cameraOpen, setCameraOpen] = useState(false);

  const barcodeRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const filterRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const analysis = useMemo(() => {
    if (!fetchedProduct) {
      return null;
    }
    return analyzeProduct(fetchedProduct, tolerances, quickFilter);
  }, [fetchedProduct, tolerances, quickFilter]);

  const handleCameraScanned = (scannedCode: string) => {
    onChangeBarcode(scannedCode);
    onLookupBarcode(scannedCode);
  };

  const overallStyle = analysis
    ? getStatusStyles(analysis.overallStatus)
    : null;

  const tracesText = fetchedProduct ? formatTracesSummary(fetchedProduct) : '';

  return (
    <>
      <ScrollView
        style={styles.flexOne}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator
        persistentScrollbar
        nestedScrollEnabled
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => onLookupBarcode(barcodeInput, true)}
          />
        }>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Barkod & Kamera Analizi</Text>
          <Text style={styles.cardDescription}>
            Barkodu elle yazın veya kamera ile okutun. İçindekiler, alerjenler,
            iz miktarlar ve besin tablosu (şeker dahil) kontrol edilir.
          </Text>

          <Text style={styles.label}>Barkod Numarası</Text>
          <View style={styles.inputRow}>
            <TextInput
              ref={barcodeRef}
              value={barcodeInput}
              onChangeText={onChangeBarcode}
              placeholder="Örn: 3017620422003"
              keyboardType="numeric"
              returnKeyType="next"
              onSubmitEditing={() => filterRef.current?.focus()}
              style={[styles.input, styles.flexOne]}
            />
            <Pressable
              onPress={() => setCameraOpen(true)}
              style={styles.cameraInlineBtn}>
              <Text style={styles.btnText}>Kamera</Text>
            </Pressable>
          </View>

          <Text style={styles.label}>Ek Hızlı Kontrol (İsteğe bağlı)</Text>
          <TextInput
            ref={filterRef}
            value={quickFilter}
            onChangeText={setQuickFilter}
            placeholder="Örn: Şeker, Fındık, Süt, Gluten"
            returnKeyType="search"
            onSubmitEditing={() => onLookupBarcode(barcodeInput)}
            style={styles.input}
          />

          <View style={styles.btnRow}>
            <Pressable
              onPress={() => onLookupBarcode(barcodeInput)}
              style={[styles.primaryBtn, styles.flexOne, styles.noMarginTop]}>
              <Text style={styles.btnText}>Ürünü Sorgula</Text>
            </Pressable>
            <Pressable
              onPress={() => setCameraOpen(true)}
              style={[styles.secondaryBtn, styles.noMarginTop]}>
              <Text style={styles.btnText}>Barkod Okut</Text>
            </Pressable>
          </View>

          <Text style={styles.helperText}>
            Aktif kişisel tolerans sayısı: {tolerances.length}{' '}
            {tolerances.length === 0 ? '— Eklemek için Kişisel sekmesine geçin.' : ''}
          </Text>

          {apiLoading && <ActivityIndicator style={styles.mt12} color="#0f766e" />}

          {apiError && <Text style={styles.errorText}>{apiError}</Text>}

          {fetchedProduct && !apiLoading && (
            <View style={styles.resultBox}>
              <Text style={styles.resultTitle}>
                {fetchedProduct.productName}
              </Text>
              <Text style={styles.resultMeta}>
                Marka: {fetchedProduct.brands} • Barkod: {fetchedProduct.barcode}
              </Text>
              <Text style={styles.resultMeta}>
                Alerjen Etiketleri: {formatAllergenSummary(fetchedProduct)}
              </Text>
              {tracesText ? (
                <Text style={styles.resultMeta}>
                  İz Miktar (Traces): {tracesText}
                </Text>
              ) : null}

              {analysis && overallStyle && (
                <View style={[styles.statusBanner, overallStyle.container]}>
                  <Text style={overallStyle.title}>
                    {analysis.results.length === 0
                      ? 'Henüz kontrol edilecek tolerans seçilmedi.'
                      : analysis.overallStatus === 'danger'
                        ? `Dikkat: ${analysis.dangerCount} toleransınızla doğrudan eşleşme bulundu!`
                        : analysis.overallStatus === 'warning'
                          ? `Uyarı: ${analysis.warningCount} madde için iz miktar veya limit altı içerik var.`
                          : 'Kayıtlı toleranslarınıza göre riskli eşleşme bulunmadı.'}
                  </Text>
                </View>
              )}

              {analysis && analysis.results.length > 0 ? (
                <>
                  <Text style={styles.resultSectionTitle}>
                    Tolerans Eşleşme Detayı
                  </Text>
                  {analysis.results.map(item => {
                    const st = getStatusStyles(item.status);
                    return (
                      <View
                        key={item.tolerance.id}
                        style={[styles.matchCard, st.container]}>
                        <Text style={[styles.matchTitle, st.title]}>
                          {st.badge} • {item.tolerance.label}
                        </Text>
                        <Text style={styles.matchReason}>{item.reason}</Text>
                        {item.matchedIn.length > 0 && (
                          <Text style={styles.matchSource}>
                            Kaynak: {item.matchedIn.join(' • ')}
                          </Text>
                        )}
                      </View>
                    );
                  })}
                </>
              ) : (
                <Pressable onPress={onGoToPersonal} style={styles.outlineBtn}>
                  <Text style={styles.outlineBtnText}>
                    Kişisel Tolerans Oluştur
                  </Text>
                </Pressable>
              )}

              <Text style={styles.resultSectionTitle}>
                Besin Değerleri (100 g için)
              </Text>
              <View style={styles.nutritionRow}>
                {fetchedProduct.nutriments.sugars100g !== undefined && (
                  <View style={styles.nutritionBadge}>
                    <Text style={styles.nutritionText}>
                      Şeker: {fetchedProduct.nutriments.sugars100g.toFixed(1)} g
                    </Text>
                  </View>
                )}
                {fetchedProduct.nutriments.addedSugars100g !== undefined && (
                  <View style={styles.nutritionBadge}>
                    <Text style={styles.nutritionText}>
                      İlave Şeker:{' '}
                      {fetchedProduct.nutriments.addedSugars100g.toFixed(1)} g
                    </Text>
                  </View>
                )}
                {fetchedProduct.nutriments.fat100g !== undefined && (
                  <View style={styles.nutritionBadge}>
                    <Text style={styles.nutritionText}>
                      Yağ: {fetchedProduct.nutriments.fat100g.toFixed(1)} g
                    </Text>
                  </View>
                )}
                {fetchedProduct.nutriments.saturatedFat100g !== undefined && (
                  <View style={styles.nutritionBadge}>
                    <Text style={styles.nutritionText}>
                      Doymuş Yağ:{' '}
                      {fetchedProduct.nutriments.saturatedFat100g.toFixed(1)} g
                    </Text>
                  </View>
                )}
                {fetchedProduct.nutriments.salt100g !== undefined && (
                  <View style={styles.nutritionBadge}>
                    <Text style={styles.nutritionText}>
                      Tuz: {fetchedProduct.nutriments.salt100g.toFixed(2)} g
                    </Text>
                  </View>
                )}
                {fetchedProduct.nutriments.energyKcal100g !== undefined && (
                  <View style={styles.nutritionBadge}>
                    <Text style={styles.nutritionText}>
                      Enerji:{' '}
                      {Math.round(fetchedProduct.nutriments.energyKcal100g)} kcal
                    </Text>
                  </View>
                )}
              </View>

              <Text style={styles.resultSectionTitle}>İçindekiler</Text>
              <Text style={styles.resultMeta}>
                {fetchedProduct.ingredientsText ||
                  'Bu ürün için içindekiler metni Open Food Facts kaydında yer almıyor.'}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      <BarcodeCameraModal
        visible={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onBarcodeScanned={handleCameraScanned}
      />
    </>
  );
}
