import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, ImageBackground, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import Header from "../src/Header";
import { useLang } from "../src/i18n";
import { colors, radius, shadow } from "../src/theme";
import api from "../src/api";
import { Business } from "../src/utils";

const CATEGORY_DEFS: { key: string; icon: any; img: string }[] = [
  { key: "taxis", icon: "car-outline", img: "https://images.pexels.com/photos/24863470/pexels-photo-24863470.jpeg" },
  { key: "tours", icon: "boat-outline", img: "https://images.pexels.com/photos/23499239/pexels-photo-23499239.jpeg" },
  { key: "restaurants", icon: "restaurant-outline", img: "https://images.pexels.com/photos/18574186/pexels-photo-18574186.jpeg" },
  { key: "hotels", icon: "bed-outline", img: "https://images.pexels.com/photos/30169370/pexels-photo-30169370.jpeg" },
  { key: "shops", icon: "storefront-outline", img: "https://images.unsplash.com/photo-1607646868593-c50b8bb3143c" },
  { key: "professional", icon: "camera-outline", img: "https://images.pexels.com/photos/31234760/pexels-photo-31234760.jpeg" },
  { key: "beauty", icon: "sparkles-outline", img: "https://images.pexels.com/photos/31234760/pexels-photo-31234760.jpeg" },
  { key: "explore", icon: "compass-outline", img: "https://images.pexels.com/photos/31269410/pexels-photo-31269410.jpeg" },
];

export default function Home() {
  const router = useRouter();
  const { t } = useLang();
  const [featured, setFeatured] = useState<Business[] | null>(null);

  useEffect(() => {
    api.get<Business[]>("/businesses/featured").then((r) => setFeatured(r.data)).catch(() => setFeatured([]));
  }, []);

  const goCategory = (key: string) => {
    if (key === "explore") router.push("/explore");
    else router.push(`/category/${key}`);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <Header />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Banner */}
        <View style={styles.banner}>
          <ImageBackground
            source={{ uri: "https://images.pexels.com/photos/11481626/pexels-photo-11481626.jpeg" }}
            style={styles.bannerBg}
            imageStyle={{ borderRadius: radius.card }}
          >
            <View style={styles.bannerOverlay}>
              <Text style={styles.bannerSmall}>{t("welcome")}</Text>
              <Text style={styles.bannerTitle}>Holbox</Text>
              <Text style={styles.bannerTag}>{t("tagline")}</Text>
            </View>
          </ImageBackground>
        </View>

        {/* Featured */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t("featured")}</Text>
            <View style={styles.featuredBadge}>
              <Ionicons name="star" size={12} color={colors.primary} />
              <Text style={styles.featuredBadgeText}>Premium</Text>
            </View>
          </View>
          {featured === null ? (
            <ActivityIndicator color={colors.primary} style={{ marginVertical: 30 }} />
          ) : featured.length === 0 ? (
            <Text style={styles.empty}>{t("noItems")}</Text>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 14 }}>
              {featured.map((b) => (
                <TouchableOpacity
                  key={b.id}
                  style={[styles.featuredCard, shadow.featured]}
                  onPress={() => router.push(`/category/${b.category}`)}
                  testID={`featured-${b.id}`}
                >
                  <ImageBackground source={{ uri: b.image }} style={styles.featuredImg} imageStyle={{ borderRadius: radius.card }}>
                    <View style={styles.featuredGradient}>
                      <View style={styles.starPill}>
                        <Ionicons name="star" size={12} color="#fff" />
                        <Text style={styles.starPillText}>{t("featured")}</Text>
                      </View>
                      <View>
                        <Text style={styles.featuredName} numberOfLines={1}>{b.name}</Text>
                        <Text style={styles.featuredCat} numberOfLines={1}>{t(b.category as any) || b.category}</Text>
                      </View>
                    </View>
                  </ImageBackground>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>

        {/* Categories */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { paddingHorizontal: 16 }]}>{t("categories")}</Text>
          <View style={styles.grid}>
            {CATEGORY_DEFS.map((c) => (
              <TouchableOpacity
                key={c.key}
                style={[styles.catCard, shadow.card]}
                onPress={() => goCategory(c.key)}
                testID={`category-${c.key}`}
                activeOpacity={0.85}
              >
                <Image source={{ uri: c.img }} style={styles.catImg} />
                <View style={styles.catOverlay}>
                  <View style={styles.catIconWrap}>
                    <Ionicons name={c.icon} size={22} color="#fff" />
                  </View>
                  <Text style={styles.catLabel}>{t(c.key as any)}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingBottom: 24 },
  banner: { paddingHorizontal: 16, paddingTop: 16 },
  bannerBg: { height: 180, justifyContent: "flex-end", borderRadius: radius.card, overflow: "hidden" },
  bannerOverlay: {
    padding: 18, borderRadius: radius.card,
    backgroundColor: "rgba(0,0,0,0.25)",
    height: "100%", justifyContent: "flex-end",
  },
  bannerSmall: { color: "#fff", fontSize: 12, opacity: 0.9, letterSpacing: 2, textTransform: "uppercase" },
  bannerTitle: { color: "#fff", fontSize: 36, fontWeight: "800", marginTop: 4 },
  bannerTag: { color: "#fff", fontSize: 14, opacity: 0.95 },
  section: { marginTop: 24 },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, marginBottom: 12 },
  sectionTitle: { fontSize: 22, fontWeight: "700", color: colors.text },
  featuredBadge: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: colors.sand, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999,
  },
  featuredBadgeText: { fontSize: 11, fontWeight: "700", color: colors.text, letterSpacing: 1 },
  empty: { color: colors.muted, paddingHorizontal: 16, fontStyle: "italic" },
  featuredCard: {
    width: 240, height: 200, borderRadius: radius.card,
    backgroundColor: colors.surface,
    borderWidth: 2, borderColor: colors.featured,
  },
  featuredImg: { width: "100%", height: "100%" },
  featuredGradient: {
    flex: 1, padding: 14, borderRadius: radius.card,
    backgroundColor: "rgba(0,0,0,0.3)",
    justifyContent: "space-between",
  },
  starPill: {
    flexDirection: "row", alignItems: "center", gap: 4,
    alignSelf: "flex-start",
    backgroundColor: colors.primary,
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999,
  },
  starPillText: { color: "#fff", fontSize: 11, fontWeight: "700" },
  featuredName: { color: "#fff", fontSize: 18, fontWeight: "700" },
  featuredCat: { color: "#fff", fontSize: 13, opacity: 0.9 },
  grid: {
    flexDirection: "row", flexWrap: "wrap", paddingHorizontal: 12, marginTop: 4,
  },
  catCard: {
    width: "47%", margin: "1.5%", aspectRatio: 1,
    borderRadius: radius.card, overflow: "hidden",
    backgroundColor: colors.surface,
  },
  catImg: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  catOverlay: {
    flex: 1, padding: 14,
    backgroundColor: "rgba(3,4,94,0.35)",
    justifyContent: "space-between",
  },
  catIconWrap: {
    width: 40, height: 40, borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.25)",
    alignItems: "center", justifyContent: "center",
  },
  catLabel: { color: "#fff", fontSize: 17, fontWeight: "700" },
});
