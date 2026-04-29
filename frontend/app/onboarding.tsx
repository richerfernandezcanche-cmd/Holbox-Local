import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ImageBackground, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useLang } from "../src/i18n";
import { colors, radius } from "../src/theme";

const ONBOARD_KEY = "holbox_onboarded";

export async function markOnboarded() {
  if (Platform.OS === "web") localStorage.setItem(ONBOARD_KEY, "1");
  else await SecureStore.setItemAsync(ONBOARD_KEY, "1");
}

export async function isOnboarded(): Promise<boolean> {
  try {
    if (Platform.OS === "web") return localStorage.getItem(ONBOARD_KEY) === "1";
    return (await SecureStore.getItemAsync(ONBOARD_KEY)) === "1";
  } catch {
    return false;
  }
}

export default function Onboarding() {
  const router = useRouter();
  const { lang, setLang, t } = useLang();
  const [step, setStep] = useState(0);

  const slides = [
    { title: t("onboardWelcome"), sub: t("onboardSub1"), icon: "sunny" as const },
    { title: t("onboardSub2"), sub: t("explore"), icon: "compass" as const },
    { title: t("onboardSub3"), sub: t("contactWa"), icon: "chatbubbles" as const },
  ];

  const next = async () => {
    if (step < slides.length - 1) {
      setStep(step + 1);
    } else {
      await markOnboarded();
      router.replace("/");
    }
  };

  const skip = async () => {
    await markOnboarded();
    router.replace("/");
  };

  const s = slides[step];

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <ImageBackground
        source={{ uri: "https://images.pexels.com/photos/11481626/pexels-photo-11481626.jpeg" }}
        style={styles.bg}
        imageStyle={{ opacity: 0.55 }}
      >
        <View style={styles.overlay}>
          <View style={styles.top}>
            <View style={styles.langPicker}>
              <TouchableOpacity
                onPress={() => setLang("es")}
                style={[styles.langChip, lang === "es" && styles.langChipActive]}
                testID="onboard-lang-es"
              >
                <Text style={[styles.langText, lang === "es" && styles.langTextActive]}>ES</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setLang("en")}
                style={[styles.langChip, lang === "en" && styles.langChipActive]}
                testID="onboard-lang-en"
              >
                <Text style={[styles.langText, lang === "en" && styles.langTextActive]}>EN</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity onPress={skip} testID="onboard-skip">
              <Text style={styles.skip}>{t("skip")}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.center}>
            <View style={styles.iconRing}>
              <Ionicons name={s.icon} size={56} color="#fff" />
            </View>
            <Text style={styles.title}>{s.title}</Text>
            <Text style={styles.sub}>{s.sub}</Text>
          </View>

          <View style={styles.bottom}>
            <View style={styles.dots}>
              {slides.map((_, i) => (
                <View key={i} style={[styles.dot, i === step && styles.dotActive]} />
              ))}
            </View>
            <TouchableOpacity style={styles.cta} onPress={next} testID="onboard-next">
              <Text style={styles.ctaText}>{step === slides.length - 1 ? t("continue") : "→"}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ImageBackground>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.text },
  bg: { flex: 1 },
  overlay: { flex: 1, backgroundColor: "rgba(3,4,94,0.55)", padding: 24, justifyContent: "space-between" },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  langPicker: { flexDirection: "row", gap: 6, backgroundColor: "rgba(255,255,255,0.15)", padding: 4, borderRadius: 999 },
  langChip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999 },
  langChipActive: { backgroundColor: "#fff" },
  langText: { color: "#fff", fontSize: 13, fontWeight: "700" },
  langTextActive: { color: colors.text },
  skip: { color: "#fff", fontSize: 14, opacity: 0.85 },
  center: { alignItems: "center", gap: 18 },
  iconRing: { width: 120, height: 120, borderRadius: 999, backgroundColor: "rgba(0,180,216,0.6)", alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "rgba(255,255,255,0.4)" },
  title: { fontSize: 32, fontWeight: "800", color: "#fff", textAlign: "center", paddingHorizontal: 16 },
  sub: { fontSize: 16, color: "#fff", opacity: 0.9, textAlign: "center" },
  bottom: { gap: 24 },
  dots: { flexDirection: "row", justifyContent: "center", gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.4)" },
  dotActive: { backgroundColor: "#fff", width: 28 },
  cta: { backgroundColor: colors.primary, paddingVertical: 16, borderRadius: radius.button, alignItems: "center" },
  ctaText: { color: "#fff", fontSize: 16, fontWeight: "700" },
});
