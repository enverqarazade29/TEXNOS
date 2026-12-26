import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { fetchMyOrders, type OrderTrack } from "../api/client";
import { OrderTracker } from "../components/OrderTracker";
import type { RootStackParamList } from "../navigation/types";
import { theme } from "../theme";

type Props = NativeStackScreenProps<RootStackParamList, "Orders">;

export function OrdersScreen({ navigation }: Props) {
  const [orders, setOrders] = useState<OrderTrack[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(() => {
    fetchMyOrders().then(setOrders);
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      fetchMyOrders()
        .then(setOrders)
        .finally(() => setLoading(false));
      const t = setInterval(reload, 12000);
      return () => clearInterval(t);
    }, [reload]),
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <FlatList
        data={orders}
        keyExtractor={(o) => o.id}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        ListEmptyComponent={<Text style={styles.empty}>Hələ sifariş yoxdur</Text>}
        renderItem={({ item }) => (
          <Pressable
            style={styles.card}
            onPress={() => navigation.navigate("OrderDetail", { orderId: item.id })}
          >
            <Text style={styles.name}>{item.restaurantName}</Text>
            <Text style={styles.meta}>
              {item.totalAzn} ₼ · {item.paymentMethod}
            </Text>
            <OrderTracker
              steps={item.steps}
              status={item.status}
              estimatedReadyAt={item.estimatedReadyAt}
              cancelReason={item.cancelReason}
            />
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },
  center: { flex: 1, justifyContent: "center", backgroundColor: theme.colors.bg },
  card: { backgroundColor: theme.colors.surface, borderRadius: theme.radius.md, padding: 14, gap: 8, ...theme.shadow.card },
  name: { color: theme.colors.text, fontWeight: "700", fontSize: 16 },
  meta: { color: theme.colors.textMuted, fontSize: 13 },
  empty: { color: theme.colors.textMuted, textAlign: "center", marginTop: 40 },
});