import { StyleSheet, View } from "react-native";
import MapView, { Marker } from "react-native-maps";

type Props = {
  restaurantLat?: number | null;
  restaurantLng?: number | null;
  deliveryLat?: number | null;
  deliveryLng?: number | null;
  courierLat?: number | null;
  courierLng?: number | null;
};

export function DeliveryMap({
  restaurantLat,
  restaurantLng,
  deliveryLat,
  deliveryLng,
  courierLat,
  courierLng,
}: Props) {
  const center = {
    latitude: courierLat ?? deliveryLat ?? restaurantLat ?? 39.8699,
    longitude: courierLng ?? deliveryLng ?? restaurantLng ?? 48.0599,
  };

  return (
    <View style={styles.wrap}>
      <MapView style={styles.map} initialRegion={{ ...center, latitudeDelta: 0.06, longitudeDelta: 0.06 }}>
        {restaurantLat != null && restaurantLng != null ? (
          <Marker coordinate={{ latitude: restaurantLat, longitude: restaurantLng }} title="Restoran" pinColor="#009de0" />
        ) : null}
        {deliveryLat != null && deliveryLng != null ? (
          <Marker coordinate={{ latitude: deliveryLat, longitude: deliveryLng }} title="Ünvan" />
        ) : null}
        {courierLat != null && courierLng != null ? (
          <Marker coordinate={{ latitude: courierLat, longitude: courierLng }} title="Kuryer" pinColor="#22c55e" />
        ) : null}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: 220, borderRadius: 14, overflow: "hidden" },
  map: { flex: 1 },
});