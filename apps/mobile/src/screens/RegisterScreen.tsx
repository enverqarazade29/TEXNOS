import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { register, sendPhoneOtp } from "../api/client";
import type { RootStackParamList } from "../navigation/types";
import { useAuth } from "../context/AuthContext";
import { theme } from "../theme";
import { SocialAuthButtons } from "../components/SocialAuthButtons";

type Props = NativeStackScreenProps<RootStackParamList, "Register">;

export function RegisterScreen({ navigation }: Props) {
  const { onSignedIn } = useAuth();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("+994");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [devHint, setDevHint] = useState<string | null>(null);
  const [otpSent, setOtpSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);

  async function onSendOtp() {
    setError(null);
    setDevHint(null);
    setSendingOtp(true);
    try {
      const res = await sendPhoneOtp(phone, "register");
      setOtpSent(true);
      if (res.devCode) setDevHint(`Test kodu (SMS yoxdur): ${res.devCode}`);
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

  async function onRegister() {
    setError(null);
    if (!otpSent || code.length !== 6) {
      setError("Əvvəl təsdiq kodu göndərin və 6 rəqəmi daxil edin.");
      return;
    }
    setLoading(true);
    try {
      await register({ fullName: fullName.trim(), phone: phone.trim(), password, code: code.trim() });
      onSignedIn();
      navigation.goBack();
    } catch (e: unknown) {
      const msg =
        e && typeof e === "object" && "response" in e
          ? (e as { response?: { data?: { error?: string } } }).response?.data?.error
          : null;
      setError(msg ?? "Qeydiyyat alınmadı.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView style={styles.wrap} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <SocialAuthButtons
        onSuccess={() => {
          onSignedIn();
          navigation.goBack();
        }}
        onError={(m) => setError(m)}
        disabled={loading}
      />
      <Text style={styles.or}>və ya telefonla qeydiyyat</Text>
      <TextInput style={styles.input} placeholder="Ad, soyad" value={fullName} onChangeText={setFullName} />
      <TextInput style={styles.input} placeholder="Telefon" keyboardType="phone-pad" value={phone} onChangeText={setPhone} />
      <TextInput style={styles.input} placeholder="Şifrə" secureTextEntry value={password} onChangeText={setPassword} />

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
      <Text style={styles.note}>SMS hələ qoşulmayıb — kod API terminalında da görünür.</Text>

      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Pressable style={styles.btn} onPress={onRegister} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Hesab yarat</Text>}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },
  content: { padding: 24, paddingBottom: 40 },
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
  note: { color: theme.colors.textMuted, fontSize: 12, marginBottom: 12, lineHeight: 18 },
  btn: { backgroundColor: theme.colors.primary, borderRadius: theme.radius.md, padding: 16, alignItems: "center", marginTop: 8 },
  btnText: { color: "#fff", fontWeight: "800" },
  error: { color: theme.colors.danger, marginBottom: 8 },
  or: { textAlign: "center", color: theme.colors.textMuted, marginVertical: 20, fontWeight: "600" },
});