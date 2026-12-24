import {
  AuthButton,
  AuthField,
  AuthFormError,
  AuthScreen,
  AuthSecondaryButton,
  clerkMessage,
  type TextInputRef,
  MIN_PASSWORD_LENGTH,
  validateEmail,
} from "@/components/AuthUI";
import { logger } from "@/lib/logger";
import { posthog } from "@/lib/posthog";
import { useSignUp } from "@clerk/expo";
import { Link, router } from "expo-router";
import { useRef, useState } from "react";
import { Text, View } from "react-native";

type Step = "details" | "verify";

const SignUp = () => {
  const { signUp, errors, fetchStatus } = useSignUp();
  const busy = fetchStatus === "fetching";

  const [step, setStep] = useState<Step>("details");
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
  const hasFieldError = !!(errors.fields.emailAddress || errors.fields.password || errors.fields.code);

  const onCreate = async () => {
    const next = {
      email: validateEmail(email),
      password:
        password.length >= MIN_PASSWORD_LENGTH ? undefined : `Use at least ${MIN_PASSWORD_LENGTH} characters.`,
    };
    setLocalErrors(next);
    setFormError(undefined);
    if (next.email || next.password) return;

    const emailAddress = email.trim();
    setSubmittedEmail(emailAddress);
    const { error } = await signUp.password({ emailAddress, password });
    if (error) return setFormError(clerkMessage(error));

    const sent = await signUp.verifications.sendEmailCode();
    if (sent.error) return setFormError(clerkMessage(sent.error));
    setStep("verify");
  };

  const onVerify = async () => {
    const trimmed = code.trim();
    if (!/^\d{6}$/.test(trimmed)) return setLocalErrors({ code: "Enter the 6-digit code from your email." });
    setLocalErrors({});
    setFormError(undefined);

    const { error } = await signUp.verifications.verifyEmailCode({ code: trimmed });
    if (error) return setFormError(clerkMessage(error));

    if (signUp.status !== "complete") {
      // ponytail: only email + password are collected; enable extra required fields in Clerk → add inputs here.
      return setFormError("Your account needs more details before it can be created. Please contact support.");
    }

    const done = await signUp.finalize({
      navigate: ({ session }) => {
        if (session?.currentTask) return;
        router.replace("/");
      },
    });
    if (done.error) {
      logger.warn("sign-up could not be finalized", { method: "email_password" });
      return setFormError(clerkMessage(done.error));
    }
    logger.info("user signed up", { method: "email_password" });
    posthog?.capture("user_signed_up", { method: "email_password" });
  };

  const onResend = async () => {
    setFormError(undefined);
    const { error } = await signUp.verifications.sendEmailCode();
    if (error) return setFormError(clerkMessage(error));
    setNotice("A new code is on its way.");
  };

  const onEditEmail = () => {
    setCode("");
    setNotice(undefined);
    setFormError(undefined);
    setLocalErrors({});
    setStep("details");
  };

  if (step === "verify") {
    return (
      <AuthScreen title="Verify your email" subtitle={`Enter the 6-digit code we sent to ${submittedEmail}.`}>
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
          <AuthButton label="Verify and create account" onPress={onVerify} loading={busy} />
          <AuthSecondaryButton label="Resend code" onPress={onResend} disabled={busy} />
        </View>
        <View className="auth-link-row">
          <Text className="auth-link-copy">Typo in your email?</Text>
          <Text className="auth-link" onPress={onEditEmail} accessibilityRole="link">Change it</Text>
        </View>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen title="Create your account" subtitle="Track every subscription and never miss a renewal again">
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
          error={localErrors.email ?? errors.fields.emailAddress?.message}
        />
        <AuthField
          ref={passwordRef}
          label="Password"
          value={password}
          onChangeText={setPassword}
          placeholder="Create a password"
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="go"
          onSubmitEditing={onCreate}
          helper={`At least ${MIN_PASSWORD_LENGTH} characters.`}
          error={localErrors.password ?? errors.fields.password?.message}
        />
        <AuthFormError message={hasFieldError ? undefined : formError} />
        <AuthButton label="Create account" onPress={onCreate} loading={busy} />
        <Text className="auth-helper text-center">We&apos;ll email you a code to confirm it&apos;s really you.</Text>
      </View>
      <View className="auth-link-row">
        <Text className="auth-link-copy">Already have an account?</Text>
        <Link href="/(auth)/sign-in" replace className="auth-link">Sign in</Link>
      </View>
    </AuthScreen>
  );
};

export default SignUp;
