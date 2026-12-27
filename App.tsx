import React, {useCallback, useEffect, useState} from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StatusBar,
  Text,
  View,
} from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import PersonalScreen from './src/main/personal/PersonalScreen';
import ProductListScreen from './src/main/products/ProductListScreen';
import ProductScanScreen from './src/main/products/ProductScanScreen';
import {fetchProductByBarcode} from './src/main/services/openFoodFacts';
import {loadTolerances, saveTolerances} from './src/main/services/storage';
import {styles} from './src/main/styles/theme';
import {
  DEFAULT_TOLERANCES,
  INITIAL_PRODUCTS,
  type OpenFoodFactsProduct,
  type TabKey,
  type ToleranceItem,
} from './src/main/types/models';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('personal');

  // Kişisel tolerans listesi (cihazda kalıcı saklanır)
  const [tolerances, setTolerances] =
    useState<ToleranceItem[]>(DEFAULT_TOLERANCES);

  // Barkod & Open Food Facts API durumu
  const [barcodeInput, setBarcodeInput] = useState('3017620422003');
  const [apiLoading, setApiLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [fetchedProduct, setFetchedProduct] =
    useState<OpenFoodFactsProduct | null>(null);

  useEffect(() => {
    let active = true;
    loadTolerances().then(loaded => {
      if (active) {
        setTolerances(loaded);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleAddTolerance = useCallback((item: ToleranceItem) => {
    setTolerances(prev => {
      const next = [item, ...prev];
      saveTolerances(next);
      return next;
    });
  }, []);

  const handleRemoveTolerance = useCallback((id: string) => {
    setTolerances(prev => {
      const next = prev.filter(item => item.id !== id);
      saveTolerances(next);
      return next;
    });
  }, []);

  const handleLookupBarcode = useCallback(
    async (code: string, isRefresh = false) => {
      setApiError(null);
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setApiLoading(true);
      }

      const {product, error} = await fetchProductByBarcode(code);
      setFetchedProduct(product);
      setApiError(error);
      setApiLoading(false);
      setRefreshing(false);
    },
    [],
  );

  const handleSelectProductBarcode = useCallback(
    (barcode: string) => {
      setBarcodeInput(barcode);
      setActiveTab('scan');
      handleLookupBarcode(barcode);
    },
    [handleLookupBarcode],
  );

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.headerContainer}>
          <Text style={styles.appTitle}>PureScan</Text>
          <Text style={styles.appSubtitle}>
            Kişisel Toleranslar • Kamera ile Barkod Tarama • İçerik Analizi
          </Text>

          <View style={styles.tabRow}>
            <Pressable
              onPress={() => setActiveTab('personal')}
              style={[
                styles.tabBtn,
                activeTab === 'personal' && styles.tabBtnActive,
              ]}>
              <Text
                style={[
                  styles.tabText,
                  activeTab === 'personal' && styles.tabTextActive,
                ]}>
                Kişisel
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setActiveTab('scan')}
              style={[styles.tabBtn, activeTab === 'scan' && styles.tabBtnActive]}>
              <Text
                style={[
                  styles.tabText,
                  activeTab === 'scan' && styles.tabTextActive,
                ]}>
                Barkod
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setActiveTab('products')}
              style={[
                styles.tabBtn,
                activeTab === 'products' && styles.tabBtnActive,
              ]}>
              <Text
                style={[
                  styles.tabText,
                  activeTab === 'products' && styles.tabTextActive,
                ]}>
                Ürünler
              </Text>
            </Pressable>
          </View>
        </View>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.flexOne}>
          {activeTab === 'personal' && (
            <PersonalScreen
              tolerances={tolerances}
              onAddTolerance={handleAddTolerance}
              onRemoveTolerance={handleRemoveTolerance}
              onGoToScan={() => setActiveTab('scan')}
            />
          )}

          {activeTab === 'scan' && (
            <ProductScanScreen
              barcodeInput={barcodeInput}
              onChangeBarcode={setBarcodeInput}
              apiLoading={apiLoading}
              refreshing={refreshing}
              apiError={apiError}
              fetchedProduct={fetchedProduct}
              tolerances={tolerances}
              onLookupBarcode={handleLookupBarcode}
              onGoToPersonal={() => setActiveTab('personal')}
            />
          )}

          {activeTab === 'products' && (
            <ProductListScreen
              products={INITIAL_PRODUCTS}
              onSelectBarcode={handleSelectProductBarcode}
            />
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
