/**
 * Staff sign-in.
 *
 * The only staff surface that isn't role-gated by a session — so it IS the
 * gate. Email + password go to the Convex `auth:login` mutation, which returns a
 * 7-day token the provider stores in SecureStore. On success the navigator
 * swaps to the staff stack (RootNavigator reacts to `user`); on failure we show
 * the invalid-credentials string. No retry-count, no lockout — this is an
 * internal tool; the restaurant controls who has an account.
 */
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
} from "react-native";
import { useAuth } from "../../lib/convex";
import { useTheme } from "../../theme/ThemeContext";
import { useT } from "../../i18n";

export function LoginScreen() {
  const theme = useTheme();
  const { t } = useT();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit() {
    if (!email.trim() || !password) return;
    setBusy(true);
    setError(null);
    try {
      await login(email.trim(), password);
      // success swaps the navigator; nothing else to do
    } catch (e: any) {
      setError(e?.message ?? t("auth.invalid"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { backgroundColor: theme.colors.bg, padding: theme.space(6) },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <Text
          style={{
            color: theme.colors.text,
            fontFamily: theme.font.serif("bold"),
            fontSize: theme.text["3xl"],
            lineHeight: theme.text["3xl"] * theme.leading["3xl"],
            marginBottom: 24,
          }}
        >
          {t("auth.loginTitle")}
        </Text>

        <Field label={t("auth.email")}>
          <TextInput
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            inputMode="email"
            placeholder="you@fulala.test"
            placeholderTextColor={theme.colors.textMuted}
            style={[
              styles.input,
              { color: theme.colors.text, backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
            ]}
          />
        </Field>

        <Field label={t("auth.password")}>
          <TextInput
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            placeholder="••••••••"
            placeholderTextColor={theme.colors.textMuted}
            style={[
              styles.input,
              { color: theme.colors.text, backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
            ]}
          />
        </Field>

        {error ? (
          <Text style={[styles.error, { color: theme.colors.unavailable }]}>{error}</Text>
        ) : null}

        <Pressable
          onPress={onSubmit}
          disabled={busy}
          style={({ pressed }) => [
            styles.btn,
            {
              backgroundColor: busy ? theme.colors.textMuted : theme.colors.accent,
              borderRadius: theme.radius.md,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          {busy ? (
            <ActivityIndicator color={theme.colors.accentText} />
          ) : (
            <Text
              style={{
                color: theme.colors.accentText,
                fontFamily: theme.font.sans("semibold"),
                fontSize: theme.text.base,
                letterSpacing: theme.tracking.wide,
              }}
            >
              {t("auth.signIn")}
            </Text>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  const theme = useTheme();
  return (
    <View style={{ marginBottom: theme.space(4) }}>
      <Text style={{ color: theme.colors.textMuted, fontFamily: theme.font.sans("medium"), fontSize: theme.text.sm, marginBottom: 6 }}>
        {label}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: "center" },
  title: { marginBottom: 24 },
  label: { fontSize: 13, marginBottom: 6 },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 16,
  },
  btn: { minHeight: 48, alignItems: "center", justifyContent: "center", marginTop: 8 },
  btnText: { fontSize: 16 },
  error: { fontSize: 14, marginBottom: 12 },
});
