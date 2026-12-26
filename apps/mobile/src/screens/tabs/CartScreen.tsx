import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import type { CompositeScreenProps } from "@react-navigation/native";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";
import { theme } from "../../theme";
import { HORIZONTAL_PAD, TAB_BAR_HEIGHT } from "../../constants/layout";
import type { MainTabParamList, RootStackParamList } from "../../navigation/types";

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, "Cart">,
  NativeStackScreenProps<RootStackParamList>
>;

export function CartScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { lineList, count, subtotal, restaurantName, removeOne, addItem } = useCart();
  const { isLoggedIn } = useAuth();

  if (count === 0) {
    return (
      <View style={[styles.emptyWrap, { paddingTop: insets.top }]}>
        <Ionicons name="bag-handle-outline" size={64} color={theme.colors.border} />
        <Text style={styles.emptyTitle}>Səbət boşdur</Text>
        <Text style={styles.emptySub}>Restoran seçib məhsul əlavə edin — giriş olmadan baxa bilərsiniz</Text>
        <Pressable style={styles.cta} onPress={() => navigation.navigate("Explore")}>
          <Text style={styles.ctaText}>Kəşf et</Text>
        </Pressable>
      </View>
    );
  }

  function goCheckout() {
    if (!isLoggedIn) {
      navigation.navigate("Login", { afterLogin: "Checkout" });
      return;
    }
    navigation.navigate("Checkout");
  }

  return (
    <View style={styles.wrap}>
      <Text style={[styles.screenTitle, { paddingTop: insets.top + 12 }]}>Səbətiniz</Text>
      <ScrollView contentContainerStyle={{ paddingHorizontal: HORIZONTAL_PAD, paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 100 }}>
        <Text style={styles.rest}>{restaurantName}</Text>
        {lineList.map((l) => (
          <View key={l.item.id} style={styles.row}>
            {l.item.imageUrl ? <Image source={{ uri: l.item.imageUrl }} style={styles.thumb} /> : <View style={[styles.thumb, styles.ph]} />}
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{l.item.name}</Text>
              <Text style={styles.price}>{l.item.priceAzn} ₼</Text>
            </View>
            <View style={styles.qty}>
              <Pressable onPress={() => removeOne(l.item.id)} style={styles.qtyBtn}>
                <Ionicons name="remove" size={18} />
              </Pressable>
              <Text style={styles.qtyNum}>{l.quantity}</Text>
              <Pressable onPress={() => addItem(l.item)} style={styles.qtyBtn}>
                <Ionicons name="add" size={18} />
              </Pressable>
            </View>
          </View>
        ))}
      </ScrollView>
      <View style={[styles.footer, { bottom: TAB_BAR_HEIGHT - 8, paddingBottom: 12 }]}>
        <View>
          <Text style={styles.totalLabel}>Cəmi</Text>
          <Text style={styles.total}>{(subtotal + 2).toFixed(2)} ₼</Text>
        </View>
        <Pressable style={styles.checkout} onPress={goCheckout}>
          <Text style={styles.checkoutText}>{isLoggedIn ? "Sifariş et" : "Daxil ol və sifariş et"}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bgSoft },
  screenTitle: { fontSize: 24, fontWeight: "800", paddingHorizontal: 20, paddingBottom: 8 },
  emptyWrap: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32, backgroundColor: theme.colors.bg },
  emptyTitle: { fontSize: 20, fontWeight: "800", marginTop: 16 },
  emptySub: { textAlign: "center", color: theme.colors.textMuted, marginTop: 8 },
  cta: { marginTop: 24, backgroundColor: theme.colors.primary, paddingHorizontal: 24, paddingVertical: 14, borderRadius: theme.radius.md },
  ctaText: { color: "#fff", fontWeight: "700" },
  rest: { fontSize: 14, color: theme.colors.textMuted, marginBottom: 12 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: theme.colors.surface,
    padding: 12,
    borderRadius: theme.radius.lg,
    marginBottom: 10,
    ...theme.shadow.card,
  },
  thumb: { width: 64, height: 64, borderRadius: 12 },
  ph: { backgroundColor: theme.colors.border },
  name: { fontWeight: "700" },
  price: { color: theme.colors.textMuted, marginTop: 4 },
  qty: { flexDirection: "row", alignItems: "center", gap: 8 },
  qtyBtn: { width: 32, height: 32, borderRadius: 8, backgroundColor: theme.colors.bg, alignItems: "center", justifyContent: "center" },
  qtyNum: { fontWeight: "800", minWidth: 20, textAlign: "center" },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    paddingBottom: 28,
    backgroundColor: theme.colors.surface,
    borderTopWidth: 1,
    borderColor: theme.colors.border,
  },
  totalLabel: { color: theme.colors.textMuted, fontSize: 12 },
  total: { fontSize: 22, fontWeight: "800" },
  checkout: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: theme.radius.md,
    ...theme.shadow.soft,
  },
  checkoutText: { color: "#fff", fontWeight: "800" },
});