import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { fetchOrder, submitReview, type OrderTrack } from "../api/client";
import { DeliveryMap } from "../components/DeliveryMap";
import { OrderTracker } from "../components/OrderTracker";
import type { RootStackParamList } from "../navigation/types";

type Props = NativeStackScreenProps<RootStackParamList, "OrderDetail">;

export function OrderDetailScreen({ route }: Props) {
  const { orderId } = route.params;
  const [order, setOrder] = useState<OrderTrack | null>(null);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  const load = useCallback(() => {
    fetchOrder(orderId)
      .then(setOrder)
      .finally(() => setLoading(false));
  }, [orderId]);

  useFocusEffect(
    useCallback(() => {
      load();
      const t = setInterval(load, 5000);
      return () => clearInterval(t);
    }, [load]),
  );

  if (loading && !order) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#009de0" />
      </View>
    );
  }

  if (!order) {
    return (
      <View style={styles.center}>
        <Text>Sifariş tapılmadı</Text>
      </View>
    );
  }

  const showMap =
    order.status === "PICKED_UP" ||
    (order.courier?.lat != null && order.courier?.lng != null);

  return (
    <ScrollView style={styles.wrap} contentContainerStyle={{ padding: 16, gap: 16 }}>
      <Text style={styles.title}>{order.restaurantName}</Text>
      <Text style={styles.meta}>
        {order.totalAzn} ₼ · {order.paymentMethod}
        {order.paymentStatus ? ` · ${order.paymentStatus}` : ""}
      </Text>
      {order.deliveryLine ? <Text style={styles.addr}>{order.deliveryLine}</Text> : null}

      {showMap ? (
        <DeliveryMap
          restaurantLat={order.restaurantLat}
          restaurantLng={order.restaurantLng}
          deliveryLat={order.deliveryLat}
          deliveryLng={order.deliveryLng}
          courierLat={order.courier?.lat}
          courierLng={order.courier?.lng}
        />
      ) : null}

      <OrderTracker
        steps={order.steps}
        status={order.status}
        estimatedReadyAt={order.estimatedReadyAt}
        cancelReason={order.cancelReason}
      />

      {order.canReview ? (
        <View style={styles.reviewBox}>
          <Text style={styles.reviewTitle}>Restoranı qiymətləndir</Text>
          <View style={styles.stars}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Pressable key={n} onPress={() => setRating(n)}>
                <Text style={[styles.star, n <= rating && styles.starOn]}>★</Text>
              </Pressable>
            ))}
          </View>
          <TextInput
            style={styles.input}
            placeholder="Şərh (istəyə bağlı)"
            value={comment}
            onChangeText={setComment}
          />
          <Pressable
            style={styles.btn}
            onPress={() => submitReview(orderId, rating, comment || undefined).then(load)}
          >
            <Text style={styles.btnText}>Göndər</Text>
          </Pressable>
        </View>
      ) : null}

      {order.review ? (
        <Text style={styles.addr}>
          Reytinqiniz: {order.review.rating}★ {order.review.comment ?? ""}
        </Text>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: "#f4f4f5" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  title: { fontSize: 22, fontWeight: "800", color: "#18181b" },
  meta: { color: "#52525b" },
  addr: { color: "#71717a" },
  reviewBox: { backgroundColor: "#fff", padding: 14, borderRadius: 14, gap: 10 },
  reviewTitle: { fontWeight: "700" },
  stars: { flexDirection: "row", gap: 8 },
  star: { fontSize: 28, color: "#e4e4e7" },
  starOn: { color: "#fbbf24" },
  input: { borderWidth: 1, borderColor: "#e4e4e7", borderRadius: 10, padding: 10 },
  btn: { backgroundColor: "#009de0", padding: 12, borderRadius: 10, alignItems: "center" },
  btnText: { color: "#fff", fontWeight: "700" },
});