import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ActivityIndicator, KeyboardAvoidingView, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Header from "../../src/Header";
import { useAuth } from "../../src/auth";
import { useLang } from "../../src/i18n";
import { colors, radius, shadow } from "../../src/theme";

export default function AdminLogin() {
  const router = useRouter();
  const { t } = useLang();
  const { user, login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) router.replace("/admin");
  }, [user, router]);

  const onSubmit = async () => {
    setError(null);
    setLoading(true);
    try {
      await login(email.trim(), password);
      router.replace("/admin");
    } catch (e: any) {
      const detail = e?.response?.data?.detail;
      setError(typeof detail === "string" ? detail : t("invalidLogin"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <Header showBack title={t("admin")} />
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <View style={styles.wrap}>
          <View style={[styles.card, shadow.card]}>
            <View style={styles.iconRing}>
              <Ionicons name="lock-closed" size={28} color={colors.primary} />
            </View>
            <Text style={styles.title}>{t("login")}</Text>
            <Text style={styles.sub}>{t("adminPanel")}</Text>

            <Text style={styles.label}>{t("email")}</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="admin@holbox.app"
              placeholderTextColor={colors.muted}
              testID="login-email"
            />

            <Text style={styles.label}>{t("password")}</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="••••••••"
              placeholderTextColor={colors.muted}
              testID="login-password"
            />

            {error ? <Text style={styles.error} testID="login-error">{error}</Text> : null}

            <TouchableOpacity
              style={[styles.btn, loading && { opacity: 0.7 }]}
              onPress={onSubmit}
              disabled={loading}
              testID="login-submit"
            >
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>{t("login")}</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  wrap: { flex: 1, justifyContent: "center", padding: 20 },
  card: { backgroundColor: colors.surface, borderRadius: radius.card, padding: 24, gap: 8 },
  iconRing: { alignSelf: "center", width: 64, height: 64, borderRadius: 999, backgroundColor: colors.sand, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  title: { fontSize: 24, fontWeight: "800", color: colors.text, textAlign: "center" },
  sub: { fontSize: 13, color: colors.muted, textAlign: "center", marginBottom: 16 },
  label: { fontSize: 12, fontWeight: "700", color: colors.text, marginTop: 12, letterSpacing: 1 },
  input: { backgroundColor: colors.bg, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: colors.text, borderWidth: 1, borderColor: colors.border, marginTop: 6 },
  error: { color: "#D62828", fontSize: 13, marginTop: 12, textAlign: "center" },
  btn: { backgroundColor: colors.primary, borderRadius: 999, paddingVertical: 14, alignItems: "center", marginTop: 18 },
  btnText: { color: "#fff", fontSize: 15, fontWeight: "700" },
});
