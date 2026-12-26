import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import * as Location from "expo-location";
import { StatusBar } from "expo-status-bar";
import {
  acceptOffer,
  fetchCurrentOffer,
  fetchMyCourierOrders,
  login,
  markDelivered,
  rejectOffer,
  sendLocation,
  setCourierOnline,
  type CourierOffer,
  type CourierOrderRef,
} from "./src/api";
import { callPhone, openWaze, openWazeToCustomerDelivery } from "./src/maps";

type StackParam = { Login: undefined; Home: undefined };
const Stack = createNativeStackNavigator<StackParam>();

const ORANGE = "#F97316";

function LoginScreen({ navigation }: NativeStackScreenProps<StackParam, "Login">) {
  const [phone, setPhone] = useState("+994501111111");
  const [password, setPassword] = useState("demo1234");
  const [loading, setLoading] = useState(false);

  return (
    <View style={styles.pad}>
      <Text style={styles.h1}>TEXFOOD Kuryer</Text>
      <TextInput style={styles.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      <TextInput style={styles.input} value={password} onChangeText={setPassword} secureTextEntry />
      <Pressable
        style={styles.btnPrimary}
        disabled={loading}
        onPress={async () => {
          setLoading(true);
          try {
            const u = await login(phone, password);
            if (u.role !== "COURIER" && u.role !== "ADMIN") {
              alert("Yalnız kuryer hesabı");
              return;
            }
            navigation.replace("Home");
          } catch {
            alert("Giriş alınmadı");
          } finally {
            setLoading(false);
          }
        }}
      >
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnPrimaryText}>Daxil ol</Text>}
      </Pressable>
    </View>
  );
}

function DeliveryActions({ order, onDelivered }: { order: CourierOrderRef; onDelivered?: () => void }) {
  const cust = order.customer;
  const hasPin = order.deliveryLat != null && order.deliveryLng != null;

  return (
    <View style={styles.actionBlock}>
      <Text style={styles.label}>Kuryerə göndərilən ünvan</Text>
      <View style={styles.addrBox}>
        <Text style={styles.addrText}>{order.deliveryLine}</Text>
        <Text style={styles.addrMeta}>
          {hasPin ? `GPS: ${order.deliveryLat!.toFixed(5)}, ${order.deliveryLng!.toFixed(5)}` : "GPS server tərəfdən tapılır"}
        </Text>
      </View>

      <Pressable style={styles.wazeMain} onPress={() => openWazeToCustomerDelivery(order)}>
        <Text style={styles.wazeMainText}>Sifarişə get · Waze</Text>
      </Pressable>

      <Text style={styles.label}>Müştəri</Text>
      <Text style={styles.custName}>{cust?.fullName ?? "—"}</Text>
      <Pressable style={styles.phoneBtn} onPress={() => callPhone(cust?.phone)}>
        <Text style={styles.phoneBtnText}>Zəng et · {cust?.phone ?? "—"}</Text>
      </Pressable>

      <Pressable
        style={styles.mapBtn}
        onPress={() =>
          openWaze({
            lat: order.restaurant.lat,
            lng: order.restaurant.lng,
            address: order.restaurant.address,
            label: "Restoran",
          })
        }
      >
        <Text style={styles.mapBtnText}>Waze → Restoran (götür)</Text>
      </Pressable>

      {order.status === "PICKED_UP" && onDelivered ? (
        <Pressable style={styles.btnPrimary} onPress={onDelivered}>
          <Text style={styles.btnPrimaryText}>Çatdırdım</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function OfferCard({ offer, onChange }: { offer: CourierOffer; onChange: () => void }) {
  const [left, setLeft] = useState(offer.secondsLeft);

  useEffect(() => {
    setLeft(offer.secondsLeft);
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [offer.secondsLeft, offer.order.id]);

  const o = offer.order;

  return (
    <View style={styles.offerCard}>
      <Text style={styles.offerTitle}>Təklif · {left}s qaldı</Text>
      <Text style={styles.bold}>{o.restaurant.name}</Text>
      <Text>{offer.distanceKm} km · {o.totalAzn} ₼</Text>
      <Text style={styles.addrPreview}>{o.deliveryLine}</Text>
      <View style={styles.row}>
        <Pressable style={[styles.btnPrimary, { flex: 1 }]} onPress={() => acceptOffer(o.id).then(onChange)}>
          <Text style={styles.btnPrimaryText}>Qəbul</Text>
        </Pressable>
        <Pressable style={[styles.btnGhost, { flex: 1 }]} onPress={() => rejectOffer(o.id).then(onChange)}>
          <Text style={styles.btnGhostText}>Rədd</Text>
        </Pressable>
      </View>
    </View>
  );
}

function OrderCard({ order, onChange }: { order: CourierOrderRef; onChange: () => void }) {
  return (
    <View style={styles.card}>
      <Text style={styles.bold}>
        {order.status} · {order.restaurant?.name}
      </Text>
      <Text style={styles.muted}>{order.deliveryLine}</Text>
      <DeliveryActions order={order} onDelivered={() => markDelivered(order.id).then(onChange)} />
    </View>
  );
}

function HomeScreen() {
  const [online, setOnline] = useState(false);
  const [offer, setOffer] = useState<CourierOffer | null>(null);
  const [mine, setMine] = useState<CourierOrderRef[]>([]);

  const reload = useCallback(async () => {
    const [o, m] = await Promise.all([fetchCurrentOffer(), fetchMyCourierOrders()]);
    setOffer(o);
    setMine(m);
  }, []);

  useFocusEffect(
    useCallback(() => {
      reload();
      const poll = setInterval(reload, 4000);
      return () => clearInterval(poll);
    }, [reload]),
  );

  useEffect(() => {
    if (!online) return;
    let sub: Location.LocationSubscription | null = null;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;
      sub = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.Balanced, distanceInterval: 40 },
        (pos) => sendLocation(pos.coords.latitude, pos.coords.longitude).catch(() => {}),
      );
    })();
    return () => sub?.remove();
  }, [online]);

  return (
    <View style={{ flex: 1, backgroundColor: "#F3F4F6" }}>
      <View style={styles.onlineRow}>
        <View>
          <Text style={styles.bold}>Onlayn rejim</Text>
          <Text style={styles.muted}>GPS yandırılanda təklif alırsınız</Text>
        </View>
        <Switch
          value={online}
          trackColor={{ true: ORANGE }}
          onValueChange={async (v) => {
            setOnline(v);
            await setCourierOnline(v);
          }}
        />
      </View>

      {offer ? <OfferCard offer={offer} onChange={reload} /> : (
        <Text style={styles.empty}>Aktiv təklif yoxdur — onlayn qalın</Text>
      )}

      <Text style={styles.section}>Aktiv çatdırılmalar</Text>
      <FlatList
        data={mine}
        keyExtractor={(o) => o.id}
        contentContainerStyle={{ padding: 12, paddingBottom: 32, gap: 12 }}
        ListEmptyComponent={<Text style={styles.empty}>Hələ sifariş yoxdur</Text>}
        renderItem={({ item }) => <OrderCard order={item} onChange={reload} />}
      />
    </View>
  );
}

export default function App() {
  return (
    <NavigationContainer>
      <StatusBar style="dark" />
      <Stack.Navigator>
        <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Home" component={HomeScreen} options={{ title: "TEXFOOD Kuryer" }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  pad: { flex: 1, padding: 24, justifyContent: "center", backgroundColor: "#fff" },
  h1: { fontSize: 24, fontWeight: "800", marginBottom: 8, textAlign: "center", color: "#171717" },
  input: { borderWidth: 1, borderColor: "#E5E7EB", borderRadius: 12, padding: 14, marginBottom: 10, backgroundColor: "#fff" },
  btnPrimary: { backgroundColor: ORANGE, borderRadius: 12, padding: 14, alignItems: "center", marginTop: 8 },
  btnPrimaryText: { color: "#fff", fontWeight: "800" },
  btnGhost: { backgroundColor: "#FEE2E2", borderRadius: 12, padding: 14, alignItems: "center", marginTop: 8 },
  btnGhostText: { color: "#B91C1C", fontWeight: "800" },
  onlineRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderColor: "#E5E7EB",
  },
  bold: { fontWeight: "800", fontSize: 16, color: "#171717" },
  muted: { color: "#6B7280", marginTop: 4, lineHeight: 20 },
  offerCard: { margin: 12, padding: 16, backgroundColor: "#FFF7ED", borderRadius: 16, gap: 6, borderWidth: 1, borderColor: "#FDBA74" },
  offerTitle: { fontWeight: "800", color: ORANGE },
  row: { flexDirection: "row", gap: 8, marginTop: 8 },
  section: { paddingHorizontal: 16, paddingTop: 8, fontWeight: "800", color: "#374151" },
  card: { backgroundColor: "#fff", borderRadius: 16, padding: 16, gap: 8, borderWidth: 1, borderColor: "#E5E7EB" },
  empty: { textAlign: "center", color: "#9CA3AF", margin: 16 },
  actionBlock: { marginTop: 8, gap: 8 },
  label: { fontSize: 12, fontWeight: "700", color: "#6B7280", textTransform: "uppercase" },
  custName: { fontSize: 17, fontWeight: "700" },
  phoneBtn: { backgroundColor: "#171717", borderRadius: 12, padding: 14, alignItems: "center" },
  phoneBtnText: { color: "#fff", fontWeight: "800", fontSize: 15 },
  addrBox: { backgroundColor: "#FFF7ED", borderRadius: 12, padding: 12, borderWidth: 1, borderColor: "#FDBA74" },
  addrText: { fontWeight: "700", color: "#171717", lineHeight: 22 },
  addrMeta: { fontSize: 11, color: "#6B7280", marginTop: 6 },
  addrPreview: { fontWeight: "600", color: "#374151", lineHeight: 20 },
  wazeMain: { backgroundColor: ORANGE, borderRadius: 14, padding: 16, alignItems: "center", marginTop: 4 },
  wazeMainText: { color: "#fff", fontWeight: "900", fontSize: 16 },
  mapBtn: { backgroundColor: "#F3F4F6", borderRadius: 12, padding: 12, alignItems: "center", marginTop: 4 },
  mapBtnText: { fontWeight: "700", fontSize: 13, color: "#171717" },
});