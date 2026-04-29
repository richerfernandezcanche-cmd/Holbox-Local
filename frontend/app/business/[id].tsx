import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, ActivityIndicator, Dimensions, Share, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import Header from "../../src/Header";
import { useLang } from "../../src/i18n";
import { colors, radius, shadow } from "../../src/theme";
import api from "../../src/api";
import { Business, openExternal } from "../../src/utils";
import HeartButton from "../../src/HeartButton";
import { isOpenNow, formatHours, DAY_KEYS } from "../../src/hours";

function getPublicBaseUrl(): string {
  const envUrl = (process.env.EXPO_PUBLIC_BACKEND_URL || "").replace(/\/api\/?$/, "");
  if (envUrl) return envUrl;
  // On web, use the current origin so links always match the deployed domain
  if (Platform.OS === "web" && typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }
  return "";
}

async function shareBusiness(b: Business, t: (k: any) => string) {
  const url = `${getPublicBaseUrl()}/business/${b.id}`;
  const message = `${b.name} en Holbox\n${b.description ? b.description + "\n" : ""}${url}`;
  try {
    if (Platform.OS === "web") {
      const navAny: any = typeof navigator !== "undefined" ? navigator : null;
      if (navAny?.share) {
        await navAny.share({ title: b.name, text: message, url });
      } else if (navAny?.clipboard?.writeText) {
        await navAny.clipboard.writeText(url);
        if (typeof window !== "undefined") window.alert(t("linkCopied"));
      } else {
        if (typeof window !== "undefined") window.prompt(t("copyLink"), url);
      }
    } else {
      await Share.share({ title: b.name, message, url });
    }
  } catch (e) {
    console.warn("share failed", e);
  }
}

const { width } = Dimensions.get("window");

export default function BusinessDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useLang();
  const [b, setB] = useState<Business | null>(null);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    api.get<Business>(`/businesses/${id}`).then((r) => setB(r.data)).catch(() => setB(null));
  }, [id]);

  if (!b) {
    return (
      <SafeAreaView style={styles.safe}>
        <Header showBack />
        <ActivityIndicator color={colors.primary} style={{ marginTop: 60 }} />
      </SafeAreaView>
    );
  }

  const isTaxi = b.category === "taxis";
  const gallery = [b.image, ...(b.images || [])].filter(Boolean);
  const cardWidth = Math.min(width, 480) - 32;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <Header showBack title={b.name} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {gallery.length > 0 && (
          <View>
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => setIdx(Math.round(e.nativeEvent.contentOffset.x / cardWidth))}
              testID="detail-gallery"
            >
              {gallery.map((src, i) => (
                <Image key={i} source={{ uri: src }} style={[styles.img, { width: cardWidth }]} />
              ))}
            </ScrollView>
            {gallery.length > 1 && (
              <View style={styles.dots}>
                {gallery.map((_, i) => (
                  <View key={i} style={[styles.dot, idx === i && styles.dotActive]} />
                ))}
              </View>
            )}
          </View>
        )}

        <View style={styles.body}>
          {b.featured ? (
            <View style={styles.featTag}>
              <Ionicons name="star" size={12} color="#fff" />
              <Text style={styles.featTagText}>{t("featured")}</Text>
            </View>
          ) : null}
          <Text style={styles.name}>{b.name}</Text>
          <Text style={styles.cat}>{t(b.category as any) || b.category}{b.type ? ` · ${b.type}` : ""}</Text>
          <Text style={styles.zone}>
            <Ionicons name="location-outline" size={13} color={colors.primary} /> {t(b.zone as any) || b.zone}
          </Text>
          {b.price ? <Text style={styles.price}>{b.price}</Text> : null}

          {/* Love + share row */}
          <View style={styles.engageRow}>
            <View style={styles.heartWrap}>
              <HeartButton bizId={b.id} initialCount={b.loves || 0} size={26} testID="detail-heart" />
              <Text style={styles.heartLabel}>{t("loved")}</Text>
            </View>
            <TouchableOpacity style={styles.shareBtn} onPress={() => shareBusiness(b, t)} testID="detail-share" activeOpacity={0.85}>
              <Ionicons name="share-social" size={16} color={colors.text} />
              <Text style={styles.shareText}>{t("share")}</Text>
            </TouchableOpacity>
            {b.hours && Object.keys(b.hours).length > 0 ? (
              (() => {
                const status = isOpenNow(b.hours);
                return (
                  <View style={[styles.openBadge, { backgroundColor: status.open ? colors.open : colors.closed }]} testID="detail-open-badge">
                    <Ionicons name={status.open ? "checkmark-circle" : "time"} size={14} color="#fff" />
                    <Text style={styles.openText}>{status.open ? t("openNow") : t("closedNow")}</Text>
                    {status.open && status.closesAt ? <Text style={styles.openSub}>· {t("closesAt")} {status.closesAt}</Text> : null}
                    {!status.open && status.opensAt ? <Text style={styles.openSub}>· {t("opensAt")} {status.opensAt}</Text> : null}
                  </View>
                );
              })()
            ) : null}
          </View>

          {b.description ? <Text style={styles.desc}>{b.description}</Text> : null}

          {b.hours && Object.keys(b.hours).length > 0 ? (
            <>
              <Text style={styles.section}>{t("hours")}</Text>
              <View style={styles.hoursTable}>
                {DAY_KEYS.map((d) => {
                  const v = b.hours?.[d];
                  return (
                    <View key={d} style={styles.hoursTableRow}>
                      <Text style={styles.hoursTableDay}>{t(d as any)}</Text>
                      <Text style={[styles.hoursTableVal, (v || "").toLowerCase() === "closed" && { color: colors.closed }]}>
                        {formatHours(v, t("closedNow"), "—")}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </>
          ) : null}

          <Text style={styles.section}>{t("contact")}</Text>
          <View style={styles.actions}>
            {b.whatsapp ? (
              <TouchableOpacity style={styles.waBtn} onPress={() => openExternal(b.whatsapp, b.id, "whatsapp")} testID="detail-wa">
                <Ionicons name="logo-whatsapp" size={20} color="#fff" />
                <Text style={styles.waText}>{t("contactWa")}</Text>
              </TouchableOpacity>
            ) : null}
            {!isTaxi && (
              <View style={styles.iconRow}>
                {b.instagram ? (
                  <TouchableOpacity style={[styles.iconBtn, { backgroundColor: "#FCE5EE" }]} onPress={() => openExternal(b.instagram, b.id, "instagram")} testID="detail-ig">
                    <Ionicons name="logo-instagram" size={20} color={colors.instagram} />
                  </TouchableOpacity>
                ) : null}
                {b.facebook ? (
                  <TouchableOpacity style={[styles.iconBtn, { backgroundColor: "#E5EDFB" }]} onPress={() => openExternal(b.facebook, b.id, "facebook")} testID="detail-fb">
                    <Ionicons name="logo-facebook" size={20} color={colors.facebook} />
                  </TouchableOpacity>
                ) : null}
                {b.maps ? (
                  <TouchableOpacity style={[styles.mapsBtn, shadow.card]} onPress={() => openExternal(b.maps, b.id, "maps")} testID="detail-maps">
                    <Ionicons name="navigate-outline" size={18} color={colors.text} />
                    <Text style={styles.mapsText}>{t("howToGet")}</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            )}
          </View>
        </View>
        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: 16 },
  img: { height: 240, borderRadius: radius.card, marginRight: 0 },
  dots: { flexDirection: "row", justifyContent: "center", gap: 6, marginTop: 10 },
  dot: { width: 8, height: 8, borderRadius: 999, backgroundColor: colors.border },
  dotActive: { backgroundColor: colors.primary, width: 22 },
  body: { marginTop: 18, gap: 6 },
  featTag: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start", backgroundColor: colors.primary, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, marginBottom: 6 },
  featTagText: { color: "#fff", fontSize: 11, fontWeight: "700" },
  name: { fontSize: 26, fontWeight: "800", color: colors.text },
  cat: { fontSize: 14, color: colors.primary, fontWeight: "700" },
  zone: { fontSize: 13, color: colors.muted, marginTop: 4 },
  price: { fontSize: 17, fontWeight: "700", color: colors.accent, marginTop: 8 },
  desc: { fontSize: 15, color: colors.muted, lineHeight: 22, marginTop: 12 },
  section: { fontSize: 12, fontWeight: "700", color: colors.text, letterSpacing: 1, marginTop: 24, marginBottom: 8 },
  actions: { gap: 12 },
  waBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: colors.whatsapp, paddingVertical: 14, borderRadius: 999 },
  waText: { color: "#fff", fontSize: 15, fontWeight: "700" },
  iconRow: { flexDirection: "row", gap: 10, flexWrap: "wrap", alignItems: "center" },
  iconBtn: { width: 48, height: 48, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  mapsBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 999, backgroundColor: colors.sand },
  mapsText: { fontSize: 14, fontWeight: "700", color: colors.text },
  engageRow: { flexDirection: "row", alignItems: "center", marginTop: 12, flexWrap: "wrap", gap: 8 },
  heartWrap: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.sand, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  heartLabel: { fontSize: 13, color: colors.text, fontWeight: "600" },
  openBadge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  openText: { color: "#fff", fontSize: 13, fontWeight: "700" },
  openSub: { color: "#fff", fontSize: 11, opacity: 0.95 },
  hoursTable: { marginTop: 6, backgroundColor: colors.surface, borderRadius: 16, padding: 12, borderWidth: 1, borderColor: colors.border },
  hoursTableRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 6 },
  hoursTableDay: { fontSize: 13, fontWeight: "700", color: colors.text },
  hoursTableVal: { fontSize: 13, color: colors.muted },
  shareBtn: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.sand, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  shareText: { fontSize: 13, color: colors.text, fontWeight: "700" },
});
