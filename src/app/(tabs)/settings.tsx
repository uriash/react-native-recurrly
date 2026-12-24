import { useClerk, useUser } from "@clerk/expo";
import { logger } from "@/lib/logger";
import { posthog } from "@/lib/posthog";
import { styled } from "nativewind";
import { Pressable, Text } from 'react-native';
import { SafeAreaView as RNSafeAreaView } from "react-native-safe-area-context";
const SafeAreaView = styled(RNSafeAreaView);

const Settings = () => {
  const { signOut } = useClerk();
  const { user } = useUser();

  return (
    <SafeAreaView className="flex-1 bg-background p-5">
      <Text className="list-title">Settings</Text>
      <Text className="auth-helper mt-2">{user?.primaryEmailAddress?.emailAddress}</Text>
      <Pressable className="sub-cancel mt-6" onPress={async () => {
        // ponytail: attempt-only event. A post-signOut "success" event would race the layout's
        // posthog.reset() and could land on the new anonymous ID; add one only if a funnel needs it.
        logger.info("user sign out requested");
        posthog?.capture("user_sign_out_requested");
        try {
          await signOut();
        } catch (e) {
          logger.error("user sign out failed", { message: e instanceof Error ? e.message : String(e) });
        }
      }} accessibilityRole="button">
        <Text className="sub-cancel-text">Sign out</Text>
      </Pressable>
    </SafeAreaView>
  )
}

export default Settings
