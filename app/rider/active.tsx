import { Feather, Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppContext } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import DeliveryMap from "@/components/DeliveryMap";

export default function ActiveDeliveryScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { activeJob, updateJobStatus, orders } = useAppContext();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const order = activeJob ? orders.find((o) => o.id === activeJob.orderId) : null;

  if (!activeJob) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { paddingTop: topPad + 16, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>Active Delivery</Text>
        </View>
        <View style={styles.emptyState}>
          <View style={[styles.emptyIcon, { backgroundColor: colors.muted }]}>
            <Ionicons name="bicycle-outline" size={48} color={colors.mutedForeground} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No active delivery</Text>
          <Text style={[styles.emptySubtext, { color: colors.mutedForeground }]}>
            Accept a job from the Jobs tab to start delivering
          </Text>
        </View>
      </View>
    );
  }

  const isPickedUp = activeJob.status === "picked_up";

  const handlePickedUp = () => {
    Alert.alert(
      "Confirm pickup",
      `Have you picked up the order from ${activeJob.restaurantName}?`,
      [
        { text: "Not yet", style: "cancel" },
        {
          text: "Yes, picked up",
          onPress: () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            updateJobStatus(activeJob.id, "picked_up");
          },
        },
      ]
    );
  };

  const handleDelivered = () => {
    Alert.alert(
      "Confirm delivery",
      "Have you delivered the order to the customer?",
      [
        { text: "Not yet", style: "cancel" },
        {
          text: "Yes, delivered",
          onPress: () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            updateJobStatus(activeJob.id, "delivered");
          },
        },
      ]
    );
  };

  const statusColor = isPickedUp ? colors.success : colors.accent;
  const statusLabel = isPickedUp ? "Heading to customer" : "Go to restaurant";
  const statusIcon: keyof typeof Ionicons.glyphMap = isPickedUp ? "navigate-outline" : "restaurant-outline";

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 16, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>Active Delivery</Text>
          <Text style={[styles.headerSubtitle, { color: colors.mutedForeground }]}>
            {activeJob.restaurantName}
          </Text>
        </View>
        <View style={[styles.earningsPill, { backgroundColor: colors.success + "18" }]}>
          <Text style={[styles.earningsPillLabel, { color: colors.success }]}>Earning</Text>
          <Text style={[styles.earningsPillValue, { color: colors.success }]}>
            ${activeJob.earnings.toFixed(2)}
          </Text>
        </View>
      </View>

      {/* Status banner */}
      <View style={[styles.statusBanner, { backgroundColor: statusColor }]}>
        <Ionicons name={statusIcon} size={20} color="#FFF" />
        <Text style={styles.statusBannerText}>{statusLabel}</Text>
        <View style={[styles.stepBadge, { backgroundColor: "rgba(255,255,255,0.25)" }]}>
          <Text style={styles.stepBadgeText}>Step {isPickedUp ? "2" : "1"} / 2</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 110 + (Platform.OS === "web" ? 34 : 0) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Map */}
        <DeliveryMap
          restaurantId={order?.restaurantId ?? "r1"}
          restaurantName={activeJob.restaurantName}
          deliveryAddress={activeJob.deliveryAddress}
          height={190}
        />

        {/* Route card */}
        <View style={[styles.routeCard, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
          <Text style={[styles.cardTitle, { color: colors.foreground }]}>Delivery route</Text>

          <View style={styles.routeStop}>
            <View style={[styles.routeStopIcon, { backgroundColor: colors.secondary }]}>
              <Ionicons name="restaurant-outline" size={18} color={colors.primary} />
            </View>
            <View style={styles.routeStopInfo}>
              <Text style={[styles.routeStopTag, { color: colors.primary }]}>PICKUP FROM</Text>
              <Text style={[styles.routeStopName, { color: colors.foreground }]}>{activeJob.restaurantName}</Text>
              <Text style={[styles.routeStopAddr, { color: colors.mutedForeground }]}>{activeJob.restaurantAddress}</Text>
            </View>
            {!isPickedUp && (
              <View style={[styles.currentStepDot, { backgroundColor: colors.primary }]} />
            )}
          </View>

          <View style={[styles.routeConnector, { borderColor: colors.border }]} />

          <View style={styles.routeStop}>
            <View style={[styles.routeStopIcon, { backgroundColor: colors.accent + "20" }]}>
              <Ionicons name="home-outline" size={18} color={colors.accent} />
            </View>
            <View style={styles.routeStopInfo}>
              <Text style={[styles.routeStopTag, { color: colors.accent }]}>DELIVER TO</Text>
              <Text style={[styles.routeStopAddr, { color: colors.foreground }]}>{activeJob.deliveryAddress}</Text>
            </View>
            {isPickedUp && (
              <View style={[styles.currentStepDot, { backgroundColor: colors.accent }]} />
            )}
          </View>
        </View>

        {/* Order items */}
        {order && (
          <View style={[styles.itemsCard, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
            <View style={styles.itemsCardHeader}>
              <Text style={[styles.cardTitle, { color: colors.foreground }]}>
                Order contents
              </Text>
              <View style={[styles.itemCountChip, { backgroundColor: colors.secondary }]}>
                <Text style={[styles.itemCountChipText, { color: colors.primary }]}>
                  {activeJob.itemCount} item{activeJob.itemCount !== 1 ? "s" : ""}
                </Text>
              </View>
            </View>
            {order.items.map((item) => (
              <View key={item.menuItemId} style={[styles.orderItem, { borderBottomColor: colors.border }]}>
                <View style={[styles.orderItemDot, { backgroundColor: colors.primary + "20" }]}>
                  <Text style={[styles.orderItemDotText, { color: colors.primary }]}>
                    {item.quantity}
                  </Text>
                </View>
                <Text style={[styles.orderItemName, { color: colors.foreground }]}>{item.menuItemName}</Text>
                <Text style={[styles.orderItemPrice, { color: colors.mutedForeground }]}>
                  ${(item.menuItemPrice * item.quantity).toFixed(2)}
                </Text>
              </View>
            ))}
            {order.paymentMethod && (
              <View style={[styles.paymentRow, { borderTopColor: colors.border }]}>
                <Ionicons name="card-outline" size={14} color={colors.mutedForeground} />
                <Text style={[styles.paymentText, { color: colors.mutedForeground }]}>
                  {order.paymentMethod}
                </Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Fixed bottom action bar */}
      <View
        style={[
          styles.bottomBar,
          {
            backgroundColor: colors.card,
            borderTopColor: colors.border,
            paddingBottom: insets.bottom + (Platform.OS === "web" ? 16 : 12),
          },
        ]}
      >
        {!isPickedUp ? (
          <Pressable
            onPress={handlePickedUp}
            style={({ pressed }) => [
              styles.actionBtn,
              { backgroundColor: colors.primary, borderRadius: colors.radius, opacity: pressed ? 0.85 : 1 },
            ]}
            testID="pickup-btn"
          >
            <Feather name="package" size={19} color="#FFF" />
            <Text style={styles.actionBtnText}>Mark as Picked Up</Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={handleDelivered}
            style={({ pressed }) => [
              styles.actionBtn,
              { backgroundColor: colors.success, borderRadius: colors.radius, opacity: pressed ? 0.85 : 1 },
            ]}
            testID="deliver-btn"
          >
            <Feather name="check-circle" size={19} color="#FFF" />
            <Text style={styles.actionBtnText}>Mark as Delivered</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 22, fontFamily: "Inter_700Bold" },
  headerSubtitle: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  earningsPill: {
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  earningsPillLabel: { fontSize: 10, fontFamily: "Inter_500Medium" },
  earningsPillValue: { fontSize: 20, fontFamily: "Inter_700Bold" },
  statusBanner: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 10,
  },
  statusBannerText: { flex: 1, fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#FFF" },
  stepBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  stepBadgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#FFF" },
  scrollContent: { padding: 16, gap: 12 },
  routeCard: {
    padding: 16,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  cardTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", marginBottom: 14 },
  routeStop: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  routeStopIcon: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
  routeStopInfo: { flex: 1 },
  routeStopTag: { fontSize: 10, fontFamily: "Inter_700Bold", letterSpacing: 0.8, marginBottom: 2 },
  routeStopName: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  routeStopAddr: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  routeConnector: {
    borderLeftWidth: 2,
    borderStyle: "dashed",
    height: 22,
    marginLeft: 18,
    marginVertical: 6,
  },
  currentStepDot: { width: 10, height: 10, borderRadius: 5, marginTop: 6 },
  itemsCard: {
    padding: 16,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  itemsCardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  itemCountChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  itemCountChipText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  orderItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    gap: 10,
  },
  orderItemDot: { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  orderItemDotText: { fontSize: 13, fontFamily: "Inter_700Bold" },
  orderItemName: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  orderItemPrice: { fontSize: 13, fontFamily: "Inter_500Medium" },
  paymentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingTop: 10,
    marginTop: 4,
    borderTopWidth: 1,
  },
  paymentText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    gap: 10,
  },
  actionBtnText: { fontSize: 16, fontFamily: "Inter_700Bold", color: "#FFF" },
  emptyState: { flex: 1, alignItems: "center", justifyContent: "center", gap: 14, paddingHorizontal: 40 },
  emptyIcon: { width: 88, height: 88, borderRadius: 44, alignItems: "center", justifyContent: "center" },
  emptyTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold" },
  emptySubtext: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
});
