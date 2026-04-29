import { Linking, Platform } from "react-native";
import api from "./api";

export async function openExternal(url?: string, trackBizId?: string, action?: "whatsapp" | "instagram" | "facebook" | "maps") {
  if (!url) return;
  const u = url.trim();
  if (!u) return;
  // Fire-and-forget click tracking (don't block link)
  if (trackBizId && action) {
    api.post(`/businesses/${trackBizId}/click`, { action }).catch(() => {});
  }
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
  loves?: number;
  clicks?: { whatsapp?: number; instagram?: number; facebook?: number; maps?: number };
  hours?: { [day: string]: string };
};
