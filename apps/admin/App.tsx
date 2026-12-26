import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import axios from "axios";
import * as SecureStore from "expo-secure-store";
import { StatusBar } from "expo-status-bar";

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://192.168.1.76:3000";
const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use(async (c) => {
  const t = await SecureStore.getItemAsync("texfood_token");
  if (t) c.headers.Authorization = `Bearer ${t}`;
  return c;
});

type StackParam = { Login: undefined; Home: undefined };
const Stack = createNativeStackNavigator<StackParam>();

function LoginScreen({ navigation }: NativeStackScreenProps<StackParam, "Login">) {
  const [phone, setPhone] = useState("+994501234567");
  const [password, setPassword] = useState("demo1234");
  return (
    <View style={s.pad}>
      <Text style={s.brand}>TEXFOOD Admin</Text>
      <TextInput style={s.input} value={phone} onChangeText={setPhone} />
      <TextInput style={s.input} value={password} onChangeText={setPassword} secureTextEntry />
      <Pressable
        style={s.btn}
        onPress={async () => {
          const { data } = await api.post("/auth/login", { phone, password });
          if (data.user.role !== "ADMIN") {
            alert("Admin hesabı lazımdır");
            return;
          }
          await SecureStore.setItemAsync("texfood_token", data.token);
          navigation.replace("Home");
        }}
      >
        <Text style={s.btnText}>Daxil ol</Text>
      </Pressable>
    </View>
  );
}

function HomeScreen() {
  const [dash, setDash] = useState<any>(null);
  const [tab, setTab] = useState<"r" | "c">("r");
  const [restaurants, setRestaurants] = useState<any[]>([]);
  const [couriers, setCouriers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const [d, r, c] = await Promise.all([
      api.get("/admin/dashboard"),
      api.get("/admin/restaurants"),
      api.get("/admin/couriers"),
    ]);
    setDash(d.data);
    setRestaurants(r.data);
    setCouriers(c.data);
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (loading || !dash) return <ActivityIndicator style={{ marginTop: 80 }} />;

  return (
    <View style={{ flex: 1, backgroundColor: "#f4f4f5" }}>
      <View style={s.stats}>
        <Text style={s.stat}>Sifariş: {dash.orders}</Text>
        <Text style={s.stat}>Restoran: {dash.activeRestaurants}</Text>
        <Text style={s.stat}>Kuryer: {dash.activeCouriers}</Text>
        <Text style={s.stat}>Gəlir: {dash.deliveredRevenueAzn ?? 0} ₼</Text>
      </View>
      <View style={s.tabs}>
        <Pressable onPress={() => setTab("r")}><Text style={tab === "r" ? s.tabOn : s.tab}>Restoranlar</Text></Pressable>
        <Pressable onPress={() => setTab("c")}><Text style={tab === "c" ? s.tabOn : s.tab}>Kuryerlər</Text></Pressable>
      </View>
      {tab === "r" ? (
        <FlatList
          data={restaurants}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: 12, gap: 10 }}
          renderItem={({ item }) => (
            <View style={s.card}>
              <Text style={s.bold}>{item.name}</Text>
              <Text>{item.owner?.phone}</Text>
              <View style={s.row}>
                <Text>Aktiv</Text>
                <Switch
                  value={item.isActive}
                  onValueChange={(v) => api.patch(`/admin/restaurants/${item.id}`, { isActive: v }).then(load)}
                />
              </View>
            </View>
          )}
        />
      ) : (
        <FlatList
          data={couriers}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: 12, gap: 10 }}
          renderItem={({ item }) => (
            <View style={s.card}>
              <Text style={s.bold}>{item.user.fullName}</Text>
              <Text>{item.user.phone}</Text>
              <View style={s.row}>
                <Text>Aktiv</Text>
                <Switch
                  value={item.isActive}
                  onValueChange={(v) => api.patch(`/admin/couriers/${item.id}`, { isActive: v }).then(load)}
                />
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}

export default function App() {
  return (
    <NavigationContainer>
      <StatusBar style="dark" />
      <Stack.Navigator>
        <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Home" component={HomeScreen} options={{ title: "Admin" }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const s = StyleSheet.create({
  pad: { flex: 1, padding: 24, justifyContent: "center" },
  brand: { fontSize: 26, fontWeight: "800", color: "#18181b", textAlign: "center", marginBottom: 20 },
  input: { borderWidth: 1, borderColor: "#e4e4e7", borderRadius: 10, padding: 12, marginBottom: 10 },
  btn: { backgroundColor: "#18181b", padding: 14, borderRadius: 10, alignItems: "center" },
  btnText: { color: "#fff", fontWeight: "700" },
  stats: { backgroundColor: "#fff", padding: 16, gap: 4 },
  stat: { fontWeight: "600" },
  tabs: { flexDirection: "row", gap: 16, padding: 16 },
  tab: { color: "#71717a", fontWeight: "600" },
  tabOn: { color: "#009de0", fontWeight: "800" },
  card: { backgroundColor: "#fff", padding: 14, borderRadius: 12, gap: 6 },
  bold: { fontWeight: "700" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
});