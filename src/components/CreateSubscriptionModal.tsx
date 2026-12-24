import { AuthButton, AuthField } from "@/components/AuthUI";
import { icons } from "@/constants/icons";
import { parsePrice } from "@/lib/price";
import clsx from "clsx";
import dayjs from "dayjs";
import { getLocales } from "expo-localization";
import { useState } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, View } from "react-native";

const FREQUENCIES = ["Monthly", "Yearly"] as const;
type Frequency = (typeof FREQUENCIES)[number];

const CATEGORY_COLORS = {
  Entertainment: "#f8c8dc",
  "AI Tools": "#b8d4e3",
  "Developer Tools": "#e8def8",
  Design: "#f5c542",
  Productivity: "#b8e8d0",
  Cloud: "#cde4f7",
  Music: "#ffd6a5",
  Other: "#e5e5e5",
} as const;
type Category = keyof typeof CATEGORY_COLORS;
const CATEGORIES = Object.keys(CATEGORY_COLORS) as Category[];

type Props = {
  visible: boolean;
  onClose: () => void;
  onCreate: (subscription: Subscription) => void;
};

const CreateSubscriptionModal = ({ visible, onClose, onCreate }: Props) => {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [frequency, setFrequency] = useState<Frequency>("Monthly");
  const [category, setCategory] = useState<Category>("Other");

  const locale = getLocales()[0];
  const priceValue = parsePrice(price, locale?.decimalSeparator ?? undefined, locale?.digitGroupingSeparator ?? undefined);
  const priceError = price.trim() && priceValue === null ? "Enter a valid price, e.g. 12.50." : undefined;
  const isValid = name.trim().length > 0 && priceValue !== null;

  const reset = () => {
    setName("");
    setPrice("");
    setFrequency("Monthly");
    setCategory("Other");
  };

  const handleSubmit = () => {
    if (!isValid) return;
    const start = dayjs();
    onCreate({
      id: `${Date.now()}`,
      name: name.trim(),
      price: priceValue!,
      frequency,
      category,
      status: "active",
      startDate: start.toISOString(),
      renewalDate: start.add(1, frequency === "Monthly" ? "month" : "year").toISOString(),
      icon: icons.plus,
      billing: frequency,
      color: CATEGORY_COLORS[category],
    });
    reset();
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView className="modal-overlay" behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <Pressable className="flex-1" onPress={onClose} accessibilityLabel="Dismiss" />
        <View className="modal-container">
          <View className="modal-header">
            <Text className="modal-title" accessibilityRole="header">New Subscription</Text>
            <Pressable className="modal-close" onPress={onClose} accessibilityRole="button" accessibilityLabel="Close">
              <Text className="modal-close-text">✕</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerClassName="modal-body" keyboardShouldPersistTaps="handled">
            <AuthField label="Name" value={name} onChangeText={setName} placeholder="e.g. Netflix" />
            <AuthField label="Price" value={price} onChangeText={setPrice} placeholder="0.00" keyboardType="decimal-pad" error={priceError} />

            <View className="auth-field">
              <Text className="auth-label">Frequency</Text>
              <View className="picker-row">
                {FREQUENCIES.map((f) => (
                  <Pressable
                    key={f}
                    className={clsx("picker-option", frequency === f && "picker-option-active")}
                    onPress={() => setFrequency(f)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: frequency === f }}
                  >
                    <Text className={clsx("picker-option-text", frequency === f && "picker-option-text-active")}>{f}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View className="auth-field">
              <Text className="auth-label">Category</Text>
              <View className="category-scroll">
                {CATEGORIES.map((c) => (
                  <Pressable
                    key={c}
                    className={clsx("category-chip", category === c && "category-chip-active")}
                    onPress={() => setCategory(c)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: category === c }}
                  >
                    <Text className={clsx("category-chip-text", category === c && "category-chip-text-active")}>{c}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <AuthButton label="Add Subscription" onPress={handleSubmit} disabled={!isValid} />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default CreateSubscriptionModal;
