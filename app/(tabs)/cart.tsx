import { Feather, Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";

import { useAppContext, type CartItem } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { ScreenTransition } from "@/components/ScreenTransition";

function CartItemRow({ item }: { item: CartItem }) {
  const colors = useColors();
  const { updateQuantity, removeFromCart } = useAppContext();

  const initials = item.menuItemName.slice(0, 1).toUpperCase();
  const hue = item.menuItemId.charCodeAt(0) % 360;
  const dotColor = `hsl(${hue},60%,50%)`;

  return (
    <View style={[styles.cartItem, { borderBottomColor: colors.border }]}>
      <View style={[styles.itemDot, { backgroundColor: dotColor + "22" }]}>
        <Text style={[styles.itemDotText, { color: dotColor }]}>{initials}</Text>
      </View>
      <View style={styles.itemInfo}>
        <Text style={[styles.itemName, { color: colors.foreground }]}>{item.menuItemName}</Text>
        <Text style={[styles.itemPrice, { color: colors.primary }]}>
          ${(item.menuItemPrice * item.quantity).toFixed(2)}
        </Text>
      </View>
      <View style={styles.qtyControls}>
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            if (item.quantity === 1) {
              removeFromCart(item.menuItemId);
            } else {
              updateQuantity(item.menuItemId, item.quantity - 1);
            }
          }}
          style={[styles.qtyBtn, { backgroundColor: colors.secondary, borderRadius: 8 }]}
          testID={`decrease-${item.menuItemId}`}
        >
          <Feather name={item.quantity === 1 ? "trash-2" : "minus"} size={14} color={item.quantity === 1 ? colors.destructive : colors.primary} />
        </Pressable>
        <Text style={[styles.qtyText, { color: colors.foreground }]}>{item.quantity}</Text>
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            updateQuantity(item.menuItemId, item.quantity + 1);
          }}
          style={[styles.qtyBtn, { backgroundColor: colors.primary, borderRadius: 8 }]}
          testID={`increase-${item.menuItemId}`}
        >
          <Feather name="plus" size={14} color={colors.primaryForeground} />
        </Pressable>
      </View>
    </View>
  );
}

const PAYMENT_METHODS = [
  { id: "cash", label: "Cash on Delivery", icon: "dollar-sign" as const, desc: "Pay when your order arrives" },
  { id: "ecocash", label: "EcoCash", icon: "smartphone" as const, desc: "Pay via EcoCash mobile money" },
  { id: "onemoney", label: "OneMoney", icon: "smartphone" as const, desc: "Pay via OneMoney mobile money" },
  { id: "paynow", label: "PayNow", icon: "zap" as const, desc: "Zimbabwe online payment gateway" },
  { id: "card", label: "Card (Coming soon)", icon: "credit-card" as const, desc: "Visa / Mastercard", disabled: true },
];

export default function CartScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { cart, cartTotal, cartRestaurantId, getRestaurant, placeOrder, clearCart, userProfile, addSavedAddress } = useAppContext();
  const [address, setAddress] = useState(() => userProfile.savedAddresses[0] ?? "");
  const [isPlacing, setIsPlacing] = useState(false);
  const [showSavedPicker, setShowSavedPicker] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState("cash");

  useEffect(() => {
    if (!address && userProfile.savedAddresses.length > 0) {
      setAddress(userProfile.savedAddresses[0]);
    }
  }, [userProfile.savedAddresses]);

  const restaurant = cartRestaurantId ? getRestaurant(cartRestaurantId) : null;
  const deliveryFee = restaurant?.deliveryFee ?? 0;
  const total = cartTotal + deliveryFee;
  const savedAddresses = userProfile.savedAddresses;

  const handlePlaceOrder = async () => {
    if (!address.trim()) {
      Alert.alert("Delivery address needed", "Please enter your delivery address.");
      return;
    }
    setIsPlacing(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const trimmed = address.trim();
    const pm = PAYMENT_METHODS.find((p) => p.id === selectedPayment);
    const orderId = placeOrder(trimmed, pm?.label ?? "Cash on Delivery");
    setIsPlacing(false);
    setAddress("");
    if (orderId) {
      router.replace(`/order/${orderId}`);
      if (!savedAddresses.includes(trimmed)) {
        setTimeout(() => {
          Alert.alert(
            "Save address?",
            `Save "${trimmed}" to your profile for faster checkout next time?`,
            [
              { text: "No thanks", style: "cancel" },
              { text: "Save", onPress: () => addSavedAddress(trimmed) },
            ]
          );
        }, 600);
      }
    }
  };

  if (cart.length === 0) {
    return (
      <ScreenTransition type="slideRight">
        <View style={[styles.container, { backgroundColor: colors.background }]}>
          <View style={styles.emptyState}>
            <Feather name="shopping-cart" size={48} color={colors.border} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Your cart is empty</Text>
            <Text style={[styles.emptySubtext, { color: colors.mutedForeground }]}>Add items from a restaurant to get started</Text>
            <Pressable
              onPress={() => router.push("/(tabs)")}
              style={[styles.browseBtn, { backgroundColor: colors.primary, borderRadius: colors.radius }]}
            >
              <Text style={[styles.browseBtnText, { color: colors.primaryForeground }]}>Browse Restaurants</Text>
            </Pressable>
          </View>
        </View>
      </ScreenTransition>
    );
  }

  return (
    <ScreenTransition type="slideRight">
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAwareScrollViewCompat
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 120 + (Platform.OS === "web" ? 14 : 0) }]}
        keyboardShouldPersistTaps="handled"
        bottomOffset={20}
      >
        <View style={[styles.section, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
          {cart.map((item) => (
            <CartItemRow key={item.menuItemId} item={item} />
          ))}
        </View>

        <View style={[styles.section, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Delivery address</Text>

          {savedAddresses.length > 0 && (
            <>
              <Pressable
                onPress={() => setShowSavedPicker((v) => !v)}
                style={[styles.savedAddressesToggle, { backgroundColor: colors.secondary, borderRadius: 8 }]}
                testID="saved-addresses-toggle"
              >
                <Ionicons name="bookmark-outline" size={15} color={colors.primary} />
                <Text style={[styles.savedAddressesToggleText, { color: colors.primary }]}>
                  {showSavedPicker ? "Hide saved addresses" : "Use a saved address"}
                </Text>
                <Feather name={showSavedPicker ? "chevron-up" : "chevron-down"} size={14} color={colors.primary} />
              </Pressable>

              {showSavedPicker && (
                <View style={[styles.savedList, { borderColor: colors.border }]}>
                  {savedAddresses.map((addr, i) => (
                    <Pressable
                      key={i}
                      onPress={() => {
                        setAddress(addr);
                        setShowSavedPicker(false);
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      }}
                      style={({ pressed }) => [
                        styles.savedListItem,
                        {
                          borderBottomColor: colors.border,
                          backgroundColor: address === addr ? colors.secondary : "transparent",
                          opacity: pressed ? 0.7 : 1,
                        },
                      ]}
                      testID={`saved-address-${i}`}
                    >
                      <Ionicons
                        name={address === addr ? "location" : "location-outline"}
                        size={15}
                        color={address === addr ? colors.primary : colors.mutedForeground}
                      />
                      <Text
                        style={[
                          styles.savedListItemText,
                          { color: address === addr ? colors.primary : colors.foreground },
                        ]}
                        numberOfLines={2}
                      >
                        {addr}
                      </Text>
                      {address === addr && <Feather name="check" size={14} color={colors.primary} />}
                    </Pressable>
                  ))}
                </View>
              )}
            </>
          )}

          <View style={[styles.addressInput, { backgroundColor: colors.muted, borderRadius: colors.radius, borderColor: colors.border }]}>
            <Ionicons name="location-outline" size={18} color={colors.mutedForeground} />
            <TextInput
              value={address}
              onChangeText={setAddress}
              placeholder="Enter your delivery address"
              placeholderTextColor={colors.mutedForeground}
              style={[styles.addressField, { color: colors.foreground }]}
              testID="address-input"
            />
            {address.trim() && !savedAddresses.includes(address.trim()) && (
              <Pressable
                onPress={() => addSavedAddress(address.trim())}
                hitSlop={8}
                testID="save-address-inline-btn"
              >
                <Ionicons name="bookmark-outline" size={16} color={colors.mutedForeground} />
              </Pressable>
            )}
          </View>
          {address.trim() && !savedAddresses.includes(address.trim()) && (
            <Text style={[styles.saveAddressHint, { color: colors.mutedForeground }]}>
              Tap the bookmark to save this address
            </Text>
          )}
        </View>

        <View style={[styles.section, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Payment method</Text>
          {PAYMENT_METHODS.map((method) => (
            <Pressable
              key={method.id}
              onPress={() => { if (!method.disabled) { setSelectedPayment(method.id); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } }}
              style={[
                styles.paymentRow,
                {
                  borderColor: selectedPayment === method.id ? colors.primary : colors.border,
                  backgroundColor: selectedPayment === method.id ? colors.secondary : colors.muted,
                  opacity: method.disabled ? 0.5 : 1,
                },
              ]}
            >
              <View style={[styles.paymentIconWrap, { backgroundColor: selectedPayment === method.id ? colors.primary : colors.border }]}>
                <Feather name={method.icon} size={16} color={selectedPayment === method.id ? "#FFF" : colors.mutedForeground} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.paymentLabel, { color: method.disabled ? colors.mutedForeground : colors.foreground }]}>{method.label}</Text>
                <Text style={[styles.paymentDesc, { color: colors.mutedForeground }]}>{method.desc}</Text>
              </View>
              {selectedPayment === method.id && <Feather name="check-circle" size={18} color={colors.primary} />}
            </Pressable>
          ))}
        </View>

        <View style={[styles.section, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Order summary</Text>
          <View style={styles.summaryRow}>
            <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Subtotal</Text>
            <Text style={[styles.summaryValue, { color: colors.foreground }]}>${cartTotal.toFixed(2)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Delivery fee</Text>
            <Text style={[styles.summaryValue, { color: colors.foreground }]}>${deliveryFee.toFixed(2)}</Text>
          </View>
          <View style={[styles.summaryRow, styles.totalRow, { borderTopColor: colors.border }]}>
            <Text style={[styles.totalLabel, { color: colors.foreground }]}>Total</Text>
            <Text style={[styles.totalValue, { color: colors.primary }]}>${total.toFixed(2)}</Text>
          </View>
        </View>
      </KeyboardAwareScrollViewCompat>

      <View style={[styles.footer, { backgroundColor: colors.card, borderTopColor: colors.border, paddingBottom: insets.bottom + (Platform.OS === "web" ? 70 : 0) }]}>
        <Pressable
          onPress={handlePlaceOrder}
          disabled={isPlacing}
          testID="place-order-btn"
          style={[
            styles.placeOrderBtn,
            { backgroundColor: isPlacing ? colors.mutedForeground : colors.primary, borderRadius: colors.radius },
          ]}
        >
          <Text style={[styles.placeOrderText, { color: colors.primaryForeground }]}>
            {isPlacing ? "Placing order..." : `Place Order · $${total.toFixed(2)}`}
          </Text>
        </Pressable>
      </View>
    </View>
    </ScreenTransition>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  emptyState: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold" },
  emptySubtext: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  browseBtn: { paddingHorizontal: 24, paddingVertical: 12, marginTop: 8 },
  browseBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  scrollContent: { padding: 20, gap: 12 },
  section: {
    padding: 16,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", marginBottom: 12 },
  cartItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  itemDot: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  itemDotText: { fontSize: 18, fontFamily: "Inter_700Bold" },
  itemInfo: { flex: 1 },
  itemName: { fontSize: 15, fontFamily: "Inter_500Medium", marginBottom: 3 },
  itemPrice: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  qtyControls: { flexDirection: "row", alignItems: "center", gap: 10 },
  qtyBtn: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  qtyText: { fontSize: 16, fontFamily: "Inter_600SemiBold", minWidth: 20, textAlign: "center" },
  savedAddressesToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 10,
    alignSelf: "flex-start",
  },
  savedAddressesToggleText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  savedList: {
    borderWidth: 1,
    borderRadius: 8,
    overflow: "hidden",
    marginBottom: 10,
  },
  savedListItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  savedListItemText: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  addressInput: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderWidth: 1,
    gap: 10,
  },
  addressField: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular", padding: 0 },
  saveAddressHint: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 6, marginLeft: 2 },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  summaryLabel: { fontSize: 14, fontFamily: "Inter_400Regular" },
  summaryValue: { fontSize: 14, fontFamily: "Inter_500Medium" },
  totalRow: { borderTopWidth: 1, paddingTop: 12, marginTop: 4, marginBottom: 0 },
  totalLabel: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  totalValue: { fontSize: 18, fontFamily: "Inter_700Bold" },
  footer: {
    padding: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
  },
  placeOrderBtn: { paddingVertical: 16, alignItems: "center" },
  placeOrderText: { fontSize: 16, fontFamily: "Inter_700Bold" },
  paymentRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 10,
    borderWidth: 1.5,
    gap: 12,
    marginBottom: 8,
  },
  paymentIconWrap: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  paymentLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  paymentDesc: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
});
