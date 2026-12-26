import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import * as WebBrowser from "expo-web-browser";
import * as Google from "expo-auth-session/providers/google";
import * as AppleAuthentication from "expo-apple-authentication";
import { Ionicons } from "@expo/vector-icons";
import { loginSocial } from "../api/client";
import { theme } from "../theme";
import {
  GOOGLE_ANDROID_CLIENT_ID,
  GOOGLE_IOS_CLIENT_ID,
  GOOGLE_WEB_CLIENT_ID,
  socialAuthConfigured,
} from "../config";

WebBrowser.maybeCompleteAuthSession();

type Props = {
  disabled?: boolean;
  onSuccess: () => void;
  onError?: (message: string) => void;
};

export function SocialAuthButtons({ disabled, onSuccess, onError }: Props) {
  const [busy, setBusy] = useState<"google" | "apple" | null>(null);

  const googleReady = !!(GOOGLE_WEB_CLIENT_ID || GOOGLE_IOS_CLIENT_ID || GOOGLE_ANDROID_CLIENT_ID);
  const [googleRequest, googleResponse, promptGoogle] = Google.useIdTokenAuthRequest({
    webClientId: GOOGLE_WEB_CLIENT_ID,
    iosClientId: GOOGLE_IOS_CLIENT_ID,
    androidClientId: GOOGLE_ANDROID_CLIENT_ID,
  });

  useEffect(() => {
    if (googleResponse?.type !== "success") return;
    const idToken = googleResponse.params.id_token;
    if (!idToken) {
      onError?.("Google token alınmadı");
      return;
    }
    setBusy("google");
    loginSocial("google", idToken)
      .then(() => onSuccess())
      .catch(() => onError?.("Google ilə giriş alınmadı"))
      .finally(() => setBusy(null));
  }, [googleResponse, onSuccess, onError]);

  async function onGooglePress() {
    if (!googleReady) {
      Alert.alert("Google", "Google girişi üçün EXPO_PUBLIC_GOOGLE_* client ID-ləri .env faylına əlavə edin.");
      return;
    }
    if (!googleRequest) {
      onError?.("Google hazır deyil — bir az gözləyin");
      return;
    }
    setBusy("google");
    try {
      await promptGoogle();
    } catch {
      onError?.("Google pəncərəsi açılmadı");
    } finally {
      setBusy(null);
    }
  }

  async function onApplePress() {
    if (Platform.OS !== "ios") {
      Alert.alert("Apple", "Apple ilə giriş hazırda yalnız iPhone-da işləyir.");
      return;
    }
    const available = await AppleAuthentication.isAvailableAsync();
    if (!available) {
      Alert.alert("Apple", "Bu cihazda Apple Sign In dəstəklənmir.");
      return;
    }
    setBusy("apple");
    try {
      const cred = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });
      if (!cred.identityToken) throw new Error("no token");
      const nameParts = [cred.fullName?.givenName, cred.fullName?.familyName].filter(Boolean);
      const fullName = nameParts.length ? nameParts.join(" ") : undefined;
      await loginSocial("apple", cred.identityToken, fullName);
      onSuccess();
    } catch (e: unknown) {
      const code = (e as { code?: string })?.code;
      if (code !== "ERR_REQUEST_CANCELED") onError?.("Apple ilə giriş alınmadı");
    } finally {
      setBusy(null);
    }
  }

  return (
    <View style={styles.wrap}>
      <Pressable
        style={styles.google}
        onPress={onGooglePress}
        disabled={disabled || busy !== null || !googleRequest}
      >
        {busy === "google" ? <ActivityIndicator /> : <GoogleLabel />}
      </Pressable>
      {Platform.OS === "ios" ? (
        <AppleAuthentication.AppleAuthenticationButton
          buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
          buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
          cornerRadius={12}
          style={styles.appleNative}
          onPress={onApplePress}
        />
      ) : null}
      {!socialAuthConfigured ? (
        <Text style={styles.note}>Google/Apple üçün Cloud konfiqurasiya lazımdır (aşağıda telefonla da girə bilərsiniz).</Text>
      ) : null}
    </View>
  );
}

function GoogleLabel() {
  return (
    <View style={styles.row}>
      <Ionicons name="logo-google" size={20} color="#4285F4" />
      <Text style={styles.googleText}>Google ilə davam et</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  google: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingVertical: 14,
    alignItems: "center",
  },
  googleText: { fontWeight: "700", fontSize: 16, color: theme.colors.text },
  appleNative: { width: "100%", height: 48 },
  note: { fontSize: 12, color: theme.colors.textMuted, textAlign: "center", lineHeight: 18 },
});