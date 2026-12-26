import { useEffect, useState } from "react";
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import { fetchMenu, type MenuItem } from "../api/client";
import type { RootStackParamList } from "../navigation/types";
import { useCart } from "../context/CartContext";
import { theme, fakeKcal } from "../theme";

type Props = NativeStackScreenProps<RootStackParamList, "Menu">;

export function MenuScreen({ navigation, route }: Props) {
  const { restaurantId, name } = route.params;
  const { setRestaurant, count, restaurantId: cartRest } = useCart();
  const [loading, setLoading] = useState(true);
  const [menu, setMenu] = useState<Awaited<ReturnType<typeof fetchMenu>> | null>(null);

  useEffect(() => {
    setRestaurant(restaurantId, name);
    fetchMenu(restaurantId)
      .then(setMenu)
      .finally(() => setLoading(false));
  }, [restaurantId, name, setRestaurant]);

  function openItem(item: MenuItem) {
    navigation.navigate("DishDetail", { restaurantId, restaurantName: name, item });
  }

  if (loading || !menu) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={theme.colors.primary} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
        {menu.categories.map((cat) => (
          <View key={cat.id} style={{ marginBottom: 24 }}>
            <Text style={styles.cat}>{cat.name}</Text>
            {cat.items.map((item) => (
              <Pressable key={item.id} style={[styles.row, theme.shadow.card]} onPress={() => openItem(item)}>
                {item.imageUrl ? (
                  <Image source={{ uri: item.imageUrl }} style={styles.thumb} />
                ) : (
                  <View style={[styles.thumb, styles.thumbPh]} />
                )}
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  <Text style={styles.kcal}>
                    <Ionicons name="flame" size={12} color={theme.colors.primary} /> {fakeKcal(item.name)} kkal
                  </Text>
                  <View style={styles.pricePill}>
                    <Text style={styles.price}>{item.priceAzn} ₼</Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={20} color={theme.colors.textMuted} />
              </Pressable>
            ))}
          </View>
        ))}
      </ScrollView>

      {count > 0 && cartRest === restaurantId ? (
        <Pressable style={[styles.cartBar, theme.shadow.soft]} onPress={() => navigation.navigate("MainTabs", { screen: "Cart" })}>
          <Text style={styles.cartText}>Səbət ({count})</Text>
          <Ionicons name="bag-handle" size={22} color="#fff" />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bgSoft },
  center: { flex: 1, justifyContent: "center", backgroundColor: theme.colors.bg },
  cat: { fontSize: 20, fontWeight: "800", color: theme.colors.text, marginBottom: 12 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: 12,
    marginBottom: 10,
    gap: 12,
  },
  thumb: { width: 72, height: 72, borderRadius: theme.radius.md },
  thumbPh: { backgroundColor: theme.colors.border },
  itemName: { fontWeight: "700", fontSize: 16, color: theme.colors.text },
  kcal: { color: theme.colors.textMuted, fontSize: 12, marginTop: 4 },
  pricePill: {
    alignSelf: "flex-start",
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.radius.pill,
    marginTop: 8,
  },
  price: { fontWeight: "800", color: "#fff", fontSize: 13 },
  cartBar: {
    position: "absolute",
    bottom: 24,
    left: 16,
    right: 16,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cartText: { color: "#fff", fontWeight: "800", fontSize: 16 },
});