import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity, Image, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useFocusEffect } from "expo-router";
import Header from "../src/Header";
import { useLang } from "../src/i18n";
import { colors, radius, shadow } from "../src/theme";
import api from "../src/api";
import { Business } from "../src/utils";
import { getFavorites } from "../src/storage";
import HeartButton from "../src/HeartButton";

export default function FavoritesScreen() {
  const router = useRouter();
  const { t } = useLang();
  const [items, setItems] = useState<Business[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const ids = await getFavorites();
    if (ids.length === 0) {
      setItems([]);
      return;
    }
    try {
      const results = await Promise.all(
        ids.map((id) => api.get<Business>(`/businesses/${id}`).then((r) => r.data).catch(() => null))
      );
      setItems(results.filter(Boolean) as Business[]);
    } catch {
      setItems([]);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <Header showBack title={t("myFavorites")} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {items === null ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
        ) : items.length === 0 ? (
          <View style={styles.emptyWrap}>
            <View style={styles.emptyIcon}>
              <Ionicons name="heart-outline" size={48} color={colors.muted} />
            </View>
            <Text style={styles.emptyText}>{t("noFavorites")}</Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={() => router.replace("/")} testID="favorites-explore-cta">
              <Text style={styles.emptyBtnText}>{t("backHome")}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            {items.map((b) => (
              <TouchableOpacity
                key={b.id}
                style={[styles.card, shadow.card]}
                onPress={() => router.push(`/business/${b.id}`)}
                testID={`fav-${b.id}`}
                activeOpacity={0.88}
              >
                {b.image ? <Image source={{ uri: b.image }} style={styles.img} /> : <View style={[styles.img, { backgroundColor: colors.sand }]} />}
                <View style={{ flex: 1 }}>
                  <Text style={styles.name} numberOfLines={1}>{b.name}</Text>
                  <Text style={styles.cat} numberOfLines={1}>{t(b.category as any) || b.category}{b.type ? ` · ${b.type}` : ""}</Text>
                  <Text style={styles.zone} numberOfLines={1}>
                    <Ionicons name="location-outline" size={11} color={colors.primary} /> {t(b.zone as any) || b.zone}
                  </Text>
                </View>
                <HeartButton bizId={b.id} initialCount={b.loves || 0} size={20} />
              </TouchableOpacity>
            ))}
          </View>
        )}
        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: 16, flexGrow: 1 },
  emptyWrap: { flex: 1, alignItems: "center", justifyContent: "center", paddingTop: 80, gap: 16 },
  emptyIcon: { width: 100, height: 100, borderRadius: 999, backgroundColor: colors.sand, alignItems: "center", justifyContent: "center" },
  emptyText: { fontSize: 14, color: colors.muted, textAlign: "center", paddingHorizontal: 32, lineHeight: 22 },
  emptyBtn: { backgroundColor: colors.primary, paddingHorizontal: 22, paddingVertical: 12, borderRadius: 999 },
  emptyBtnText: { color: "#fff", fontSize: 14, fontWeight: "700" },
  card: { flexDirection: "row", alignItems: "center", gap: 12, padding: 10, backgroundColor: colors.surface, borderRadius: radius.card },
  img: { width: 64, height: 64, borderRadius: 16 },
  name: { fontSize: 15, fontWeight: "700", color: colors.text },
  cat: { fontSize: 12, color: colors.primary, fontWeight: "600", marginTop: 2 },
  zone: { fontSize: 11, color: colors.muted, marginTop: 2 },
});
