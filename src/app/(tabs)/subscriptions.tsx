import SubscriptionCard from "@/components/SubscriptionCard";
import { colors } from "@/constants/theme";
import { posthog } from "@/lib/posthog";
import { useSubscriptions } from "@/lib/subscriptions";
import { styled } from "nativewind";
import { useState } from "react";
import { FlatList, Text, TextInput, View } from "react-native";
import { SafeAreaView as RNSafeAreaView } from "react-native-safe-area-context";

const SafeAreaView = styled(RNSafeAreaView);

const Subscriptions = () => {
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const { subscriptions } = useSubscriptions();

  const q = query.trim().toLowerCase();
  const results = subscriptions.filter((s) =>
    [s.name, s.category, s.plan].some((field) => field?.toLowerCase().includes(q))
  );

  return (
    <SafeAreaView className="flex-1 bg-background p-5">
      <Text className="list-title mb-4">Subscriptions</Text>
      {/* outside FlatList so the input keeps focus while typing */}
      <TextInput
        className="auth-input mb-5"
        placeholder="Search subscriptions"
        placeholderTextColor={colors.mutedForeground}
        value={query}
        onChangeText={setQuery}
        autoCorrect={false}
        clearButtonMode="while-editing"
        returnKeyType="search"
        accessibilityLabel="Search subscriptions"
      />
      <FlatList
        data={results}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <SubscriptionCard
            {...item}
            expanded={expandedId === item.id}
            onPress={() => {
              if (expandedId !== item.id) {
                posthog?.capture("subscription_expanded", {
                  subscription_id: item.id,
                  subscription_name: item.name,
                  category: item.category ?? null,
                  billing: item.billing,
                  status: item.status ?? null,
                  source: "subscriptions_screen",
                });
              }
              setExpandedId((id) => (id === item.id ? null : item.id));
            }}
          />
        )}
        extraData={expandedId}
        ItemSeparatorComponent={() => <View className="h-4" />}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <Text className="home-empty-state">
            {q ? `No subscriptions match "${query.trim()}".` : "No subscriptions yet."}
          </Text>
        }
        contentContainerClassName="pb-30"
      />
    </SafeAreaView>
  );
};

export default Subscriptions;
