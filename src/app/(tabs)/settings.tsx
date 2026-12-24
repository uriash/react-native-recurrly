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
      <Pressable className="sub-cancel mt-6" onPress={() => {
        logger.info("user signed out");
        posthog?.capture("user_signed_out");
        signOut();
      }} accessibilityRole="button">
        <Text className="sub-cancel-text">Sign out</Text>
      </Pressable>
    </SafeAreaView>
  )
}

export default Settings
