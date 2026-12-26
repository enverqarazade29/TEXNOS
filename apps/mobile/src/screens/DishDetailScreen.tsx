import { useEffect, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import type { RootStackParamList } from "../navigation/types";
import { useCart } from "../context/CartContext";
import { useFavorites } from "../context/FavoritesContext";
import { theme, fakeKcal } from "../theme";

type Props = NativeStackScreenProps<RootStackParamList, "DishDetail">;

export function DishDetailScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const { restaurantId, restaurantName, item, rating } = route.params;
  const { setRestaurant, addItem, lineList } = useCart();
  const { isFavorite, toggle } = useFavorites();
  const [qty, setQty] = useState(1);

  useEffect(() => {
    setRestaurant(restaurantId, restaurantName);
  }, [restaurantId, restaurantName, setRestaurant]);

  const inCart = lineList.find((l) => l.item.id === item.id)?.quantity ?? 0;
  const kcal = fakeKcal(item.name);

  function addToCart() {
    for (let i = 0; i < qty; i++) addItem(item);
    navigation.navigate("MainTabs", { screen: "Cart" });
  }

  return (
    <View style={styles.wrap}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
        <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
          <Pressable style={styles.roundBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={22} color={theme.colors.text} />
          </Pressable>
          <Pressable style={styles.roundBtn} onPress={() => toggle(item.id)}>
            <Ionicons
              name={isFavorite(item.id) ? "heart" : "heart-outline"}
              size={22}
              color={isFavorite(item.id) ? theme.colors.primary : theme.colors.text}
            />
          </Pressable>
        </View>

        <View style={styles.heroImage}>
          {item.imageUrl ? (
            <Image source={{ uri: item.imageUrl }} style={styles.dishImg} />
          ) : (
            <View style={[styles.dishImg, styles.ph]} />
          )}
        </View>

        <View style={[styles.card, theme.shadow.card]}>
          <View style={styles.restRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.dishName}>{item.name}</Text>
              <Text style={styles.restName}>{restaurantName} · Yerli mətbəx</Text>
            </View>
            <Pressable
              style={styles.viewRest}
              onPress={() => navigation.navigate("Menu", { restaurantId, name: restaurantName })}
            >
              <Text style={styles.viewRestText}>Menyu</Text>
            </Pressable>
          </View>

          <View style={styles.stats}>
            <StatBox icon="flame" label={`${kcal} kkal`} active />
            <StatBox icon="star" label={rating != null ? `${rating}` : "4.8"} />
            <StatBox icon="time-outline" label="25–30 dəq" />
            <StatBox icon="chatbubble-outline" label="2.3k" />
          </View>

          <Text style={styles.descTitle}>Təsvir</Text>
          <Text style={styles.desc}>
            {item.description ??
              "Təzə məhsullarla hazırlanır. İmişli üzrə ən sevilən seçimlərdən biri — TEXFOOD ilə birbaşa çatdırılır."}
          </Text>
          {inCart > 0 ? (
            <Text style={styles.inCart}>Səbətdə artıq {inCart} ədəd var</Text>
          ) : null}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <View style={styles.qty}>
          <Pressable style={styles.qtyBtn} onPress={() => setQty((q) => Math.max(1, q - 1))}>
            <Ionicons name="remove" size={20} color={theme.colors.text} />
          </Pressable>
          <Text style={styles.qtyNum}>{qty}</Text>
          <Pressable style={styles.qtyBtn} onPress={() => setQty((q) => q + 1)}>
            <Ionicons name="add" size={20} color={theme.colors.text} />
          </Pressable>
        </View>
        <Pressable style={[styles.addBtn, theme.shadow.soft]} onPress={addToCart}>
          <Text style={styles.addText}>Səbətə əlavə et · {(Number(item.priceAzn) * qty).toFixed(2)} ₼</Text>
        </Pressable>
      </View>
    </View>
  );
}

function StatBox({
  icon,
  label,
  active,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  active?: boolean;
}) {
  return (
    <View style={[styles.stat, active && styles.statActive]}>
      <Ionicons name={icon} size={20} color={active ? "#fff" : theme.colors.primary} />
      <Text style={[styles.statLabel, active && styles.statLabelActive]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bgSoft },
  topBar: {
    position: "absolute",
    zIndex: 2,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  roundBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    ...theme.shadow.card,
  },
  heroImage: { alignItems: "center", paddingTop: 48, paddingBottom: 16 },
  dishImg: {
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: theme.colors.border,
  },
  ph: { backgroundColor: theme.colors.border },
  card: {
    marginHorizontal: 20,
    backgroundColor: "#fff",
    borderRadius: theme.radius.xl,
    padding: 20,
  },
  restRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  dishName: { fontSize: 22, fontWeight: "800", color: theme.colors.text },
  restName: { color: theme.colors.textMuted, marginTop: 6, fontSize: 14 },
  viewRest: {
    backgroundColor: theme.colors.primaryLight,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: theme.radius.pill,
  },
  viewRestText: { color: theme.colors.primary, fontWeight: "800", fontSize: 13 },
  stats: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", marginTop: 20, rowGap: 10 },
  stat: {
    width: "48%",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.primaryLight,
  },
  statActive: { backgroundColor: theme.colors.primary },
  statLabel: { fontWeight: "700", fontSize: 13, color: theme.colors.text },
  statLabelActive: { color: "#fff" },
  descTitle: { marginTop: 20, fontWeight: "800", fontSize: 16 },
  desc: { marginTop: 8, lineHeight: 22, color: theme.colors.textMuted },
  inCart: { marginTop: 12, color: theme.colors.primary, fontWeight: "700" },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderColor: theme.colors.border,
  },
  qty: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.border,
    borderRadius: theme.radius.md,
    padding: 4,
  },
  qtyBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  qtyNum: { fontWeight: "800", minWidth: 28, textAlign: "center", fontSize: 16 },
  addBtn: {
    flex: 1,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    paddingVertical: 16,
    alignItems: "center",
  },
  addText: { color: "#fff", fontWeight: "800", fontSize: 15 },
});