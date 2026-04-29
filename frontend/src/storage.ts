import AsyncStorage from "@react-native-async-storage/async-storage";

const FAV_KEY = "holbox_favorites_v1";
const LOVED_KEY = "holbox_loved_v1";
const CACHE_KEY_PREFIX = "holbox_cache_v1::";

// ----- Favorites (saved businesses, personal) -----
export async function getFavorites(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(FAV_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function isFavorite(id: string): Promise<boolean> {
  const list = await getFavorites();
  return list.includes(id);
}

export async function toggleFavorite(id: string): Promise<boolean> {
  const list = await getFavorites();
  const idx = list.indexOf(id);
  if (idx >= 0) list.splice(idx, 1);
  else list.push(id);
  await AsyncStorage.setItem(FAV_KEY, JSON.stringify(list));
  return idx < 0; // true if now favorite
}

// ----- Loved (one heart-tap per device per business, anti-spam) -----
export async function hasLoved(id: string): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(LOVED_KEY);
    const arr: string[] = raw ? JSON.parse(raw) : [];
    return arr.includes(id);
  } catch {
    return false;
  }
}

export async function markLoved(id: string): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(LOVED_KEY);
    const arr: string[] = raw ? JSON.parse(raw) : [];
    if (!arr.includes(id)) arr.push(id);
    await AsyncStorage.setItem(LOVED_KEY, JSON.stringify(arr));
  } catch {}
}

// ----- Offline cache for any list/detail -----
export async function setCache<T>(key: string, value: T): Promise<void> {
  try {
    await AsyncStorage.setItem(
      CACHE_KEY_PREFIX + key,
      JSON.stringify({ at: Date.now(), value })
    );
  } catch {}
}

export async function getCache<T>(key: string, maxAgeMs = 7 * 24 * 60 * 60 * 1000): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.at || Date.now() - parsed.at > maxAgeMs) return parsed?.value ?? null; // still return stale if exists
    return parsed.value as T;
  } catch {
    return null;
  }
}
