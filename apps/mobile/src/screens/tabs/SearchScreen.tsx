import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api, fetchPopularItems, type PopularItem } from "../../api/client";
import { theme } from "../../theme";
import type { CompositeScreenProps } from "@react-navigation/native";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { MainTabParamList, RootStackParamList } from "../../navigation/types";
import { FoodCard } from "../../components/FoodCard";
import { useFavorites } from "../../context/FavoritesContext";
import { HORIZONTAL_PAD, TAB_BAR_HEIGHT } from "../../constants/layout";

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, "Search">,
  NativeStackScreenProps<RootStackParamList>
>;

export function SearchScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { isFavorite, toggle } = useFavorites();
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [browse, setBrowse] = useState<PopularItem[]>([]);
  const [results, setResults] = useState<PopularItem[]>([]);

  useFocusEffect(
    useCallback(() => {
      fetchPopularItems().then(setBrowse).catch(() => setBrowse([]));
    }, []),
  );

  async function runSearch(text: string) {
    setQ(text);
    if (text.trim().length < 2) {
      setResults([]);
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.get("/restaurants/search", { params: { q: text } });
      const items = (data.items ?? []).map((i: PopularItem) => ({
        ...i,
        priceAzn: String(i.priceAzn),
      }));
      setResults(items);
    } finally {
      setLoading(false);
    }
  }

  const list = q.trim().length >= 2 ? results : browse;
  const title = q.trim().length >= 2 ? "Axtarış nəticələri" : "Tez-tez seçilənlər";

  function openItem(item: PopularItem) {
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
    });
  }

  return (
    <View style={[styles.wrap, { paddingTop: insets.top + 8 }]}>
      <View style={styles.top}>
        <Text style={styles.title}>{title}</Text>
      </View>

      <View style={[styles.searchBox, theme.shadow.card]}>
        <Ionicons name="search" size={22} color={theme.colors.textMuted} />
        <TextInput
          style={styles.input}
          placeholder="Məs: döner, burger, pizza..."
          placeholderTextColor={theme.colors.textMuted}
          value={q}
          onChangeText={runSearch}
        />
        {q.length > 0 ? (
          <Pressable onPress={() => runSearch("")}>
            <Ionicons name="close-circle" size={20} color={theme.colors.textMuted} />
          </Pressable>
        ) : null}
      </View>

      {loading ? <ActivityIndicator style={{ marginTop: 16 }} color={theme.colors.primary} /> : null}

      <FlatList
        data={list}
        numColumns={2}
        keyExtractor={(i) => i.id}
        columnWrapperStyle={styles.column}
        contentContainerStyle={{ paddingHorizontal: HORIZONTAL_PAD, paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 16 }}
        ListEmptyComponent={!loading ? <Text style={styles.empty}>Nəticə yoxdur</Text> : undefined}
        renderItem={({ item }) => (
          <FoodCard
            item={item}
            favorited={isFavorite(item.id)}
            onToggleFavorite={() => toggle(item.id)}
            onPress={() => openItem(item)}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },
  top: { paddingHorizontal: HORIZONTAL_PAD, marginBottom: 8 },
  title: { fontSize: 22, fontWeight: "800", color: theme.colors.text },
  searchBox: {
    marginHorizontal: HORIZONTAL_PAD,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  input: { flex: 1, paddingVertical: 14, fontSize: 16, color: theme.colors.text },
  column: { justifyContent: "space-between" },
  empty: { textAlign: "center", color: theme.colors.textMuted, marginTop: 32 },
});