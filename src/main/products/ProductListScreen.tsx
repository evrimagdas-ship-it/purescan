import React, {useMemo, useState} from 'react';
import {
  FlatList,
  Pressable,
  SectionList,
  Text,
  TextInput,
  View,
} from 'react-native';
import {normalizeText} from '../services/allergenMatcher';
import {styles} from '../styles/theme';
import {type ProductItem} from '../types/models';

type ProductListScreenProps = {
  products: ProductItem[];
  onSelectBarcode: (barcode: string) => void;
};

export default function ProductListScreen({
  products,
  onSelectBarcode,
}: ProductListScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredProducts = useMemo(() => {
    const q = normalizeText(searchQuery);
    if (!q) {
      return products;
    }
    return products.filter(
      item =>
        normalizeText(item.name).includes(q) ||
        normalizeText(item.brand).includes(q) ||
        item.barcode.includes(searchQuery.trim()) ||
        item.allergens.some(a => normalizeText(a).includes(q)),
    );
  }, [products, searchQuery]);

  const sections = useMemo(() => {
    const grouped: Record<'Güvenli' | 'Dikkat' | 'Alerjenli', ProductItem[]> = {
      Güvenli: [],
      Dikkat: [],
      Alerjenli: [],
    };
    filteredProducts.forEach(item => {
      grouped[item.category].push(item);
    });
    return (['Güvenli', 'Dikkat', 'Alerjenli'] as const)
      .filter(cat => grouped[cat].length > 0)
      .map(cat => ({
        title: cat,
        data: grouped[cat],
      }));
  }, [filteredProducts]);

  return (
    <View style={styles.flexOne}>
      <View style={styles.searchBox}>
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Ürün, marka, barkod veya alerjen ara..."
          style={styles.input}
        />

        <Text style={styles.sectionHeading}>Ürün Listesi</Text>
        <FlatList
          data={filteredProducts}
          keyExtractor={item => item.id}
          scrollEnabled={false}
          renderItem={({item}) => (
            <Pressable
              onPress={() => onSelectBarcode(item.barcode)}
              style={styles.listRow}>
              <Text style={styles.rowTitle}>{item.name}</Text>
              <Text style={styles.rowSub}>
                {item.brand} • {item.barcode} (analiz için dokun)
              </Text>
            </Pressable>
          )}
          ListEmptyComponent={
            <Text style={styles.emptyText}>Aramaya uygun ürün bulunamadı.</Text>
          }
        />

        <Text style={styles.sectionHeading}>Risk Kategorileri</Text>
      </View>

      <SectionList
        sections={sections}
        keyExtractor={item => `sec-${item.id}`}
        contentContainerStyle={styles.sectionListContent}
        showsVerticalScrollIndicator
        persistentScrollbar
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        renderSectionHeader={({section: {title}}) => (
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionHeaderText}>{title}</Text>
          </View>
        )}
        renderItem={({item}) => (
          <Pressable
            onPress={() => onSelectBarcode(item.barcode)}
            style={styles.listRow}>
            <Text style={styles.rowTitle}>{item.name}</Text>
            <Text style={styles.rowSub}>
              İçerik/Alerjen:{' '}
              {item.allergens.length > 0 ? item.allergens.join(', ') : 'Yok'}
            </Text>
          </Pressable>
        )}
      />
    </View>
  );
}
