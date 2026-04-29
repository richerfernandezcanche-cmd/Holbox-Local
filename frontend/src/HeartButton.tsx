import React, { useEffect, useRef, useState } from "react";
import { TouchableOpacity, Text, StyleSheet, View, Animated, Easing } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { hasLoved, markLoved, toggleFavorite, isFavorite } from "./storage";
import { colors } from "./theme";
import api from "./api";

type Props = {
  bizId: string;
  initialCount?: number;
  size?: number;
  withCount?: boolean;
  withFavorite?: boolean; // if true, a long press toggles favorite (or shows a separate favorite icon)
  testID?: string;
};

/**
 * HeartButton: animated heart that lets the user "love" a business once per device,
 * increments the public counter on the backend, and stores the business as a personal favorite.
 */
export default function HeartButton({ bizId, initialCount = 0, size = 22, withCount = true, testID }: Props) {
  const [count, setCount] = useState(initialCount);
  const [loved, setLoved] = useState(false);
  const [fav, setFav] = useState(false);
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    setCount(initialCount);
  }, [initialCount]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [hL, iF] = await Promise.all([hasLoved(bizId), isFavorite(bizId)]);
      if (!cancelled) {
        setLoved(hL);
        setFav(iF);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [bizId]);

  const animate = () => {
    scale.setValue(1);
    Animated.sequence([
      Animated.timing(scale, { toValue: 1.4, duration: 140, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();
  };

  const onPress = async () => {
    animate();
    // Toggle favorite (always)
    const nowFav = await toggleFavorite(bizId);
    setFav(nowFav);

    // If first time loving, increment the public counter
    if (!loved) {
      setLoved(true);
      setCount((c) => c + 1);
      await markLoved(bizId);
      try {
        const { data } = await api.post(`/businesses/${bizId}/love`);
        if (typeof data?.loves === "number") setCount(data.loves);
      } catch {
        // keep optimistic count
      }
    }
  };

  const isActive = loved || fav;
  return (
    <TouchableOpacity
      onPress={onPress}
      style={styles.btn}
      activeOpacity={0.75}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      testID={testID || `heart-${bizId}`}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <Ionicons
          name={isActive ? "heart" : "heart-outline"}
          size={size}
          color={isActive ? colors.instagram : colors.text}
        />
      </Animated.View>
      {withCount ? (
        <Text style={[styles.count, isActive && { color: colors.instagram }]} numberOfLines={1}>
          {formatCount(count)}
        </Text>
      ) : null}
    </TouchableOpacity>
  );
}

function formatCount(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k`;
  return String(n);
}

const styles = StyleSheet.create({
  btn: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 6, paddingVertical: 4 },
  count: { fontSize: 12, color: colors.text, fontWeight: "700", minWidth: 12 },
});
