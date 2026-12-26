import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { login, loginWithOtp, sendPhoneOtp } from "../api/client";
import type { RootStackParamList } from "../navigation/types";
import { navigateAfterLogin } from "../navigation/afterLogin";
import { useAuth } from "../context/AuthContext";
import { theme } from "../theme";
import { SocialAuthButtons } from "../components/SocialAuthButtons";

type Props = NativeStackScreenProps<RootStackParamList, "Login">;

export function LoginScreen({ navigation, route }: Props) {
  const afterLogin = route.params?.afterLogin;
  const { onSignedIn } = useAuth();
  const [mode, setMode] = useState<"password" | "otp">("password");
  const [phone, setPhone] = useState("+994");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [devHint, setDevHint] = useState<string | null>(null);
  const [otpSent, setOtpSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);

  function completeAuth() {
    onSignedIn();
    navigateAfterLogin(navigation, afterLogin);
  }

  async function onSendOtp() {
    setError(null);
    setDevHint(null);
    setSendingOtp(true);
    try {
      const res = await sendPhoneOtp(phone, "login");
      setOtpSent(true);
      if (res.devCode) setDevHint(`Test kodu: ${res.devCode}`);
    } catch (e: unknown) {
      const msg =
        e && typeof e === "object" && "response" in e
          ? (e as { response?: { data?: { error?: string } } }).response?.data?.error
          : null;
      setError(msg ?? "Kod göndərilmədi.");
    } finally {
      setSendingOtp(false);
    }
  }

  async function onLogin() {
    setError(null);
    setLoading(true);
    try {
      if (mode === "password") {
        await login(phone.trim(), password);
      } else {
        if (!otpSent || code.length !== 6) {
          setError("Təsdiq kodu göndərin və daxil edin.");
          setLoading(false);
          return;
        }
        await loginWithOtp(phone, code);
      }
      completeAuth();
    } catch (e: unknown) {
      const msg =
        e && typeof e === "object" && "response" in e
          ? (e as { response?: { data?: { error?: string } } }).response?.data?.error
          : null;
      setError(msg ?? "Giriş alınmadı.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView style={styles.wrap} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Xoş gəldiniz</Text>
      <Text style={styles.hint}>Hesabınızı seçin — bir toxunuşla Google və ya Apple</Text>

      <SocialAuthButtons onSuccess={completeAuth} onError={(m) => setError(m)} disabled={loading} />

      <View style={styles.divider}>
        <View style={styles.line} />
        <Text style={styles.or}>və ya telefonla</Text>
        <View style={styles.line} />
      </View>

      <View style={styles.modeRow}>
        <Pressable
          style={[styles.modeChip, mode === "password" && styles.modeChipOn]}
          onPress={() => setMode("password")}
        >
          <Text style={[styles.modeChipText, mode === "password" && styles.modeChipTextOn]}>Şifrə</Text>
        </Pressable>
        <Pressable style={[styles.modeChip, mode === "otp" && styles.modeChipOn]} onPress={() => setMode("otp")}>
          <Text style={[styles.modeChipText, mode === "otp" && styles.modeChipTextOn]}>SMS kod</Text>
        </Pressable>
      </View>

      <TextInput style={styles.input} placeholder="Telefon" keyboardType="phone-pad" value={phone} onChangeText={setPhone} />
      {mode === "password" ? (
        <TextInput style={styles.input} placeholder="Şifrə" secureTextEntry value={password} onChangeText={setPassword} />
      ) : (
        <>
          <View style={styles.otpRow}>
            <TextInput
              style={[styles.input, styles.otpInput]}
              placeholder="6 rəqəmli kod"
              keyboardType="number-pad"
              maxLength={6}
              value={code}
              onChangeText={setCode}
            />
            <Pressable style={styles.otpBtn} onPress={onSendOtp} disabled={sendingOtp}>
              {sendingOtp ? (
                <ActivityIndicator color={theme.colors.primary} />
              ) : (
                <Text style={styles.otpBtnText}>{otpSent ? "Yenidən" : "Kod göndər"}</Text>
              )}
            </Pressable>
          </View>
          {devHint ? <Text style={styles.devHint}>{devHint}</Text> : null}
        </>
      )}

      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Pressable style={styles.btn} onPress={onLogin} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Daxil ol</Text>}
      </Pressable>
      <Pressable onPress={() => navigation.navigate("Register")}>
        <Text style={styles.link}>Yeni hesab (telefonla)</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },
  content: { padding: 24, paddingBottom: 40 },
  title: { fontSize: 26, fontWeight: "800", color: theme.colors.text, marginBottom: 8 },
  hint: { color: theme.colors.textMuted, marginBottom: 20, lineHeight: 22 },
  divider: { flexDirection: "row", alignItems: "center", gap: 12, marginVertical: 24 },
  line: { flex: 1, height: 1, backgroundColor: theme.colors.border },
  or: { color: theme.colors.textMuted, fontSize: 13, fontWeight: "600" },
  modeRow: { flexDirection: "row", gap: 8, marginBottom: 12 },
  modeChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: "center",
  },
  modeChipOn: { borderColor: theme.colors.primary, backgroundColor: "#fff7ed" },
  modeChipText: { fontWeight: "600", color: theme.colors.textMuted },
  modeChipTextOn: { color: theme.colors.primary },
  input: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  otpRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 },
  otpInput: { flex: 1, marginBottom: 0 },
  otpBtn: {
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    minWidth: 110,
    alignItems: "center",
  },
  otpBtnText: { color: theme.colors.primary, fontWeight: "700", fontSize: 13 },
  devHint: { color: theme.colors.primary, fontWeight: "600", marginBottom: 8, fontSize: 13 },
  btn: { backgroundColor: theme.colors.primary, borderRadius: theme.radius.md, padding: 16, alignItems: "center", marginTop: 8 },
  btnText: { color: "#fff", fontWeight: "800" },
  link: { color: theme.colors.primary, textAlign: "center", marginTop: 20, fontWeight: "600" },
  error: { color: theme.colors.danger, marginBottom: 8 },
});