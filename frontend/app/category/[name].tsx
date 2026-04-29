import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, ActivityIndicator, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import Header from "../../src/Header";
import { useLang } from "../../src/i18n";
import { colors, radius, shadow } from "../../src/theme";
import api from "../../src/api";
import { Business, openExternal } from "../../src/utils";

export default function CategoryScreen() {
  const router = useRouter();
  const { name } = useLocalSearchParams<{ name: string }>();
  const { t } = useLang();
  const [items, setItems] = useState<Business[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get<Business[]>(`/businesses?category=${name}`);
      setItems(data);
    } catch {
      setItems([]);
    }
  }, [name]);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const isTaxi = name === "taxis";
  const title = t((name as any) || "categories");

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <Header showBack title={title} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {items === null ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
        ) : items.length === 0 ? (
          <Text style={styles.empty}>{t("noItems")}</Text>
        ) : (
          items.map((b) => (
            <TouchableOpacity key={b.id} onPress={() => router.push(`/business/${b.id}`)} activeOpacity={0.9} style={[styles.card, shadow.card, b.featured ? styles.featuredCard : null]} testID={`biz-${b.id}`}>
              {b.featured ? (
                <View style={styles.featuredTag}>
                  <Ionicons name="star" size={12} color="#fff" />
                  <Text style={styles.featuredTagText}>{t("featured")}</Text>
                </View>
              ) : null}
              {b.image ? <Image source={{ uri: b.image }} style={styles.cardImg} /> : <View style={[styles.cardImg, { backgroundColor: colors.sand }]} />}
              <View style={styles.cardBody}>
                <Text style={styles.cardName}>{b.name}</Text>
                {b.type ? <Text style={styles.cardMeta}>{b.type}</Text> : null}
                {b.zone ? <Text style={styles.cardZone}><Ionicons name="location-outline" size={12} color={colors.primary} /> {t(b.zone as any) || b.zone}</Text> : null}
                {b.price ? <Text style={styles.cardPrice}>{b.price}</Text> : null}
                {b.description ? <Text style={styles.cardDesc} numberOfLines={3}>{b.description}</Text> : null}

                <View style={styles.actions}>
                  {b.whatsapp ? (
                    <TouchableOpacity
                      style={[styles.waBtn]}
                      onPress={(e) => { e.stopPropagation?.(); openExternal(b.whatsapp); }}
                      testID={`action-whatsapp-${b.id}`}
                    >
                      <Ionicons name="logo-whatsapp" size={18} color="#fff" />
                      <Text style={styles.waText}>{t("contactWa")}</Text>
                    </TouchableOpacity>
                  ) : null}
                  {!isTaxi && (
                    <View style={styles.iconRow}>
                      {b.instagram ? (
                        <TouchableOpacity style={[styles.iconBtn, { backgroundColor: "#FCE5EE" }]} onPress={() => openExternal(b.instagram)} testID={`action-instagram-${b.id}`}>
                          <Ionicons name="logo-instagram" size={18} color={colors.instagram} />
                        </TouchableOpacity>
                      ) : null}
                      {b.facebook ? (
                        <TouchableOpacity style={[styles.iconBtn, { backgroundColor: "#E5EDFB" }]} onPress={() => openExternal(b.facebook)} testID={`action-facebook-${b.id}`}>
                          <Ionicons name="logo-facebook" size={18} color={colors.facebook} />
                        </TouchableOpacity>
                      ) : null}
                      {b.maps ? (
                        <TouchableOpacity style={[styles.iconBtn, { backgroundColor: colors.sand, flexDirection: "row", paddingHorizontal: 14 }]} onPress={() => openExternal(b.maps)} testID={`action-maps-${b.id}`}>
                          <Ionicons name="navigate-outline" size={16} color={colors.text} />
                          <Text style={styles.mapsText}>{t("howToGet")}</Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          ))
        )}
        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: 16, gap: 18 },
  empty: { color: colors.muted, textAlign: "center", marginTop: 40 },
  card: { backgroundColor: colors.surface, borderRadius: radius.card, overflow: "hidden", marginBottom: 0, position: "relative" },
  featuredCard: { borderWidth: 2, borderColor: colors.featured },
  featuredTag: {
    position: "absolute", top: 12, left: 12, zIndex: 5,
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: colors.primary, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999,
  },
  featuredTagText: { color: "#fff", fontSize: 11, fontWeight: "700" },
  cardImg: { width: "100%", height: 180 },
  cardBody: { padding: 16, gap: 4 },
  cardName: { fontSize: 19, fontWeight: "700", color: colors.text },
  cardMeta: { fontSize: 13, color: colors.primary, fontWeight: "600" },
  cardZone: { fontSize: 12, color: colors.muted, marginTop: 2 },
  cardPrice: { fontSize: 14, fontWeight: "700", color: colors.accent, marginTop: 2 },
  cardDesc: { fontSize: 14, color: colors.muted, marginTop: 6, lineHeight: 20 },
  actions: { marginTop: 14, gap: 10 },
  waBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    backgroundColor: colors.whatsapp, paddingVertical: 12, paddingHorizontal: 18, borderRadius: 999,
  },
  waText: { color: "#fff", fontSize: 14, fontWeight: "700" },
  iconRow: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  iconBtn: { width: 44, height: 44, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  mapsText: { fontSize: 13, fontWeight: "600", color: colors.text, marginLeft: 6 },
});
