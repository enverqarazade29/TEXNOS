import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { fetchPopularItems, fetchRestaurants, type PopularItem, type Restaurant } from "../../api/client";
import { theme } from "../../theme";
import type { MainTabParamList, RootStackParamList } from "../../navigation/types";
import type { CompositeScreenProps } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { FoodCard } from "../../components/FoodCard";
import { RestaurantCard } from "../../components/RestaurantCard";
import { useFavorites } from "../../context/FavoritesContext";
import { useAuth } from "../../context/AuthContext";
import { GRID_GAP, HORIZONTAL_PAD, TAB_BAR_HEIGHT } from "../../constants/layout";

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, "Explore">,
  NativeStackScreenProps<RootStackParamList>
>;

const categories = ["Hamısı", "Pizza", "Burger", "Dönər", "Fast Food", "Şirniyyat"];

const categoryKeys: Record<string, string[]> = {
  Pizza: ["pizza"],
  Burger: ["burger"],
  Dönər: ["döner", "doner"],
  "Fast Food": ["fast", "kartof", "snack"],
  Şirniyyat: ["şirniyyat", "dessert", "tatlı", "şokolad"],
};

export function ExploreScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { isLoggedIn } = useAuth();
  const { isFavorite, toggle } = useFavorites();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [popular, setPopular] = useState<PopularItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("Hamısı");

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      Promise.all([fetchRestaurants(), fetchPopularItems()])
        .then(([r, p]) => {
          setRestaurants(r);
          setPopular(p);
        })
        .catch(() => {
          setRestaurants([]);
          setPopular([]);
        })
        .finally(() => setLoading(false));
    }, []),
  );

  const dishes = useMemo(() => {
    if (category === "Hamısı") return popular;
    const keys = categoryKeys[category] ?? [category.toLowerCase()];
    return popular.filter((d) => {
      const hay = `${d.name} ${d.category.restaurant.name}`.toLowerCase();
      return keys.some((k) => hay.includes(k));
    });
  }, [popular, category]);

  function openDish(item: PopularItem) {
    const rest = item.category.restaurant;
    navigation.navigate("DishDetail", {
      restaurantId: rest.id,
      restaurantName: rest.name,
      item: {
        id: item.id,
        name: item.name,
        description: item.description,
        priceAzn: String(item.priceAzn),
        imageUrl: item.imageUrl,
      },
      rating: restaurants.find((r) => r.id === rest.id)?.rating?.average ?? null,
    });
  }

  const header = (
    <View style={{ paddingTop: insets.top + 8 }}>
      <View style={styles.brandRow}>
        <Text style={styles.logo}>TEXFOOD</Text>
        <Pressable style={styles.cartQuick} onPress={() => navigation.navigate("Cart")}>
          <Ionicons name="bag-handle-outline" size={22} color={theme.colors.text} />
        </Pressable>
      </View>

      <Pressable style={styles.address}>
        <Ionicons name="location" size={18} color={theme.colors.primary} />
        <View style={{ flex: 1 }}>
          <Text style={styles.addressLabel}>Çatdırılma ünvanı</Text>
          <Text style={styles.addressValue} numberOfLines={1}>
            İmişli, Azərbaycan
          </Text>
        </View>
        <Ionicons name="chevron-down" size={18} color={theme.colors.textMuted} />
      </Pressable>

      <Text style={styles.greet}>{isLoggedIn ? "Salam 👋" : "Salam, qonaq 👋"}</Text>

      <Pressable style={[styles.search, theme.shadow.card]} onPress={() => navigation.navigate("Search")}>
        <Ionicons name="search" size={22} color={theme.colors.textMuted} />
        <Text style={styles.searchPh}>Restoran və ya yemək axtarın</Text>
        <Ionicons name="options-outline" size={22} color={theme.colors.primary} />
      </Pressable>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catRow}>
        {categories.map((c) => (
          <Pressable key={c} onPress={() => setCategory(c)} style={[styles.catPill, category === c && styles.catPillOn]}>
            <Text style={[styles.catText, category === c && styles.catTextOn]}>{c}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <View style={styles.promo}>
        <View style={styles.promoText}>
          <Text style={styles.promoBadge}>Endirim</Text>
          <Text style={styles.promoTitle}>İlk sifarişə 10%</Text>
          <Text style={styles.promoSub}>Kod: IMISLI10</Text>
          <Pressable style={styles.promoBtn} onPress={() => navigation.navigate("Search")}>
            <Text style={styles.promoBtnText}>Sifariş et</Text>
          </Pressable>
        </View>
        <Image
          source={{ uri: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&q=80" }}
          style={styles.promoImg}
        />
      </View>

      <Text style={styles.section}>Populyar restoranlar</Text>
      {loading ? (
        <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 16 }} />
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: HORIZONTAL_PAD, paddingBottom: 8 }}>
          {restaurants.map((r) => (
            <RestaurantCard
              key={r.id}
              restaurant={r}
              onPress={() => navigation.navigate("Menu", { restaurantId: r.id, name: r.name })}
            />
          ))}
        </ScrollView>
      )}

      <Text style={[styles.section, { marginTop: 8 }]}>Populyar yeməklər</Text>
    </View>
  );

  return (
    <View style={styles.wrap}>
      <FlatList
        data={dishes}
        numColumns={2}
        keyExtractor={(i) => i.id}
        ListHeaderComponent={header}
        columnWrapperStyle={styles.column}
        contentContainerStyle={{ paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 16 }}
        ListEmptyComponent={
          loading ? undefined : <Text style={styles.empty}>Bu kateqoriyada məhsul tapılmadı</Text>
        }
        renderItem={({ item }) => (
          <FoodCard
            item={item}
            favorited={isFavorite(item.id)}
            onToggleFavorite={() => toggle(item.id)}
            onPress={() => openDish(item)}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: HORIZONTAL_PAD,
  },
  logo: { fontSize: 26, fontWeight: "900", color: theme.colors.text, letterSpacing: 0.5 },
  cartQuick: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.bgSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  address: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginHorizontal: HORIZONTAL_PAD,
    marginTop: 14,
    padding: 12,
    backgroundColor: theme.colors.bgSoft,
    borderRadius: theme.radius.md,
  },
  addressLabel: { fontSize: 11, color: theme.colors.textMuted, fontWeight: "600" },
  addressValue: { fontSize: 15, fontWeight: "700", color: theme.colors.text, marginTop: 2 },
  greet: { fontSize: 22, fontWeight: "800", paddingHorizontal: HORIZONTAL_PAD, marginTop: 16, color: theme.colors.text },
  search: {
    marginHorizontal: HORIZONTAL_PAD,
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  searchPh: { flex: 1, color: theme.colors.textMuted, fontSize: 15 },
  catRow: { paddingHorizontal: HORIZONTAL_PAD, paddingVertical: 16, gap: 8 },
  catPill: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.bgSoft,
    marginRight: 8,
  },
  catPillOn: { backgroundColor: theme.colors.primary },
  catText: { fontWeight: "700", color: theme.colors.textMuted, fontSize: 13 },
  catTextOn: { color: "#fff" },
  promo: {
    marginHorizontal: HORIZONTAL_PAD,
    backgroundColor: theme.colors.promo,
    borderRadius: theme.radius.lg,
    flexDirection: "row",
    overflow: "hidden",
    minHeight: 132,
    ...theme.shadow.soft,
  },
  promoText: { flex: 1, padding: 18, justifyContent: "center" },
  promoBadge: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.25)",
    color: "#fff",
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    overflow: "hidden",
  },
  promoTitle: { color: "#fff", fontSize: 20, fontWeight: "800", marginTop: 8 },
  promoSub: { color: "#FFEDD5", marginTop: 4, fontSize: 13 },
  promoBtn: {
    alignSelf: "flex-start",
    backgroundColor: "#fff",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: theme.radius.pill,
    marginTop: 10,
  },
  promoBtnText: { color: theme.colors.primary, fontWeight: "800", fontSize: 13 },
  promoImg: { width: 110, height: 132 },
  section: { fontSize: 18, fontWeight: "800", paddingHorizontal: HORIZONTAL_PAD, marginBottom: 12, color: theme.colors.text },
  column: {
    paddingHorizontal: HORIZONTAL_PAD,
    justifyContent: "space-between",
    gap: GRID_GAP,
  },
  empty: { textAlign: "center", color: theme.colors.textMuted, padding: 24 },
});