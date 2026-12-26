import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { CompositeScreenProps } from "@react-navigation/native";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useAuth } from "../../context/AuthContext";
import { theme } from "../../theme";
import type { MainTabParamList, RootStackParamList } from "../../navigation/types";
import { SocialAuthButtons } from "../../components/SocialAuthButtons";

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, "Profile">,
  NativeStackScreenProps<RootStackParamList>
>;

export function ProfileScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { isLoggedIn, signOut, onSignedIn } = useAuth();

  if (!isLoggedIn) {
    return (
      <View style={[styles.wrap, { paddingTop: insets.top + 16 }]}>
        <View style={[styles.hero, theme.shadow.soft]}>
          <View style={styles.heroCircle}>
            <Ionicons name="person" size={40} color={theme.colors.primary} />
          </View>
          <Text style={styles.heroTitle}>Hesabınız</Text>
          <Text style={styles.heroSub}>Google, Apple və ya telefon — sifariş üçün giriş edin</Text>
        </View>
        <SocialAuthButtons onSuccess={onSignedIn} />
        <Pressable style={styles.outlineBtn} onPress={() => navigation.navigate("Login")}>
          <Text style={styles.outlineText}>Telefonla daxil ol</Text>
        </Pressable>
        <Pressable onPress={() => navigation.navigate("Register")}>
          <Text style={styles.link}>Qeydiyyat</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.wrap, { paddingTop: insets.top + 16 }]}>
      <Text style={styles.section}>Hesab</Text>
      <Pressable style={[styles.menuRow, theme.shadow.card]} onPress={() => navigation.navigate("Orders")}>
        <View style={styles.iconBox}>
          <Ionicons name="receipt-outline" size={22} color={theme.colors.primary} />
        </View>
        <Text style={styles.menuText}>Sifarişlərim</Text>
        <Ionicons name="chevron-forward" size={20} color={theme.colors.textMuted} />
      </Pressable>
      <Pressable style={[styles.menuRow, theme.shadow.card]} onPress={signOut}>
        <View style={[styles.iconBox, { backgroundColor: "#FEE2E2" }]}>
          <Ionicons name="log-out-outline" size={22} color={theme.colors.danger} />
        </View>
        <Text style={[styles.menuText, { color: theme.colors.danger }]}>Çıxış</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg, padding: 20 },
  hero: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.xl,
    padding: 28,
    alignItems: "center",
    marginBottom: 24,
  },
  heroCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  heroTitle: { color: "#fff", fontSize: 22, fontWeight: "800", marginTop: 16 },
  heroSub: { color: "#FFE4CC", textAlign: "center", marginTop: 8, lineHeight: 22 },
  outlineBtn: {
    borderWidth: 2,
    borderColor: theme.colors.primary,
    padding: 16,
    borderRadius: theme.radius.md,
    alignItems: "center",
    marginTop: 12,
  },
  outlineText: { color: theme.colors.primary, fontWeight: "800" },
  link: { color: theme.colors.textMuted, textAlign: "center", marginTop: 16, fontWeight: "600" },
  section: { fontWeight: "800", fontSize: 22, marginBottom: 16 },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: theme.colors.surface,
    padding: 16,
    borderRadius: theme.radius.lg,
    marginBottom: 12,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: theme.colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  menuText: { flex: 1, fontWeight: "700", fontSize: 16 },
});