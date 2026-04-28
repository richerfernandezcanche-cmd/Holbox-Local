import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Image, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import Header from "../../src/Header";
import { useLang } from "../../src/i18n";
import { colors, radius, shadow } from "../../src/theme";
import api from "../../src/api";
import { Business, openExternal } from "../../src/utils";

export default function ZoneScreen() {
  const { name } = useLocalSearchParams<{ name: string }>();
  const { t } = useLang();
  const [items, setItems] = useState<Business[] | null>(null);

  useEffect(() => {
    api.get<Business[]>(`/businesses?zone=${name}`).then((r) => setItems(r.data)).catch(() => setItems([]));
  }, [name]);

  const title = t((name as any) || "explore");

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <Header showBack title={title} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {items === null ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
        ) : items.length === 0 ? (
          <Text style={styles.empty}>{t("noItems")}</Text>
        ) : (
          items.map((b) => (
            <View key={b.id} style={[styles.card, shadow.card]} testID={`zone-biz-${b.id}`}>
              {b.image ? <Image source={{ uri: b.image }} style={styles.img} /> : null}
              <View style={styles.body}>
                <Text style={styles.name}>{b.name}</Text>
                <Text style={styles.cat}>{t(b.category as any) || b.category}{b.type ? ` · ${b.type}` : ""}</Text>
                {b.description ? <Text style={styles.desc} numberOfLines={2}>{b.description}</Text> : null}
                <View style={styles.row}>
                  {b.whatsapp ? (
                    <TouchableOpacity style={[styles.icon, { backgroundColor: colors.whatsapp }]} onPress={() => openExternal(b.whatsapp)} testID={`zone-wa-${b.id}`}>
                      <Ionicons name="logo-whatsapp" size={18} color="#fff" />
                    </TouchableOpacity>
                  ) : null}
                  {b.maps ? (
                    <TouchableOpacity style={[styles.icon, { backgroundColor: colors.sand }]} onPress={() => openExternal(b.maps)} testID={`zone-maps-${b.id}`}>
                      <Ionicons name="navigate-outline" size={18} color={colors.text} />
                    </TouchableOpacity>
                  ) : null}
                </View>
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
  scroll: { padding: 16, gap: 14 },
  empty: { color: colors.muted, textAlign: "center", marginTop: 40 },
  card: { backgroundColor: colors.surface, borderRadius: radius.card, overflow: "hidden", flexDirection: "row" },
  img: { width: 110, height: "100%", minHeight: 130 },
  body: { flex: 1, padding: 14, gap: 4 },
  name: { fontSize: 16, fontWeight: "700", color: colors.text },
  cat: { fontSize: 12, color: colors.primary, fontWeight: "600" },
  desc: { fontSize: 13, color: colors.muted, marginTop: 4 },
  row: { flexDirection: "row", gap: 8, marginTop: 10 },
  icon: { width: 38, height: 38, borderRadius: 999, alignItems: "center", justifyContent: "center" },
});
