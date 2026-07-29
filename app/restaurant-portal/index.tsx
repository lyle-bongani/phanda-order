import { Feather, Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React from "react";
import {
  Alert,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppContext, type Order, type OrderStatus } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

const NEXT_STATUS: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  placed: { status: "accepted", label: "Accept Order" },
  accepted: { status: "preparing", label: "Start Preparing" },
  preparing: { status: "ready", label: "Mark Ready" },
};

const STATUS_CONFIG: Partial<Record<OrderStatus, { label: string; color: string; icon: keyof typeof Ionicons.glyphMap }>> = {
  placed: { label: "New order", color: "#F5A623", icon: "receipt-outline" },
  accepted: { label: "Accepted", color: "#1B3CC0", icon: "checkmark-circle-outline" },
  preparing: { label: "Preparing", color: "#8B5CF6", icon: "flame-outline" },
  ready: { label: "Ready", color: "#10B981", icon: "checkmark-done-outline" },
};

function timeAgoLabel(ts: number): string {
  const mins = Math.floor((Date.now() - ts) / 60000);
  if (mins < 1) return "Just now";
  if (mins === 1) return "1 min ago";
  return `${mins} min ago`;
}

function itemsSummary(order: Order): string {
  const all = order.items.map((i) => `${i.quantity}× ${i.menuItemName}`);
  if (all.length <= 2) return all.join(", ");
  return `${all[0]}, ${all[1]}, +${all.length - 2} more`;
}

function OrderCard({ order }: { order: Order }) {
  const colors = useColors();
  const { updateOrderStatus } = useAppContext();
  const cfg = STATUS_CONFIG[order.status];
  const statusColor = cfg?.color ?? colors.mutedForeground;
  const statusLabel = cfg?.label ?? order.status;
  const next = NEXT_STATUS[order.status];

  const handleAction = () => {
    if (!next) return;
    Alert.alert(
      next.label,
      `Move order to "${STATUS_CONFIG[next.status]?.label ?? next.status}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: next.label,
          onPress: () => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            updateOrderStatus(order.id, next.status);
          },
        },
      ]
    );
  };

  return (
    <View
      style={[
        styles.orderCard,
        { backgroundColor: colors.card, borderRadius: colors.radius },
      ]}
    >
      {/* Top status colour band */}
      <View style={[styles.statusBand, { backgroundColor: statusColor }]}>
        <Ionicons name={cfg?.icon ?? "receipt-outline"} size={13} color="#FFF" />
        <Text style={styles.statusBandText}>{statusLabel}</Text>
        <Text style={styles.statusBandTime}>{timeAgoLabel(order.placedAt)}</Text>
      </View>

      {/* Card body */}
      <View style={styles.cardBody}>
        {/* Address row */}
        <View style={styles.addressRow}>
          <Ionicons name="location-outline" size={14} color={colors.primary} />
          <Text style={[styles.addressText, { color: colors.foreground }]} numberOfLines={1}>
            {order.address}
          </Text>
        </View>

        {/* Items summary */}
        <Text style={[styles.itemsSummary, { color: colors.mutedForeground }]} numberOfLines={2}>
          {itemsSummary(order)}
        </Text>

        {/* Footer: total + payment badge */}
        <View style={styles.cardFooter}>
          <Text style={[styles.orderTotal, { color: colors.primary }]}>
            ${order.total.toFixed(2)}
          </Text>
          <View style={styles.cardFooterRight}>
            {order.paymentMethod && (
              <View style={[styles.paymentBadge, { backgroundColor: colors.secondary }]}>
                <Ionicons name="card-outline" size={11} color={colors.primary} />
                <Text style={[styles.paymentBadgeText, { color: colors.primary }]} numberOfLines={1}>
                  {order.paymentMethod}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Action button */}
        {next && (
          <Pressable
            onPress={handleAction}
            style={({ pressed }) => [
              styles.actionBtn,
              { backgroundColor: statusColor, borderRadius: 10, opacity: pressed ? 0.85 : 1 },
            ]}
            testID={`action-${order.id}`}
          >
            <Ionicons name={cfg?.icon ?? "arrow-forward"} size={15} color="#FFF" />
            <Text style={styles.actionBtnText}>{next.label}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

export default function RestaurantOrdersScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { orders, userProfile, restaurants } = useAppContext();
  const router = useRouter();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const verificationStatus = userProfile.verificationStatus ?? "unverified";
  const isVerified = verificationStatus === "verified";

  const restaurantId = userProfile.restaurantId ?? "r1";
  const myRestaurant = restaurants.find((r) => r.id === restaurantId);

  const activeOrders = orders.filter(
    (o) =>
      o.restaurantId === restaurantId &&
      (o.status === "placed" || o.status === "accepted" || o.status === "preparing" || o.status === "ready")
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 16, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>Incoming Orders</Text>
          {myRestaurant && (
            <Text style={[styles.headerSubtitle, { color: colors.mutedForeground }]}>
              {myRestaurant.name}
            </Text>
          )}
        </View>
        <View style={styles.headerRight}>
          {activeOrders.length > 0 && (
            <View style={[styles.countBadge, { backgroundColor: colors.primary }]}>
              <Text style={styles.countBadgeText}>{activeOrders.length}</Text>
            </View>
          )}
          <View style={[styles.openBadge, { backgroundColor: colors.success + "18" }]}>
            <View style={[styles.openDot, { backgroundColor: colors.success }]} />
            <Text style={[styles.openText, { color: colors.success }]}>Open</Text>
          </View>
        </View>
      </View>

      {/* Verification banner */}
      {!isVerified && (
        <Pressable
          onPress={() => router.push("/restaurant-portal/verify")}
          style={[
            styles.verifyBanner,
            {
              backgroundColor: verificationStatus === "pending" ? "#FFF8EC" : "#FEF2F2",
              borderBottomColor: verificationStatus === "pending" ? "#F5A623" : "#EF4444",
            },
          ]}
        >
          <Feather
            name={verificationStatus === "pending" ? "clock" : "alert-triangle"}
            size={14}
            color={verificationStatus === "pending" ? "#F5A623" : "#EF4444"}
          />
          <Text style={[styles.verifyBannerText, { color: verificationStatus === "pending" ? "#B45309" : "#B91C1C" }]}>
            {verificationStatus === "pending"
              ? "Restaurant verification under review"
              : "Complete restaurant verification to receive orders"}
          </Text>
          <Feather name="chevron-right" size={14} color="#9CA3AF" />
        </Pressable>
      )}

      <FlatList
        data={activeOrders}
        keyExtractor={(item) => item.id}
        scrollEnabled={!!activeOrders.length}
        renderItem={({ item }) => <OrderCard order={item} />}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + 80 + (Platform.OS === "web" ? 34 : 0) },
        ]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.muted }]}>
              <Feather name="bell" size={40} color={colors.mutedForeground} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No active orders</Text>
            <Text style={[styles.emptySubtext, { color: colors.mutedForeground }]}>
              New orders from customers will appear here automatically
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 22, fontFamily: "Inter_700Bold" },
  headerSubtitle: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  countBadge: { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  countBadgeText: { fontSize: 13, fontFamily: "Inter_700Bold", color: "#FFF" },
  openBadge: { flexDirection: "row", alignItems: "center", paddingHorizontal: 10, paddingVertical: 5, gap: 5, borderRadius: 20 },
  openDot: { width: 7, height: 7, borderRadius: 4 },
  openText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  verifyBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  verifyBannerText: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium" },
  listContent: { padding: 16, gap: 12 },
  orderCard: {
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  statusBand: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 9,
    gap: 6,
  },
  statusBandText: { flex: 1, fontSize: 12, fontFamily: "Inter_700Bold", color: "#FFF" },
  statusBandTime: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.8)" },
  cardBody: { padding: 14, gap: 8 },
  addressRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  addressText: { flex: 1, fontSize: 14, fontFamily: "Inter_600SemiBold" },
  itemsSummary: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18 },
  cardFooter: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 2 },
  orderTotal: { fontSize: 18, fontFamily: "Inter_700Bold" },
  cardFooterRight: { flexDirection: "row", alignItems: "center", gap: 6 },
  paymentBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    maxWidth: 130,
  },
  paymentBadgeText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 13,
    gap: 8,
    marginTop: 4,
  },
  actionBtnText: { fontSize: 14, fontFamily: "Inter_700Bold", color: "#FFF" },
  emptyState: { alignItems: "center", paddingTop: 80, gap: 12, paddingHorizontal: 40 },
  emptyIcon: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center" },
  emptyTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold" },
  emptySubtext: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
});
