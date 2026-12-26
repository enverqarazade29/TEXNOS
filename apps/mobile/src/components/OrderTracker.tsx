import { StyleSheet, Text, View } from "react-native";

export type TrackStep = { key: string; label: string; done: boolean; current: boolean };

type Props = {
  steps: TrackStep[];
  status: string;
  estimatedReadyAt?: string | null;
  cancelReason?: string | null;
};

export function OrderTracker({ steps, status, estimatedReadyAt, cancelReason }: Props) {
  if (status === "CANCELLED") {
    return (
      <View style={styles.cancelBox}>
        <Text style={styles.cancelTitle}>Ləğv edildi</Text>
        {cancelReason ? <Text style={styles.cancelReason}>{cancelReason}</Text> : null}
      </View>
    );
  }

  const eta =
    estimatedReadyAt && status !== "DELIVERED"
      ? new Date(estimatedReadyAt).toLocaleTimeString("az-AZ", { hour: "2-digit", minute: "2-digit" })
      : null;

  return (
    <View style={styles.wrap}>
      {eta ? <Text style={styles.eta}>Təxmini hazırlıq: {eta}</Text> : null}
      {steps.map((s) => (
        <View key={s.key} style={styles.row}>
          <View style={[styles.dot, s.done && styles.dotDone, s.current && styles.dotCurrent]} />
          <Text style={[styles.label, s.current && styles.labelCurrent]}>{s.label}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  eta: { color: "#009de0", fontWeight: "600", marginBottom: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: "#e4e4e7" },
  dotDone: { backgroundColor: "#86efac" },
  dotCurrent: { backgroundColor: "#009de0", width: 12, height: 12, borderRadius: 6 },
  label: { color: "#a1a1aa", fontSize: 14 },
  labelCurrent: { color: "#18181b", fontWeight: "700" },
  cancelBox: { backgroundColor: "#fef2f2", padding: 12, borderRadius: 10 },
  cancelTitle: { color: "#b91c1c", fontWeight: "700" },
  cancelReason: { color: "#7f1d1d", marginTop: 4 },
});