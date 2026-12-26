import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { Restaurant } from "../api/client";
import { theme } from "../theme";

type Props = {
  restaurant: Restaurant;
  onPress: () => void;
};

export function RestaurantCard({ restaurant, onPress }: Props) {
  const rating = restaurant.rating?.average;

  return (
    <Pressable style={[styles.card, theme.shadow.card]} onPress={onPress}>
      {restaurant.imageUrl ? (
        <Image source={{ uri: restaurant.imageUrl }} style={styles.image} />
      ) : (
        <View style={[styles.image, styles.ph]} />
      )}
      <View style={styles.body}>
        <View style={styles.top}>
          <Text style={styles.name} numberOfLines={1}>
            {restaurant.name}
          </Text>
          {rating != null ? (
            <View style={styles.rating}>
              <Ionicons name="star" size={14} color={theme.colors.star} />
              <Text style={styles.ratingText}>{rating}</Text>
            </View>
          ) : null}
        </View>
        {restaurant.description ? (
          <Text style={styles.desc} numberOfLines={2}>
            {restaurant.description}
          </Text>
        ) : null}
        <View style={styles.metaRow}>
          <Text style={styles.meta}>25–35 dəq</Text>
          <Text style={styles.dot}>·</Text>
          <Text style={styles.meta}>2 ₼ çatdırılma</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 280,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    marginRight: 14,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  image: { width: "100%", height: 150 },
  ph: { backgroundColor: theme.colors.bgSoft },
  body: { padding: 14 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  name: { flex: 1, fontSize: 17, fontWeight: "800", color: theme.colors.text },
  rating: { flexDirection: "row", alignItems: "center", gap: 4 },
  ratingText: { fontWeight: "700", fontSize: 13 },
  desc: { marginTop: 6, color: theme.colors.textMuted, fontSize: 13, lineHeight: 18 },
  metaRow: { flexDirection: "row", alignItems: "center", marginTop: 10, gap: 6 },
  meta: { color: theme.colors.success, fontWeight: "600", fontSize: 12 },
  dot: { color: theme.colors.textMuted },
});