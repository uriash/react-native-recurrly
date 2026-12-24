import { useClerk, useUser } from "@clerk/expo";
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
      <Pressable className="sub-cancel mt-6" onPress={() => signOut()} accessibilityRole="button">
        <Text className="sub-cancel-text">Sign out</Text>
      </Pressable>
    </SafeAreaView>
  )
}

export default Settings
