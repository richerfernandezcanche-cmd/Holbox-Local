import React, { useEffect, useMemo, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, ImageBackground, ActivityIndicator, TextInput, Platform, NativeSyntheticEvent, TextInputKeyPressEventData } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import Header from "../src/Header";
import { useLang } from "../src/i18n";
import { colors, radius, shadow } from "../src/theme";
import api from "../src/api";
import { Business, openExternal } from "../src/utils";
import { isOnboarded } from "./onboarding";
import HeartButton from "../src/HeartButton";
import { getCache, setCache } from "../src/storage";
import { useTheme } from "../src/theme";

const REGISTER_WA = "https://wa.me/529987300652?text=Hola%2C%20quiero%20registrar%20mi%20negocio%20en%20la%20app%20Holbox";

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

const ZONE_KEYS = ["holbox", "chiquila", "solferino", "san_angel", "kantunilkin"];
const CAT_KEYS = ["taxis", "tours", "restaurants", "hotels", "shops", "professional", "beauty"];

export default function Home() {
  const router = useRouter();
  const { t } = useLang();
  const { colors: c } = useTheme();
  const [featured, setFeatured] = useState<Business[] | null>(null);
  const [all, setAll] = useState<Business[] | null>(null);
  const [search, setSearch] = useState("");
  const [activeCat, setActiveCat] = useState<string>("all");
  const [activeZone, setActiveZone] = useState<string>("all");
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    isOnboarded().then((done) => {
      if (!done) router.replace("/onboarding");
    });

    // Load with offline-first: hydrate from cache, refresh from network
    (async () => {
      const cachedFeatured = await getCache<Business[]>("featured");
      const cachedAll = await getCache<Business[]>("businesses");
      if (cachedFeatured) setFeatured(cachedFeatured);
      if (cachedAll) setAll(cachedAll);

      try {
        const [fRes, aRes] = await Promise.all([
          api.get<Business[]>("/businesses/featured"),
          api.get<Business[]>("/businesses"),
        ]);
        setFeatured(fRes.data);
        setAll(aRes.data);
        setOffline(false);
        setCache("featured", fRes.data);
        setCache("businesses", aRes.data);
      } catch {
        if (cachedFeatured || cachedAll) setOffline(true);
        else {
          setFeatured([]);
          setAll([]);
        }
      }
    })();
  }, [router]);

  const goCategory = (key: string) => {
    if (key === "explore") router.push("/explore");
    else router.push(`/category/${key}`);
  };

  const searchActive = !!search.trim() || activeCat !== "all" || activeZone !== "all";

  const filtered = useMemo(() => {
    if (!all) return [];
    const q = search.trim().toLowerCase();
    return all.filter((b) => {
      if (activeCat !== "all" && b.category !== activeCat) return false;
      if (activeZone !== "all" && b.zone !== activeZone) return false;
      if (!q) return true;
      const hay = `${b.name} ${b.description} ${b.type} ${b.category} ${b.zone}`.toLowerCase();
      return hay.includes(q);
    });
  }, [all, search, activeCat, activeZone]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.bg }]} edges={["top"]}>
      <Header />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {/* Search bar */}
        <View style={styles.searchRow}>
          <View style={[styles.searchWrap, shadow.card, { backgroundColor: c.surface, borderColor: c.border }]}>
            <Ionicons name="search" size={18} color={c.muted} />
            <TextInput
              style={[styles.searchInput, { color: c.text }]}
              placeholder={t("searchPlaceholder")}
              placeholderTextColor={c.muted}
              value={search}
              onChangeText={setSearch}
              returnKeyType="search"
              testID="home-search"
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch("")} testID="home-search-clear" hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Ionicons name="close-circle" size={18} color={c.muted} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Filter chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
          <FilterChip label={t("allCategories")} active={activeCat === "all"} onPress={() => setActiveCat("all")} testID="filter-cat-all" c={c} />
          {CAT_KEYS.map((cat) => (
            <FilterChip key={cat} label={t(cat as any)} active={activeCat === cat} onPress={() => setActiveCat(cat)} testID={`filter-cat-${cat}`} c={c} />
          ))}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
          <FilterChip label={`📍 ${t("allZones")}`} active={activeZone === "all"} onPress={() => setActiveZone("all")} testID="filter-zone-all" c={c} />
          {ZONE_KEYS.map((z) => (
            <FilterChip key={z} label={t(z as any)} active={activeZone === z} onPress={() => setActiveZone(z)} testID={`filter-zone-${z}`} c={c} />
          ))}
        </ScrollView>

        {offline && (
          <View style={styles.offlineBar} testID="offline-bar">
            <Ionicons name="cloud-offline-outline" size={14} color={colors.text} />
            <Text style={styles.offlineText}>{t("offlineNotice")}</Text>
          </View>
        )}

        {searchActive ? (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: c.text, paddingHorizontal: 16, marginBottom: 12 }]}>
              {filtered.length} {filtered.length === 1 ? "resultado" : "resultados"}
            </Text>
            <View style={{ paddingHorizontal: 16, gap: 12 }}>
              {filtered.length === 0 ? (
                <Text style={[styles.empty, { color: c.muted }]}>{t("noItems")}</Text>
              ) : (
                filtered.map((b) => <ResultCard key={b.id} biz={b} onPress={() => router.push(`/business/${b.id}`)} catLabel={t(b.category as any) || b.category} zoneLabel={t(b.zone as any) || b.zone} c={c} />)
              )}
            </View>
          </View>
        ) : (
          <>
            {/* Banner */}
            <View style={styles.banner}>
              <ImageBackground
                source={{ uri: "https://images.pexels.com/photos/11481626/pexels-photo-11481626.jpeg" }}
                style={styles.bannerBg}
                imageStyle={{ borderRadius: radius.card }}
              >
                <View style={styles.bannerOverlay}>
                  <View style={styles.bannerLogoWrap}>
                    <Image source={require("../assets/logo_holbox.png")} style={styles.bannerLogo} resizeMode="contain" />
                  </View>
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
                      onPress={() => router.push(`/business/${b.id}`)}
                      testID={`featured-${b.id}`}
                    >
                      <ImageBackground source={{ uri: b.image }} style={styles.featuredImg} imageStyle={{ borderRadius: radius.card }}>
                        <View style={styles.featuredGradient}>
                          <View style={styles.starPill}>
                            <Ionicons name="star" size={12} color="#fff" />
                            <Text style={styles.starPillText}>{t("featured")}</Text>
                          </View>
                          <View style={styles.featuredHeart}>
                            <HeartButton bizId={b.id} initialCount={b.loves || 0} size={18} />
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

            <View style={{ height: 24 }} />

            {/* Register your business */}
            <TouchableOpacity
              style={[styles.registerCard, shadow.featured]}
              onPress={() => openExternal(REGISTER_WA)}
              activeOpacity={0.9}
              testID="register-business-cta"
            >
              <View style={styles.registerIcon}>
                <Ionicons name="storefront" size={28} color="#fff" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.registerTitle}>{t("registerBusiness")}</Text>
                <Text style={styles.registerSub}>{t("registerSub")}</Text>
                <View style={styles.registerBtn}>
                  <Ionicons name="logo-whatsapp" size={14} color="#fff" />
                  <Text style={styles.registerBtnText}>{t("registerCta")}</Text>
                </View>
              </View>
            </TouchableOpacity>

            {/* Footer */}
            <View style={[styles.footer, { borderTopColor: c.border }]} testID="app-footer">
              <Text style={[styles.footerText, { color: c.muted }]}>{t("poweredBy")}</Text>
              <Text style={[styles.footerName, { color: c.text }]}>{t("poweredByName")}</Text>
            </View>
          </>
        )}

        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function FilterChip({ label, active, onPress, testID, c }: { label: string; active: boolean; onPress: () => void; testID?: string; c: any }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[
        styles.filterChip,
        { backgroundColor: c.surface, borderColor: c.border },
        active && { backgroundColor: c.primary, borderColor: c.primary },
      ]}
      testID={testID}
    >
      <Text style={[styles.filterChipText, { color: c.text }, active && styles.filterChipTextActive]} numberOfLines={1}>{label}</Text>
    </TouchableOpacity>
  );
}

function ResultCard({ biz, onPress, catLabel, zoneLabel, c }: { biz: Business; onPress: () => void; catLabel: string; zoneLabel: string; c: any }) {
  return (
    <TouchableOpacity style={[styles.resultCard, shadow.card, { backgroundColor: c.surface }]} onPress={onPress} testID={`result-${biz.id}`} activeOpacity={0.88}>
      {biz.image ? <Image source={{ uri: biz.image }} style={styles.resultImg} /> : <View style={[styles.resultImg, { backgroundColor: c.sand }]} />}
      <View style={{ flex: 1 }}>
        <Text style={[styles.resultName, { color: c.text }]} numberOfLines={1}>{biz.name}</Text>
        <Text style={[styles.resultCat, { color: c.primary }]} numberOfLines={1}>{catLabel}{biz.type ? ` · ${biz.type}` : ""}</Text>
        <Text style={[styles.resultZone, { color: c.muted }]} numberOfLines={1}>
          <Ionicons name="location-outline" size={11} color={c.primary} /> {zoneLabel}
        </Text>
      </View>
      <HeartButton bizId={biz.id} initialCount={biz.loves || 0} size={20} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingBottom: 24 },
  searchRow: { paddingHorizontal: 16, paddingTop: 12 },
  searchWrap: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: colors.surface, borderRadius: 999,
    paddingHorizontal: 14, paddingVertical: Platform.OS === "ios" ? 10 : 6,
    borderWidth: 1, borderColor: colors.border,
  },
  searchInput: { flex: 1, fontSize: 14, color: colors.text, paddingVertical: 6 },
  chipsRow: { paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, marginRight: 8 },
  filterChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterChipText: { fontSize: 13, color: colors.text, fontWeight: "600" },
  filterChipTextActive: { color: "#fff" },
  offlineBar: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "center", marginTop: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: colors.sand },
  offlineText: { fontSize: 12, color: colors.text },
  banner: { paddingHorizontal: 16, paddingTop: 12 },
  bannerBg: { height: 180, justifyContent: "flex-end", borderRadius: radius.card, overflow: "hidden" },
  bannerOverlay: { padding: 18, borderRadius: radius.card, backgroundColor: "rgba(0,0,0,0.25)", height: "100%", justifyContent: "flex-end" },
  bannerSmall: { color: "#fff", fontSize: 12, opacity: 0.9, letterSpacing: 2, textTransform: "uppercase" },
  bannerTitle: { color: "#fff", fontSize: 36, fontWeight: "800", marginTop: 4 },
  bannerTag: { color: "#fff", fontSize: 14, opacity: 0.95 },
  bannerLogoWrap: { position: "absolute", top: 14, right: 14, width: 64, height: 64, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.95)", alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "#fff" },
  bannerLogo: { width: 54, height: 54 },
  section: { marginTop: 20 },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, marginBottom: 12 },
  sectionTitle: { fontSize: 22, fontWeight: "700", color: colors.text },
  featuredBadge: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: colors.sand, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  featuredBadgeText: { fontSize: 11, fontWeight: "700", color: colors.text, letterSpacing: 1 },
  empty: { color: colors.muted, paddingHorizontal: 16, fontStyle: "italic" },
  featuredCard: { width: 240, height: 200, borderRadius: radius.card, backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.featured },
  featuredImg: { width: "100%", height: "100%" },
  featuredGradient: { flex: 1, padding: 14, borderRadius: radius.card, backgroundColor: "rgba(0,0,0,0.3)", justifyContent: "space-between" },
  starPill: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start", backgroundColor: colors.primary, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  starPillText: { color: "#fff", fontSize: 11, fontWeight: "700" },
  featuredHeart: { position: "absolute", top: 10, right: 10, backgroundColor: "rgba(255,255,255,0.9)", borderRadius: 999, paddingHorizontal: 4 },
  featuredName: { color: "#fff", fontSize: 18, fontWeight: "700" },
  featuredCat: { color: "#fff", fontSize: 13, opacity: 0.9 },
  grid: { flexDirection: "row", flexWrap: "wrap", paddingHorizontal: 12, marginTop: 4 },
  catCard: { width: "47%", margin: "1.5%", aspectRatio: 1, borderRadius: radius.card, overflow: "hidden", backgroundColor: colors.surface },
  catImg: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  catOverlay: { flex: 1, padding: 14, backgroundColor: "rgba(3,4,94,0.35)", justifyContent: "space-between" },
  catIconWrap: { width: 40, height: 40, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.25)", alignItems: "center", justifyContent: "center" },
  catLabel: { color: "#fff", fontSize: 17, fontWeight: "700" },
  registerCard: { flexDirection: "row", alignItems: "center", gap: 14, marginHorizontal: 16, padding: 18, backgroundColor: colors.text, borderRadius: radius.card },
  registerIcon: { width: 56, height: 56, borderRadius: 16, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  registerTitle: { color: "#fff", fontSize: 16, fontWeight: "700" },
  registerSub: { color: "#fff", fontSize: 12, opacity: 0.85, marginTop: 2 },
  registerBtn: { flexDirection: "row", alignItems: "center", gap: 5, alignSelf: "flex-start", marginTop: 8, backgroundColor: colors.whatsapp, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  registerBtnText: { color: "#fff", fontSize: 12, fontWeight: "700" },
  footer: { alignItems: "center", marginTop: 24, paddingTop: 18, borderTopWidth: 1, borderTopColor: colors.border, marginHorizontal: 16 },
  footerText: { fontSize: 11, color: colors.muted, letterSpacing: 1, textTransform: "uppercase" },
  footerName: { fontSize: 14, fontWeight: "700", color: colors.text, marginTop: 4 },
  resultCard: { flexDirection: "row", alignItems: "center", gap: 12, padding: 10, backgroundColor: colors.surface, borderRadius: radius.card },
  resultImg: { width: 64, height: 64, borderRadius: 16 },
  resultName: { fontSize: 15, fontWeight: "700", color: colors.text },
  resultCat: { fontSize: 12, color: colors.primary, fontWeight: "600", marginTop: 2 },
  resultZone: { fontSize: 11, color: colors.muted, marginTop: 2 },
});
