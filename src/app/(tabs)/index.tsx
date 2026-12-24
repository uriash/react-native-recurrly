import { useUser } from "@clerk/expo";
import CreateSubscriptionModal from "@/components/CreateSubscriptionModal";
import ListHeading from "@/components/ListHeading";
import SubscriptionCard from "@/components/SubscriptionCard";
import UpcomingSubscriptionCard from "@/components/UpcomingSubscriptionCard";
import { HOME_BALANCE, UPCOMING_SUBSCRIPTIONS } from "@/constants/data";
import { icons } from "@/constants/icons";
import images from "@/constants/images";
import { posthog } from "@/lib/posthog";
import { useSubscriptions } from "@/lib/subscriptions";
import { formatCurrency } from "@/lib/utils";
import dayjs from "dayjs";
import { styled } from "nativewind";
import { useState } from "react";
import { FlatList, Image, Pressable, Text, View } from "react-native";
import { SafeAreaView as RNSafeAreaView } from "react-native-safe-area-context";

const SafeAreaView = styled(RNSafeAreaView);

export default function Index() {
  const [expandedSubscriptionId, setexpandedSubscriptionId] = useState<string | null>(null);
  const { subscriptions, addSubscription } = useSubscriptions();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const { user } = useUser();
  const displayName = user?.fullName || user?.primaryEmailAddress?.emailAddress || "";
  return (
    <SafeAreaView className="flex-1 bg-background p-5">
        <FlatList 
          ListHeaderComponent={()=>(
            <>
              <View className="home-header">
              <View className="home-user">
                <Image source={user?.imageUrl ? { uri: user.imageUrl } : images.avatar} className="home-avatar"/>
                <Text className="home-user-name" numberOfLines={1}>{displayName}</Text>
              </View>
              <Pressable onPress={()=>setIsCreateOpen(true)} accessibilityRole="button" accessibilityLabel="Add subscription" hitSlop={8}>
                <Image source={icons.add} className="home-add-icon"/>
              </Pressable>
              </View>
              <View className="home-balance-card">
                <Text className="home-balance-label">Balance</Text>
                <View className="home-balance-row">
                  <Text className="home-balance-amount">
                    {formatCurrency(HOME_BALANCE.amount)}
                  </Text>
                  <Text className="home-balance-date">
                    {dayjs(HOME_BALANCE.nextRenewalDate).format('MM/DD')}
                  </Text>
                </View>
              </View>
              <View className="mb-5">
              <ListHeading title="Upcoming"/>
              <FlatList 
              data={UPCOMING_SUBSCRIPTIONS}
              renderItem={({item}) => (
                <UpcomingSubscriptionCard {... item}/>
              )}
              keyExtractor={(item)=>item.id}
              horizontal
              showsHorizontalScrollIndicator={false}
              ListEmptyComponent={<Text className="home-empty-state">No upcoming renewals yet.</Text>}
              />
            </View>
            <ListHeading title="All Subscriptions"/>
            </>
          )}
          data={subscriptions}
          keyExtractor={(item)=>item.id}
          renderItem={({item}) => (
          <SubscriptionCard 
            {... item} 
            expanded={expandedSubscriptionId===item.id}
            onPress={()=>{
              if (expandedSubscriptionId !== item.id) {
                posthog?.capture("subscription_expanded", {
                  subscription_id: item.id,
                  subscription_name: item.name,
                  category: item.category ?? null,
                  billing: item.billing,
                  status: item.status ?? null,
                });
              }
              setexpandedSubscriptionId((currentId)=>(currentId === item.id ? null : item.id));
            }} 
          />
        )}
        extraData={expandedSubscriptionId}
        ItemSeparatorComponent={()=><View className="h-4"/>}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={<Text className="home-empty-state">No subscriptions yet.</Text>}
        contentContainerClassName="pb-30"
        />
        <CreateSubscriptionModal
          visible={isCreateOpen}
          onClose={()=>setIsCreateOpen(false)}
          onCreate={(subscription)=>{
            posthog?.capture("subscription_created", {
              subscription_id: subscription.id,
              subscription_name: subscription.name,
              category: subscription.category ?? null,
              billing: subscription.billing,
              status: subscription.status ?? null,
              price: subscription.price,
            });
            addSubscription(subscription);
          }}
        />

    </SafeAreaView>
  );
}