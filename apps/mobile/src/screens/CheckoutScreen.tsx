import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import * as Location from "expo-location";
import { confirmCardPayment, createOrder } from "../api/client";
import type { RootStackParamList } from "../navigation/types";
import { useCart } from "../context/CartContext";
import { theme } from "../theme";
import { resolveDeliveryCoordinates } from "../lib/deliveryLocation";

type Props = NativeStackScreenProps<RootStackParamList, "Checkout">;

const methods = [
  { id: "CASH" as const, label: "Nağd" },
  { id: "TRANSFER" as const, label: "Köçürmə" },
  { id: "CARD" as const, label: "Kart" },
];

export function CheckoutScreen({ navigation }: Props) {
  const { lineList, restaurantId, restaurantName, subtotal, clear } = useCart();
  const [deliveryLine, setDeliveryLine] = useState("İmişli, ");
  const [promoCode, setPromoCode] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "TRANSFER" | "CARD">("CASH");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cardNumber, setCardNumber] = useState("4000000000000010");
  const [expiry, setExpiry] = useState("12/30");
  const [cvc, setCvc] = useState("123");

  if (!restaurantId || lineList.length === 0) {
    return (
      <View style={styles.wrap}>
        <Text>Səbət boşdur</Text>
      </View>
    );
  }

  const rid = restaurantId;
  const total = subtotal + 2;

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;
      try {
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        const rev = await Location.reverseGeocodeAsync({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
        const p = rev[0];
        if (p) {
          const parts = [p.street, p.name, p.district].filter(Boolean);
          if (parts.length) setDeliveryLine(`İmişli, ${parts.join(", ")}`);
        }
      } catch {
        /* ünvanı əl ilə dəyişə bilər */
      }
    })();
  }, []);

  async function submit() {
    setError(null);
    const line = deliveryLine.trim();
    if (line.length < 5) {
      setError("Çatdırılma ünvanını yazın.");
      return;
    }
    setLoading(true);
    try {
      const coords = await resolveDeliveryCoordinates(line);

      const order = await createOrder({
        restaurantId: rid,
        deliveryLine: line,
        deliveryLat: coords?.lat,
        deliveryLng: coords?.lng,
        paymentMethod,
        promoCode: promoCode.trim() || undefined,
        items: lineList.map((l) => ({ menuItemId: l.item.id, quantity: l.quantity })),
      });

      if (paymentMethod === "CARD") {
        await confirmCardPayment(order.id, {
          cardNumber: cardNumber.replace(/\s/g, ""),
          expiry,
          cvc,
        });
      }
      clear();
      navigation.reset({
        index: 1,
        routes: [
          { name: "MainTabs" },
          { name: "OrderDetail", params: { orderId: order.id } },
        ],
      });
    } catch {
      setError("Sifariş göndərilmədi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView style={styles.wrap} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Text style={styles.title}>{restaurantName}</Text>
      {lineList.map((l) => (
        <Text key={l.item.id} style={styles.line}>
          {l.quantity}× {l.item.name}
        </Text>
      ))}
      <Text style={styles.total}>Cəmi: {total.toFixed(2)} ₼ (çatdırılma 2 ₼)</Text>

      <Text style={styles.addrHint}>Ünvan və koordinatlar avtomatik kuryerə ötürülür (Waze).</Text>
      <TextInput
        style={styles.input}
        placeholder="Küçə, bina, mərtəbə..."
        value={deliveryLine}
        onChangeText={setDeliveryLine}
        multiline
      />
      <TextInput style={styles.input} placeholder="Promokod (məs: IMISLI10)" value={promoCode} onChangeText={setPromoCode} autoCapitalize="characters" />

      <Text style={styles.label}>Ödəniş</Text>
      <View style={styles.methods}>
        {methods.map((m) => (
          <Pressable key={m.id} style={[styles.chip, paymentMethod === m.id && styles.chipActive]} onPress={() => setPaymentMethod(m.id)}>
            <Text style={paymentMethod === m.id ? styles.chipTextActive : styles.chipText}>{m.label}</Text>
          </Pressable>
        ))}
      </View>

      {paymentMethod === "CARD" ? (
        <View style={{ gap: 8, marginTop: 12 }}>
          <TextInput style={styles.input} value={cardNumber} onChangeText={setCardNumber} placeholder="Kart 16 rəqəm" keyboardType="number-pad" />
          <View style={{ flexDirection: "row", gap: 8 }}>
            <TextInput style={[styles.input, { flex: 1 }]} value={expiry} onChangeText={setExpiry} placeholder="MM/YY" />
            <TextInput style={[styles.input, { flex: 1 }]} value={cvc} onChangeText={setCvc} placeholder="CVC" keyboardType="number-pad" />
          </View>
        </View>
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Pressable style={styles.btn} onPress={submit} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Sifarişi təsdiqlə</Text>}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },
  title: { fontSize: 22, fontWeight: "800", marginBottom: 12, color: theme.colors.text },
  line: { color: theme.colors.textMuted, marginBottom: 4 },
  total: { color: theme.colors.primary, fontWeight: "800", marginVertical: 16, fontSize: 18 },
  input: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
    minHeight: 52,
    textAlignVertical: "top",
  },
  label: { fontWeight: "700", marginTop: 8, marginBottom: 8 },
  methods: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { borderRadius: 20, borderWidth: 1, borderColor: theme.colors.border, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: theme.colors.surface },
  chipActive: { backgroundColor: theme.colors.primaryLight, borderColor: theme.colors.primary },
  addrHint: { fontSize: 13, color: theme.colors.textMuted, marginBottom: 8, lineHeight: 18 },
  chipText: { color: theme.colors.textMuted },
  chipTextActive: { color: theme.colors.primary, fontWeight: "700" },
  btn: { marginTop: 24, backgroundColor: theme.colors.primary, borderRadius: theme.radius.md, padding: 16, alignItems: "center" },
  btnText: { fontWeight: "800", color: "#fff" },
  error: { color: theme.colors.danger, marginTop: 12 },
});