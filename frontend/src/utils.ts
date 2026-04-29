import { Linking, Platform } from "react-native";

export async function openExternal(url?: string) {
  if (!url) return;
  const u = url.trim();
  if (!u) return;
  try {
    if (Platform.OS === "web") {
      window.open(u, "_blank");
    } else {
      const supported = await Linking.canOpenURL(u);
      if (supported) await Linking.openURL(u);
      else await Linking.openURL(u); // try anyway
    }
  } catch (e) {
    console.warn("openExternal failed", e);
  }
}

export type Business = {
  id: string;
  name: string;
  description: string;
  category: string;
  image: string;
  images: string[];
  whatsapp: string;
  instagram: string;
  facebook: string;
  maps: string;
  zone: string;
  type: string;
  price: string;
  featured: boolean;
  order: number;
};
