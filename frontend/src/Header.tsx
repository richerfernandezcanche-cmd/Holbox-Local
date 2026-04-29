import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useLang } from "../src/i18n";
import { colors, useTheme } from "../src/theme";

export default function Header({ showBack = false, title }: { showBack?: boolean; title?: string }) {
  const router = useRouter();
  const { lang, setLang, t } = useLang();
  const { resolved, toggle } = useTheme();

  return (
    <View style={[styles.wrap, { backgroundColor: colors.surface, borderBottomColor: colors.border }]} testID="app-header">
      <View style={styles.left}>
        {showBack ? (
          <>
            <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn} testID="header-back">
              <Ionicons name="chevron-back" size={22} color={colors.text} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.replace("/")} style={styles.iconBtn} testID="header-home">
              <Ionicons name="home" size={20} color={colors.primary} />
            </TouchableOpacity>
          </>
        ) : (
          <TouchableOpacity onPress={() => router.push("/")} testID="header-logo">
            <View style={[styles.logoBadge, { borderColor: colors.primary }]}>
              <Image source={require("../assets/logo_holbox.png")} style={styles.logoImg} resizeMode="cover" />
            </View>
          </TouchableOpacity>
        )}
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          {title || t("appName")}
        </Text>
      </View>
      <View style={styles.right}>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={toggle}
          testID="theme-toggle"
        >
          <Ionicons name={resolved === "dark" ? "sunny" : "moon"} size={20} color={colors.text} />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => router.push("/favorites")}
          testID="header-favorites"
        >
          <Ionicons name="heart-outline" size={22} color={colors.text} />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.langBtn, { backgroundColor: colors.sand }]}
          onPress={() => setLang(lang === "es" ? "en" : "es")}
          testID="lang-toggle"
        >
          <Ionicons name="globe-outline" size={16} color={colors.text} />
          <Text style={[styles.langText, { color: colors.text }]}>{lang.toUpperCase()}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.push("/admin")} style={styles.iconBtn} testID="header-admin">
          <Ionicons name="person-circle-outline" size={24} color={colors.text} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.92)",
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  left: { flexDirection: "row", alignItems: "center", flex: 1 },
  right: { flexDirection: "row", alignItems: "center", gap: 6 },
  logoBadge: {
    width: 36, height: 36, borderRadius: 12, overflow: "hidden",
    borderWidth: 2, borderColor: colors.primary,
  },
  logoImg: { width: "100%", height: "100%" },
  title: {
    marginLeft: 10,
    fontSize: 20,
    fontWeight: "700",
    color: colors.text,
    flexShrink: 1,
  },
  iconBtn: { padding: 6, marginLeft: 4 },
  langBtn: {
    flexDirection: "row", alignItems: "center", gap: 4,
    paddingHorizontal: 10, paddingVertical: 6,
    backgroundColor: colors.sand, borderRadius: 999,
  },
  langText: { fontSize: 12, fontWeight: "700", color: colors.text },
});
