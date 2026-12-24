import { colors } from "@/constants/theme";
import clsx from "clsx";
import { styled } from "nativewind";
import type { ComponentRef, ReactNode, Ref } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { SafeAreaView as RNSafeAreaView } from "react-native-safe-area-context";

const SafeAreaView = styled(RNSafeAreaView);

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD_LENGTH = 8;

export const validateEmail = (value: string) => {
  if (!value.trim()) return "Enter your email address.";
  if (!EMAIL_PATTERN.test(value.trim())) return "Enter a valid email address.";
  return undefined;
};

export const AuthScreen = ({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) => (
  <SafeAreaView className="auth-safe-area">
    <KeyboardAvoidingView className="auth-screen" behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView
        className="auth-scroll"
        contentContainerClassName="auth-content"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="auth-brand-block">
          <View className="auth-logo-wrap">
            <View className="auth-logo-mark">
              <Text className="auth-logo-mark-text">R</Text>
            </View>
            <View>
              <Text className="auth-wordmark">Recurly</Text>
              <Text className="auth-wordmark-sub">Smart billing</Text>
            </View>
          </View>
          <Text className="auth-title" accessibilityRole="header">{title}</Text>
          <Text className="auth-subtitle">{subtitle}</Text>
        </View>
        <View className="auth-card">{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>
);

export type TextInputRef = ComponentRef<typeof TextInput>;
type AuthFieldProps = TextInputProps & { label: string; error?: string; helper?: string; ref?: Ref<TextInputRef> };

export const AuthField = ({ label, error, helper, ref, ...inputProps }: AuthFieldProps) => (
  <View className="auth-field">
    <Text className="auth-label">{label}</Text>
    <TextInput
      ref={ref}
      className={clsx("auth-input", error && "auth-input-error")}
      placeholderTextColor={colors.mutedForeground}
      accessibilityLabel={label}
      accessibilityHint={error ?? helper}
      {...inputProps}
    />
    {error ? <Text className="auth-error">{error}</Text> : helper ? <Text className="auth-helper">{helper}</Text> : null}
  </View>
);

export const AuthButton = ({ label, onPress, loading, disabled }: { label: string; onPress: () => void; loading?: boolean; disabled?: boolean }) => {
  const inactive = loading || disabled;
  return (
    <Pressable
      className={clsx("auth-button", inactive && "auth-button-disabled")}
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
    >
      {loading ? <ActivityIndicator color={colors.primary} /> : <Text className="auth-button-text">{label}</Text>}
    </Pressable>
  );
};

export const AuthSecondaryButton = ({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) => (
  <Pressable className="auth-secondary-button" onPress={onPress} disabled={disabled} accessibilityRole="button">
    <Text className="auth-secondary-button-text">{label}</Text>
  </Pressable>
);

export const AuthFormError = ({ message }: { message?: string }) =>
  message ? <Text className="auth-error" accessibilityRole="alert">{message}</Text> : null;

/** Field-level message if Clerk attached one, else the request's top-level message. */
export const clerkMessage = (error: unknown) =>
  error && typeof error === "object" && "message" in error && typeof error.message === "string"
    ? ((error as { longMessage?: string }).longMessage ?? error.message)
    : "Something went wrong. Please try again.";
