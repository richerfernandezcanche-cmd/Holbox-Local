import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Image, ActivityIndicator, Alert, Switch, KeyboardAvoidingView, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import Header from "../../src/Header";
import { useLang } from "../../src/i18n";
import { useAuth } from "../../src/auth";
import { colors, radius, shadow } from "../../src/theme";
import api from "../../src/api";
import { Business } from "../../src/utils";

const CATEGORIES = ["taxis", "tours", "restaurants", "hotels", "shops", "professional", "beauty"];
const ZONES = ["holbox", "chiquila", "solferino", "san_angel", "kantunilkin"];
const DAYS: { key: string; label: string }[] = [
  { key: "mon", label: "mon" },
  { key: "tue", label: "tue" },
  { key: "wed", label: "wed" },
  { key: "thu", label: "thu" },
  { key: "fri", label: "fri" },
  { key: "sat", label: "sat" },
  { key: "sun", label: "sun" },
];

type Form = Omit<Business, "id">;

const empty: Form = {
  name: "", description: "", category: "tours", image: "", images: [],
  whatsapp: "", instagram: "", facebook: "", maps: "",
  zone: "holbox", type: "", price: "", featured: false, order: 0,
  hours: {},
};

export default function AdminEdit() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t } = useLang();
  const { user } = useAuth();
  const [form, setForm] = useState<Form>(empty);
  const [loading, setLoading] = useState(!!id);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user === null) router.replace("/admin/login");
  }, [user, router]);

  useEffect(() => {
    if (!id) return;
    api.get<Business>(`/businesses/${id}`)
      .then((r) => setForm(r.data))
      .catch(() => Alert.alert("Error", "Failed to load"))
      .finally(() => setLoading(false));
  }, [id]);

  const setField = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  const pickImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Permission needed", "Necesitamos acceso a tu galería");
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.6,
      base64: true,
      allowsEditing: true,
      aspect: [4, 3],
    });
    if (!res.canceled && res.assets?.[0]) {
      const a = res.assets[0];
      const uri = a.base64 ? `data:image/jpeg;base64,${a.base64}` : a.uri;
      setField("image", uri);
    }
  };

  const pickMoreImages = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Permission needed", "Necesitamos acceso a tu galería");
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.6,
      base64: true,
      allowsMultipleSelection: true,
      selectionLimit: 6,
    });
    if (!res.canceled && res.assets?.length) {
      const uris = res.assets.map((a) =>
        a.base64 ? `data:image/jpeg;base64,${a.base64}` : a.uri,
      );
      setField("images", [...(form.images || []), ...uris].slice(0, 8));
    }
  };

  const removeGalleryImage = (i: number) => {
    const next = [...(form.images || [])];
    next.splice(i, 1);
    setField("images", next);
  };

  const onSave = async () => {
    if (!form.name.trim()) {
      Alert.alert("Error", "Name is required");
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form, order: Number(form.order) || 0 };
      if (id) await api.put(`/businesses/${id}`, payload);
      else await api.post("/businesses", payload);
      router.back();
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data?.detail || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator color={colors.primary} style={{ marginTop: 60 }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <Header showBack title={id ? t("editBusiness") : t("addBusiness")} />
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* Image */}
          <TouchableOpacity onPress={pickImage} style={[styles.imagePicker, shadow.card]} testID="admin-pick-image">
            {form.image ? (
              <Image source={{ uri: form.image }} style={styles.imagePreview} />
            ) : (
              <View style={styles.imageEmpty}>
                <Ionicons name="image-outline" size={36} color={colors.muted} />
                <Text style={styles.imageHint}>{t("pickImage")}</Text>
              </View>
            )}
            <View style={styles.imageBadge}>
              <Ionicons name="camera" size={16} color="#fff" />
            </View>
          </TouchableOpacity>

          {/* Multi-image gallery */}
          <Text style={styles.label}>{t("gallery")}</Text>
          <Text style={styles.hint}>{t("addPhotos")} (máx. 8)</Text>
          <View style={styles.galleryRow}>
            {(form.images || []).map((src, i) => (
              <View key={i} style={styles.galleryItem}>
                <Image source={{ uri: src }} style={styles.galleryImg} />
                <TouchableOpacity
                  style={styles.galleryRemove}
                  onPress={() => removeGalleryImage(i)}
                  testID={`gallery-remove-${i}`}
                >
                  <Ionicons name="close" size={14} color="#fff" />
                </TouchableOpacity>
              </View>
            ))}
            {(form.images || []).length < 8 && (
              <TouchableOpacity style={styles.galleryAdd} onPress={pickMoreImages} testID="gallery-add">
                <Ionicons name="add" size={28} color={colors.primary} />
              </TouchableOpacity>
            )}
          </View>

          <Field label={t("name")} value={form.name} onChange={(v) => setField("name", v)} testID="form-name" />
          <Field label={t("description")} value={form.description} onChange={(v) => setField("description", v)} multiline testID="form-description" />

          {/* Category chips */}
          <Text style={styles.label}>{t("category")}</Text>
          <View style={styles.chips}>
            {CATEGORIES.map((c) => (
              <TouchableOpacity
                key={c}
                onPress={() => setField("category", c)}
                style={[styles.chip, form.category === c && styles.chipActive]}
                testID={`form-cat-${c}`}
              >
                <Text style={[styles.chipText, form.category === c && styles.chipTextActive]}>{t(c as any)}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Zone chips */}
          <Text style={styles.label}>{t("zone")}</Text>
          <View style={styles.chips}>
            {ZONES.map((z) => (
              <TouchableOpacity
                key={z}
                onPress={() => setField("zone", z)}
                style={[styles.chip, form.zone === z && styles.chipActive]}
                testID={`form-zone-${z}`}
              >
                <Text style={[styles.chipText, form.zone === z && styles.chipTextActive]}>{t(z as any)}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Field label={t("type")} value={form.type} onChange={(v) => setField("type", v)} testID="form-type" />
          <Field label={t("price")} value={form.price} onChange={(v) => setField("price", v)} testID="form-price" />

          <Field label="WhatsApp URL" value={form.whatsapp} onChange={(v) => setField("whatsapp", v)} placeholder="https://wa.me/52..." testID="form-whatsapp" />
          <Field label="Instagram URL" value={form.instagram} onChange={(v) => setField("instagram", v)} placeholder="https://instagram.com/..." testID="form-instagram" />
          <Field label="Facebook URL" value={form.facebook} onChange={(v) => setField("facebook", v)} placeholder="https://facebook.com/..." testID="form-facebook" />
          <Field label="Maps URL" value={form.maps} onChange={(v) => setField("maps", v)} placeholder="https://maps.google.com/?q=..." testID="form-maps" />

          {/* Hours editor */}
          <Text style={[styles.label, { marginTop: 18 }]}>{t("hours")}</Text>
          <Text style={styles.hint}>{t("hoursHint")}</Text>
          {DAYS.map((d) => (
            <View key={d.key} style={styles.hoursRow}>
              <Text style={styles.hoursDay}>{t(d.label as any)}</Text>
              <TextInput
                style={[styles.input, { flex: 1, marginTop: 0 }]}
                value={(form.hours && form.hours[d.key]) || ""}
                onChangeText={(v) => setField("hours", { ...(form.hours || {}), [d.key]: v })}
                placeholder="09:00-22:00"
                placeholderTextColor={colors.muted}
                autoCapitalize="none"
                testID={`form-hours-${d.key}`}
              />
            </View>
          ))}

          {/* Featured + order */}
          <View style={styles.featuredRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>{t("featuredFlag")}</Text>
              <Text style={styles.hint}>Mostrar en sección destacados</Text>
            </View>
            <Switch
              value={form.featured}
              onValueChange={(v) => setField("featured", v)}
              trackColor={{ true: colors.primary, false: "#ccc" }}
              testID="form-featured"
            />
          </View>

          {form.featured ? (
            <Field
              label={t("order")}
              value={String(form.order)}
              onChange={(v) => setField("order", parseInt(v.replace(/[^0-9]/g, "") || "0", 10))}
              keyboardType="numeric"
              testID="form-order"
            />
          ) : null}

          <TouchableOpacity style={styles.saveBtn} onPress={onSave} disabled={saving} testID="form-save">
            {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveText}>{t("save")}</Text>}
          </TouchableOpacity>
          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Field({
  label, value, onChange, placeholder, multiline, keyboardType, testID,
}: {
  label: string; value: string; onChange: (v: string) => void;
  placeholder?: string; multiline?: boolean; keyboardType?: any; testID?: string;
}) {
  return (
    <View style={{ marginTop: 12 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, multiline && { minHeight: 80, textAlignVertical: "top" }]}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        multiline={multiline}
        keyboardType={keyboardType}
        testID={testID}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: 16, paddingBottom: 60 },
  imagePicker: { height: 180, borderRadius: radius.card, backgroundColor: colors.surface, overflow: "hidden", justifyContent: "center", alignItems: "center", position: "relative" },
  imagePreview: { width: "100%", height: "100%" },
  imageEmpty: { alignItems: "center", gap: 6 },
  imageHint: { color: colors.muted, fontSize: 13 },
  imageBadge: { position: "absolute", right: 12, bottom: 12, backgroundColor: colors.primary, width: 40, height: 40, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  label: { fontSize: 12, fontWeight: "700", color: colors.text, letterSpacing: 1, marginBottom: 6, marginTop: 12 },
  hint: { fontSize: 11, color: colors.muted, marginBottom: 6 },
  input: { backgroundColor: colors.surface, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: colors.text, borderWidth: 1, borderColor: colors.border },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 13, color: colors.text },
  chipTextActive: { color: "#fff", fontWeight: "700" },
  featuredRow: { flexDirection: "row", alignItems: "center", marginTop: 16, padding: 14, backgroundColor: colors.surface, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border },
  saveBtn: { backgroundColor: colors.primary, borderRadius: 999, paddingVertical: 14, alignItems: "center", marginTop: 24 },
  saveText: { color: "#fff", fontSize: 15, fontWeight: "700" },
  galleryRow: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 6 },
  galleryItem: { position: "relative" },
  galleryImg: { width: 80, height: 80, borderRadius: 14 },
  galleryRemove: { position: "absolute", top: -6, right: -6, width: 22, height: 22, borderRadius: 999, backgroundColor: "#D62828", alignItems: "center", justifyContent: "center" },
  galleryAdd: { width: 80, height: 80, borderRadius: 14, borderWidth: 2, borderStyle: "dashed", borderColor: colors.primary, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface },
  hoursRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 8 },
  hoursDay: { width: 44, fontSize: 13, fontWeight: "700", color: colors.text },
});
