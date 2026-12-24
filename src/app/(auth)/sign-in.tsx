import {
  AuthButton,
  AuthField,
  AuthFormError,
  AuthScreen,
  AuthSecondaryButton,
  clerkMessage,
  type TextInputRef,
  validateEmail,
} from "@/components/AuthUI";
import { logger } from "@/lib/logger";
import { posthog } from "@/lib/posthog";
import { useSignIn } from "@clerk/expo";
import { Link, router } from "expo-router";
import { useRef, useState } from "react";
import { Text, View } from "react-native";

type Step = "credentials" | "verify";

const SignIn = () => {
  const { signIn, errors, fetchStatus } = useSignIn();
  const busy = fetchStatus === "fetching";

  const [step, setStep] = useState<Step>("credentials");
  const [email, setEmail] = useState("");
  // The address actually sent to Clerk; the input can still change while the request is in flight.
  const [submittedEmail, setSubmittedEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [localErrors, setLocalErrors] = useState<{ email?: string; password?: string; code?: string }>({});
  const [formError, setFormError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const passwordRef = useRef<TextInputRef>(null);
  // Field-specific Clerk errors render under their input; only show the banner when none apply.
  const hasFieldError = !!(errors.fields.identifier || errors.fields.password || errors.fields.code);

  const finish = async () => {
    const { error } = await signIn.finalize({
      navigate: ({ session }) => {
        // ponytail: no session tasks are enabled; if they get enabled, route to a task screen here.
        if (session?.currentTask) return;
        router.replace("/");
      },
    });
    if (error) {
      logger.warn("sign-in could not be finalized", { method: "email_password" });
      return setFormError(clerkMessage(error));
    }
    logger.info("user signed in", { method: "email_password" });
    posthog?.capture("user_signed_in", { method: "email_password" });
  };

  // Clerk asks for an emailed code on new devices (client trust) or when email 2FA is on.
  const startEmailCode = async () => {
    const hasEmailCode = signIn.supportedSecondFactors.some((f) => f.strategy === "email_code");
    if (!hasEmailCode) {
      setFormError("This account needs a verification method this app doesn't support yet.");
      return;
    }
    const { error } = await signIn.mfa.sendEmailCode();
    if (error) return setFormError(clerkMessage(error));
    setStep("verify");
  };

  const onSignIn = async () => {
    const next = {
      email: validateEmail(email),
      password: password ? undefined : "Enter your password.",
    };
    setLocalErrors(next);
    setFormError(undefined);
    if (next.email || next.password) return;

    const emailAddress = email.trim();
    setSubmittedEmail(emailAddress);
    const { error } = await signIn.password({ emailAddress, password });
    if (error) return setFormError(clerkMessage(error));

    if (signIn.status === "complete") return finish();
    if (signIn.status === "needs_client_trust" || signIn.status === "needs_second_factor") return startEmailCode();
    setFormError("We couldn't finish signing you in. Please try again.");
  };

  const onVerify = async () => {
    const trimmed = code.trim();
    if (!/^\d{6}$/.test(trimmed)) return setLocalErrors({ code: "Enter the 6-digit code from your email." });
    setLocalErrors({});
    setFormError(undefined);

    const { error } = await signIn.mfa.verifyEmailCode({ code: trimmed });
    if (error) return setFormError(clerkMessage(error));
    if (signIn.status === "complete") return finish();
    setFormError("Verification didn't complete. Request a new code and try again.");
  };

  const onResend = async () => {
    setFormError(undefined);
    const { error } = await signIn.mfa.sendEmailCode();
    if (error) return setFormError(clerkMessage(error));
    setNotice("A new code is on its way.");
  };

  const onStartOver = async () => {
    await signIn.reset();
    setCode("");
    setNotice(undefined);
    setFormError(undefined);
    setLocalErrors({});
    setStep("credentials");
  };

  if (step === "verify") {
    return (
      <AuthScreen title="Check your inbox" subtitle={`We sent a 6-digit code to ${submittedEmail} to confirm it's you.`}>
        <View className="auth-form">
          <AuthField
            label="Verification code"
            value={code}
            onChangeText={(v) => setCode(v.replace(/\D/g, "").slice(0, 6))}
            placeholder="123456"
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="one-time-code"
            maxLength={6}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={onVerify}
            error={localErrors.code ?? errors.fields.code?.message}
          />
          <AuthFormError message={hasFieldError ? undefined : formError} />
          {notice && !formError && !hasFieldError ? <Text className="auth-helper">{notice}</Text> : null}
          <AuthButton label="Verify and continue" onPress={onVerify} loading={busy} />
          <AuthSecondaryButton label="Resend code" onPress={onResend} disabled={busy} />
        </View>
        <View className="auth-link-row">
          <Text className="auth-link-copy">Wrong account?</Text>
          <Text className="auth-link" onPress={onStartOver} accessibilityRole="link">Start over</Text>
        </View>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen title="Welcome back" subtitle="Sign in to continue managing your subscriptions">
      <View className="auth-form">
        <AuthField
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="Enter your email"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
          submitBehavior="submit"
          error={localErrors.email ?? errors.fields.identifier?.message}
        />
        <AuthField
          ref={passwordRef}
          label="Password"
          value={password}
          onChangeText={setPassword}
          placeholder="Enter your password"
          secureTextEntry
          autoCapitalize="none"
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={onSignIn}
          error={localErrors.password ?? errors.fields.password?.message}
        />
        <AuthFormError message={hasFieldError ? undefined : formError} />
        <AuthButton label="Sign in" onPress={onSignIn} loading={busy} />
      </View>
      <View className="auth-link-row">
        <Text className="auth-link-copy">New to Recurly?</Text>
        <Link href="/(auth)/sign-up" replace className="auth-link">Create an account</Link>
      </View>
    </AuthScreen>
  );
};

export default SignIn;
