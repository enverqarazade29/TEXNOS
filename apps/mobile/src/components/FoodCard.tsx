import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme, fakeKcal } from "../theme";
import type { PopularItem } from "../api/client";
import { GRID_GAP, HORIZONTAL_PAD } from "../constants/layout";

type Props = {
  item: PopularItem;
  favorited?: boolean;
  onToggleFavorite?: () => void;
  onPress: () => void;
};

export function FoodCard({ item, favorited, onToggleFavorite, onPress }: Props) {
  const { width } = useWindowDimensions();
  const cardWidth = (width - HORIZONTAL_PAD * 2 - GRID_GAP) / 2;
  const kcal = fakeKcal(item.name);

  return (
    <Pressable
      style={[styles.card, theme.shadow.card, { width: cardWidth }]}
      onPress={onPress}
    >
      <View style={styles.imageWrap}>
        {item.imageUrl ? (
          <Image source={{ uri: item.imageUrl }} style={styles.image} />
        ) : (
          <View style={[styles.image, styles.ph]} />
        )}
        {onToggleFavorite ? (
          <Pressable style={styles.heart} onPress={onToggleFavorite} hitSlop={8}>
            <Ionicons name={favorited ? "heart" : "heart-outline"} size={18} color={favorited ? theme.colors.primary : "#fff"} />
          </Pressable>
        ) : null}
      </View>
      <Text style={styles.title} numberOfLines={2}>
        {item.name}
      </Text>
      <View style={styles.meta}>
        <View style={styles.kcal}>
          <Ionicons name="flame" size={14} color={theme.colors.primary} />
          <Text style={styles.kcalText}>{kcal} kkal</Text>
        </View>
        <View style={styles.price}>
          <Text style={styles.priceText}>{item.priceAzn} ₼</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: 10,
    marginBottom: GRID_GAP,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  imageWrap: { position: "relative", marginBottom: 10 },
  image: { width: "100%", height: 118, borderRadius: theme.radius.md },
  ph: { backgroundColor: theme.colors.bgSoft },
  heart: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(0,0,0,0.28)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontWeight: "700", fontSize: 14, color: theme.colors.text, minHeight: 38 },
  meta: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 6 },
  kcal: { flexDirection: "row", alignItems: "center", gap: 4, flex: 1 },
  kcalText: { fontSize: 11, color: theme.colors.textMuted, fontWeight: "600" },
  price: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: theme.radius.pill,
  },
  priceText: { color: "#fff", fontWeight: "800", fontSize: 12 },
});