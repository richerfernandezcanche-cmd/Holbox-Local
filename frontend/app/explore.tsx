import React from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ImageBackground } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import Header from "../src/Header";
import { useLang } from "../src/i18n";
import { colors, radius, shadow } from "../src/theme";

const ZONES = [
  { key: "chiquila", img: "https://images.pexels.com/photos/31269410/pexels-photo-31269410.jpeg" },
  { key: "solferino", img: "https://images.pexels.com/photos/23499239/pexels-photo-23499239.jpeg" },
  { key: "san_angel", img: "https://images.pexels.com/photos/18574186/pexels-photo-18574186.jpeg" },
  { key: "kantunilkin", img: "https://images.pexels.com/photos/30169370/pexels-photo-30169370.jpeg" },
];

export default function Explore() {
  const router = useRouter();
  const { t } = useLang();

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <Header showBack title={t("explore")} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.intro}>
          {t("explore")}
        </Text>
        {ZONES.map((z) => (
          <TouchableOpacity
            key={z.key}
            style={[styles.card, shadow.card]}
            onPress={() => router.push(`/zone/${z.key}`)}
            testID={`zone-${z.key}`}
            activeOpacity={0.85}
          >
            <ImageBackground source={{ uri: z.img }} style={styles.bg} imageStyle={{ borderRadius: radius.card }}>
              <View style={styles.overlay}>
                <View>
                  <Text style={styles.zoneName}>{t(z.key as any)}</Text>
                  <Text style={styles.zoneSub}>Holbox · México</Text>
                </View>
                <View style={styles.arrow}>
                  <Ionicons name="arrow-forward" size={20} color={colors.text} />
                </View>
              </View>
            </ImageBackground>
          </TouchableOpacity>
        ))}
        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: 16, gap: 16 },
  intro: { fontSize: 14, color: colors.muted, marginBottom: 4 },
  card: { borderRadius: radius.card, overflow: "hidden", height: 150, backgroundColor: colors.surface },
  bg: { flex: 1, justifyContent: "flex-end" },
  overlay: { flex: 1, padding: 18, backgroundColor: "rgba(0,0,0,0.35)", borderRadius: radius.card, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
  zoneName: { color: "#fff", fontSize: 24, fontWeight: "800" },
  zoneSub: { color: "#fff", fontSize: 13, opacity: 0.9 },
  arrow: { width: 44, height: 44, borderRadius: 999, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
});
