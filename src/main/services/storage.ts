import AsyncStorage from '@react-native-async-storage/async-storage';
import {DEFAULT_TOLERANCES, type ToleranceItem} from '../types/models';

const TOLERANCES_STORAGE_KEY = '@purescan/tolerances_v1';

export async function loadTolerances(): Promise<ToleranceItem[]> {
  try {
    const raw = await AsyncStorage.getItem(TOLERANCES_STORAGE_KEY);
    if (!raw) {
      return DEFAULT_TOLERANCES;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return DEFAULT_TOLERANCES;
    }
    return parsed as ToleranceItem[];
  } catch {
    return DEFAULT_TOLERANCES;
  }
}

export async function saveTolerances(items: ToleranceItem[]): Promise<void> {
  try {
    await AsyncStorage.setItem(TOLERANCES_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Depolama hatasında bellek içi liste kullanılmaya devam eder
  }
}
