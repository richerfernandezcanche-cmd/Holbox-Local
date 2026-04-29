import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Image, Alert, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useFocusEffect } from "expo-router";
import Header from "../../src/Header";
import { useLang } from "../../src/i18n";
import { colors, radius, shadow } from "../../src/theme";
import api from "../../src/api";
import { Business } from "../../src/utils";
import { useAuth } from "../../src/auth";

export default function AdminHome() {
  const router = useRouter();
  const { t } = useLang();
  const { user, logout } = useAuth();
  const [items, setItems] = useState<Business[] | null>(null);

  const load = useCallback(async () => {
    if (user === null) return;
    try {
      const { data } = await api.get<Business[]>("/businesses");
      setItems(data);
    } catch {
      setItems([]);
    }
  }, [user]);

  useEffect(() => {
    if (user === null) {
      router.replace("/admin/login");
    }
  }, [user, router]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onDelete = (b: Business) => {
    const confirm = async () => {
      try {
        await api.delete(`/businesses/${b.id}`);
        await load();
      } catch (e: any) {
        Alert.alert("Error", e?.response?.data?.detail || "Failed to delete");
      }
    };
    if (Platform.OS === "web") {
      // eslint-disable-next-line no-alert
      if (window.confirm(t("deleteConfirm"))) confirm();
    } else {
      Alert.alert(t("deleteConfirm"), b.name, [
        { text: t("cancel"), style: "cancel" },
        { text: t("delete"), style: "destructive", onPress: confirm },
      ]);
    }
  };

  if (user === undefined) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator color={colors.primary} style={{ marginTop: 60 }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <Header showBack title={t("adminPanel")} />
      <View style={styles.topBar}>
        <View>
          <Text style={styles.hello}>Hola, {user?.name || "Admin"}</Text>
          <Text style={styles.email}>{user?.email}</Text>
        </View>
        <TouchableOpacity onPress={logout} style={styles.logoutBtn} testID="admin-logout">
          <Ionicons name="log-out-outline" size={18} color={colors.text} />
          <Text style={styles.logoutText}>{t("logout")}</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={[styles.addBtn, shadow.card]}
        onPress={() => router.push("/admin/edit")}
        testID="admin-add-business"
      >
        <Ionicons name="add-circle" size={22} color="#fff" />
        <Text style={styles.addText}>{t("addBusiness")}</Text>
      </TouchableOpacity>

      <ScrollView contentContainerStyle={styles.list}>
        {items === null ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} />
        ) : items.length === 0 ? (
          <Text style={styles.empty}>{t("noItems")}</Text>
        ) : (
          items.map((b) => (
            <View key={b.id} style={[styles.row, shadow.card]} testID={`admin-row-${b.id}`}>
              {b.image ? <Image source={{ uri: b.image }} style={styles.thumb} /> : <View style={[styles.thumb, { backgroundColor: colors.sand }]} />}
              <View style={{ flex: 1 }}>
                <Text style={styles.rowName}>{b.name}</Text>
                <Text style={styles.rowMeta}>{t(b.category as any) || b.category} · {t(b.zone as any) || b.zone}</Text>
                <View style={styles.statsRow}>
                  <View style={styles.statPill}>
                    <Ionicons name="heart" size={11} color={colors.instagram} />
                    <Text style={styles.statText}>{b.loves || 0}</Text>
                  </View>
                  {(b.clicks?.whatsapp || 0) > 0 && (
                    <View style={styles.statPill}>
                      <Ionicons name="logo-whatsapp" size={11} color={colors.whatsapp} />
                      <Text style={styles.statText}>{b.clicks?.whatsapp || 0}</Text>
                    </View>
                  )}
                  {(b.clicks?.maps || 0) > 0 && (
                    <View style={styles.statPill}>
                      <Ionicons name="navigate" size={11} color={colors.primary} />
                      <Text style={styles.statText}>{b.clicks?.maps || 0}</Text>
                    </View>
                  )}
                  {(b.clicks?.instagram || 0) > 0 && (
                    <View style={styles.statPill}>
                      <Ionicons name="logo-instagram" size={11} color={colors.instagram} />
                      <Text style={styles.statText}>{b.clicks?.instagram || 0}</Text>
                    </View>
                  )}
                </View>
                {b.featured ? (
                  <View style={styles.featTag}>
                    <Ionicons name="star" size={11} color={colors.primary} />
                    <Text style={styles.featTagText}>{t("featured")} #{b.order}</Text>
                  </View>
                ) : null}
              </View>
              <View style={styles.actions}>
                <TouchableOpacity
                  style={styles.actBtn}
                  onPress={() => router.push({ pathname: "/admin/edit", params: { id: b.id } })}
                  testID={`admin-edit-${b.id}`}
                >
                  <Ionicons name="create-outline" size={20} color={colors.text} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actBtn, { backgroundColor: "#FFE5E5" }]}
                  onPress={() => onDelete(b)}
                  testID={`admin-delete-${b.id}`}
                >
                  <Ionicons name="trash-outline" size={20} color="#D62828" />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  topBar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingTop: 12 },
  hello: { fontSize: 16, fontWeight: "700", color: colors.text },
  email: { fontSize: 12, color: colors.muted },
  logoutBtn: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.sand, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  logoutText: { color: colors.text, fontSize: 13, fontWeight: "600" },
  addBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginHorizontal: 16, marginTop: 14, marginBottom: 8, backgroundColor: colors.primary, paddingVertical: 14, borderRadius: 999 },
  addText: { color: "#fff", fontSize: 15, fontWeight: "700" },
  list: { padding: 16, gap: 12 },
  empty: { color: colors.muted, textAlign: "center", marginTop: 40 },
  row: { flexDirection: "row", alignItems: "center", padding: 10, gap: 12, backgroundColor: colors.surface, borderRadius: radius.card },
  thumb: { width: 60, height: 60, borderRadius: 14 },
  rowName: { fontSize: 15, fontWeight: "700", color: colors.text },
  rowMeta: { fontSize: 12, color: colors.muted, marginTop: 2 },
  featTag: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start", marginTop: 4, backgroundColor: colors.sand, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  featTagText: { fontSize: 10, fontWeight: "700", color: colors.text },
  statsRow: { flexDirection: "row", flexWrap: "wrap", gap: 4, marginTop: 4 },
  statPill: { flexDirection: "row", alignItems: "center", gap: 3, backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999 },
  statText: { fontSize: 10, fontWeight: "700", color: colors.text },
  actions: { flexDirection: "row", gap: 6 },
  actBtn: { width: 36, height: 36, borderRadius: 999, backgroundColor: colors.sand, alignItems: "center", justifyContent: "center" },
});
