import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { StatusBar } from "expo-status-bar";
import * as ImagePicker from "expo-image-picker";
import {
  acceptOrder,
  advanceOrder,
  fetchPartnerMenu,
  fetchPartnerOrders,
  login,
  rejectOrder,
  updateMenuItem,
  uploadMenuPhoto,
  type PartnerOrder,
} from "./src/api";

type StackParam = { Login: undefined; Home: undefined };
const Stack = createNativeStackNavigator<StackParam>();

const PREP_OPTIONS = [15, 20, 25, 30, 40];

function LoginScreen({ navigation }: NativeStackScreenProps<StackParam, "Login">) {
  const [phone, setPhone] = useState("+994507654321");
  const [password, setPassword] = useState("demo1234");
  const [loading, setLoading] = useState(false);

  return (
    <View style={styles.pad}>
      <Text style={styles.brand}>TEXFOOD Mağaza</Text>
      <TextInput style={styles.input} value={phone} onChangeText={setPhone} placeholder="Telefon" />
      <TextInput style={styles.input} value={password} onChangeText={setPassword} secureTextEntry />
      <Pressable
        style={styles.btnPrimary}
        disabled={loading}
        onPress={async () => {
          setLoading(true);
          try {
            const u = await login(phone, password);
            if (u.role !== "RESTAURANT" && u.role !== "ADMIN") {
              alert("Yalnız restoran hesabı");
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

function OrderCard({ order, onChanged }: { order: PartnerOrder; onChanged: () => void }) {
  const [prepModal, setPrepModal] = useState(false);
  const [rejectModal, setRejectModal] = useState(false);
  const [reason, setReason] = useState("");

  return (
    <View style={styles.orderCard}>
      <View style={styles.orderHead}>
        <Text style={styles.orderStatus}>{order.status}</Text>
        <Text style={styles.orderTotal}>{order.totalAzn} ₼</Text>
      </View>
      <Text style={styles.orderCustomer}>{order.customer.fullName}</Text>
      <Pressable onPress={() => Linking.openURL(`tel:${order.customer.phone.replace(/[^\d+]/g, "")}`)}>
        <Text style={styles.orderPhone}>📞 {order.customer.phone} — zəng et</Text>
      </Pressable>
      <Text style={styles.orderAddr}>{order.deliveryLine}</Text>
      {order.items.map((line, i) => (
        <Text key={i} style={styles.orderLine}>
          {line.quantity}× {line.menuItem.name}
        </Text>
      ))}

      {order.status === "PENDING" ? (
        <View style={styles.actions}>
          <Pressable style={styles.btnAccept} onPress={() => setPrepModal(true)}>
            <Text style={styles.btnAcceptText}>Qəbul et</Text>
          </Pressable>
          <Pressable style={styles.btnReject} onPress={() => setRejectModal(true)}>
            <Text style={styles.btnRejectText}>Rədd</Text>
          </Pressable>
        </View>
      ) : null}

      {order.status === "ACCEPTED" ? (
        <Pressable style={styles.btnPrimary} onPress={() => advanceOrder(order.id, "PREPARING").then(onChanged)}>
          <Text style={styles.btnPrimaryText}>Hazırlamağa başla</Text>
        </Pressable>
      ) : null}

      {order.status === "PREPARING" ? (
        <Pressable style={styles.btnPrimary} onPress={() => advanceOrder(order.id, "READY").then(onChanged)}>
          <Text style={styles.btnPrimaryText}>Hazırdır — kuryer çağır</Text>
        </Pressable>
      ) : null}

      <Modal visible={prepModal} transparent animationType="slide">
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Hazırlıq müddəti</Text>
            {PREP_OPTIONS.map((m) => (
              <Pressable
                key={m}
                style={styles.prepChip}
                onPress={() => {
                  acceptOrder(order.id, m).then(() => {
                    setPrepModal(false);
                    onChanged();
                  });
                }}
              >
                <Text style={styles.prepChipText}>{m} dəqiqə</Text>
              </Pressable>
            ))}
            <Pressable onPress={() => setPrepModal(false)}>
              <Text style={styles.modalClose}>Bağla</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal visible={rejectModal} transparent animationType="slide">
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Rədd səbəbi</Text>
            <TextInput
              style={styles.input}
              value={reason}
              onChangeText={setReason}
              placeholder="Məs: məhsul bitib"
            />
            <Pressable
              style={styles.btnReject}
              onPress={() => {
                if (reason.length < 3) return;
                rejectOrder(order.id, reason).then(() => {
                  setRejectModal(false);
                  setReason("");
                  onChanged();
                });
              }}
            >
              <Text style={styles.btnRejectText}>Təsdiqlə</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function HomeScreen() {
  const [tab, setTab] = useState<"orders" | "menu">("orders");
  const [orders, setOrders] = useState<PartnerOrder[]>([]);
  const [menu, setMenu] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      if (tab === "orders") setOrders(await fetchPartnerOrders());
      else setMenu(await fetchPartnerMenu());
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useFocusEffect(
    useCallback(() => {
      reload();
      const t = setInterval(reload, 10000);
      return () => clearInterval(t);
    }, [reload]),
  );

  return (
    <View style={{ flex: 1, backgroundColor: "#f4f4f5" }}>
      <View style={styles.tabs}>
        <Pressable onPress={() => setTab("orders")}>
          <Text style={[styles.tabLabel, tab === "orders" && styles.tabOn]}>Sifarişlər</Text>
        </Pressable>
        <Pressable onPress={() => setTab("menu")}>
          <Text style={[styles.tabLabel, tab === "menu" && styles.tabOn]}>Menyu</Text>
        </Pressable>
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 32 }} color="#009de0" />
      ) : tab === "orders" ? (
        <FlatList
          data={orders}
          keyExtractor={(o) => o.id}
          contentContainerStyle={{ padding: 12, gap: 12 }}
          ListEmptyComponent={<Text style={styles.empty}>Sifariş yoxdur</Text>}
          renderItem={({ item }) => <OrderCard order={item} onChanged={reload} />}
        />
      ) : (
        <FlatList
          data={menu?.categories?.flatMap((c: any) => c.items) ?? []}
          keyExtractor={(i: any) => i.id}
          contentContainerStyle={{ padding: 12, gap: 12 }}
          renderItem={({ item }) => <MenuEditor item={item} onSaved={reload} />}
        />
      )}
    </View>
  );
}

function MenuEditor({ item, onSaved }: { item: any; onSaved: () => void }) {
  const [url, setUrl] = useState(item.imageUrl ?? "");
  return (
    <View style={styles.orderCard}>
      <Text style={styles.bold}>{item.name}</Text>
      <Pressable
        style={styles.btnPrimary}
        onPress={async () => {
          const perm = await ImagePicker.requestCameraPermissionsAsync();
          if (!perm.granted) return;
          const shot = await ImagePicker.launchCameraAsync({ quality: 0.7 });
          if (shot.canceled || !shot.assets[0]) return;
          const uploaded = await uploadMenuPhoto(shot.assets[0].uri);
          setUrl(uploaded);
          await updateMenuItem(item.id, { imageUrl: uploaded });
          onSaved();
        }}
      >
        <Text style={styles.btnPrimaryText}>Kameradan şəkil</Text>
      </Pressable>
      <TextInput style={styles.input} value={url} onChangeText={setUrl} placeholder="və ya URL" />
      <Pressable style={styles.btnPrimary} onPress={() => updateMenuItem(item.id, { imageUrl: url || null }).then(onSaved)}>
        <Text style={styles.btnPrimaryText}>URL saxla</Text>
      </Pressable>
    </View>
  );
}

export default function App() {
  return (
    <NavigationContainer>
      <StatusBar style="dark" />
      <Stack.Navigator>
        <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Home" component={HomeScreen} options={{ title: "Mağaza paneli" }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  pad: { flex: 1, padding: 24, justifyContent: "center", backgroundColor: "#fff" },
  brand: { fontSize: 26, fontWeight: "800", color: "#009de0", textAlign: "center", marginBottom: 24 },
  input: { borderWidth: 1, borderColor: "#e4e4e7", borderRadius: 10, padding: 12, marginBottom: 10, backgroundColor: "#fff" },
  btnPrimary: { backgroundColor: "#009de0", borderRadius: 10, padding: 14, alignItems: "center", marginTop: 8 },
  btnPrimaryText: { color: "#fff", fontWeight: "700" },
  tabs: { flexDirection: "row", gap: 20, padding: 16, paddingTop: 8, backgroundColor: "#fff" },
  tabLabel: { fontWeight: "600", color: "#71717a" },
  tabOn: { color: "#009de0" },
  orderCard: { backgroundColor: "#fff", borderRadius: 14, padding: 16, gap: 6 },
  orderHead: { flexDirection: "row", justifyContent: "space-between" },
  orderStatus: { fontWeight: "800", color: "#009de0" },
  orderTotal: { fontWeight: "700" },
  orderCustomer: { fontWeight: "600", fontSize: 16 },
  orderPhone: { color: "#52525b" },
  orderAddr: { color: "#71717a" },
  orderLine: { color: "#3f3f46" },
  actions: { flexDirection: "row", gap: 10, marginTop: 10 },
  btnAccept: { flex: 1, backgroundColor: "#009de0", padding: 12, borderRadius: 10, alignItems: "center" },
  btnAcceptText: { color: "#fff", fontWeight: "700" },
  btnReject: { flex: 1, backgroundColor: "#fef2f2", padding: 12, borderRadius: 10, alignItems: "center" },
  btnRejectText: { color: "#b91c1c", fontWeight: "700" },
  modalBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  modalCard: { backgroundColor: "#fff", padding: 20, borderTopLeftRadius: 16, borderTopRightRadius: 16, gap: 10 },
  modalTitle: { fontSize: 18, fontWeight: "800" },
  prepChip: { padding: 14, backgroundColor: "#e0f4fd", borderRadius: 10 },
  prepChipText: { textAlign: "center", fontWeight: "600", color: "#009de0" },
  modalClose: { textAlign: "center", color: "#71717a", marginTop: 8 },
  empty: { textAlign: "center", color: "#a1a1aa", marginTop: 40 },
  bold: { fontWeight: "700" },
});