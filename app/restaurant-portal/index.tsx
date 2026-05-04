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

const STATUS_LABELS: Partial<Record<OrderStatus, string>> = {
  placed: "New order",
  accepted: "Accepted",
  preparing: "Preparing",
  ready: "Ready for pickup",
};

const STATUS_COLORS: Partial<Record<OrderStatus, string>> = {
  placed: "#F5A623",
  accepted: "#C0392B",
  preparing: "#8B5CF6",
  ready: "#10B981",
};

function OrderCard({ order }: { order: Order }) {
  const colors = useColors();
  const { updateOrderStatus } = useAppContext();
  const statusColor = STATUS_COLORS[order.status] ?? colors.mutedForeground;
  const statusLabel = STATUS_LABELS[order.status] ?? order.status;
  const next = NEXT_STATUS[order.status];
  const timeAgo = Math.floor((Date.now() - order.placedAt) / 60000);

  const handleAction = () => {
    if (!next) return;
    Alert.alert(
      next.label,
      `Update order to "${STATUS_LABELS[next.status] ?? next.status}"?`,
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
    <View style={[styles.orderCard, { backgroundColor: colors.card, borderRadius: colors.radius, borderLeftColor: statusColor }]}>
      <View style={styles.orderCardHeader}>
        <View>
          <Text style={[styles.orderAddress, { color: colors.foreground }]} numberOfLines={1}>
            {order.address}
          </Text>
          <Text style={[styles.orderTime, { color: colors.mutedForeground }]}>
            {timeAgo < 1 ? "Just now" : `${timeAgo} min ago`}
          </Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: statusColor + "20", borderRadius: 6 }]}>
          <Text style={[styles.statusText, { color: statusColor }]}>{statusLabel}</Text>
        </View>
      </View>
      <View style={[styles.divider, { backgroundColor: colors.border }]} />
      {order.items.map((item) => (
        <View key={item.menuItemId} style={styles.itemRow}>
          <Text style={[styles.itemQty, { color: colors.mutedForeground }]}>{item.quantity}x</Text>
          <Text style={[styles.itemName, { color: colors.foreground }]}>{item.menuItemName}</Text>
          <Text style={[styles.itemPrice, { color: colors.foreground }]}>${(item.menuItemPrice * item.quantity).toFixed(2)}</Text>
        </View>
      ))}
      <View style={styles.orderFooter}>
        <Text style={[styles.orderTotal, { color: colors.primary }]}>Total: ${order.total.toFixed(2)}</Text>
        {next && (
          <Pressable
            onPress={handleAction}
            style={[styles.actionBtn, { backgroundColor: colors.primary, borderRadius: 8 }]}
            testID={`action-${order.id}`}
          >
            <Text style={[styles.actionBtnText, { color: colors.primaryForeground }]}>{next.label}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

export default function RestaurantOrdersScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { orders } = useAppContext();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const activeOrders = orders.filter(
    (o) => o.status === "placed" || o.status === "accepted" || o.status === "preparing" || o.status === "ready"
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 16, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <View>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>Incoming Orders</Text>
          <Text style={[styles.headerSubtitle, { color: colors.mutedForeground }]}>
            {activeOrders.length} active order{activeOrders.length !== 1 ? "s" : ""}
          </Text>
        </View>
        <View style={[styles.statusIndicator, { backgroundColor: colors.success + "18", borderRadius: 16 }]}>
          <View style={[styles.statusDot, { backgroundColor: colors.success }]} />
          <Text style={[styles.statusIndicatorText, { color: colors.success }]}>Open</Text>
        </View>
      </View>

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
            <Feather name="bell" size={56} color={colors.border} />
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
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 24, fontFamily: "Inter_700Bold" },
  headerSubtitle: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  statusIndicator: { flexDirection: "row", alignItems: "center", paddingHorizontal: 10, paddingVertical: 6, gap: 6 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusIndicatorText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  listContent: { padding: 20, gap: 12 },
  orderCard: {
    padding: 16,
    borderLeftWidth: 4,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  orderCardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 },
  orderAddress: { fontSize: 15, fontFamily: "Inter_600SemiBold", maxWidth: "60%", flex: 1, marginRight: 8 },
  orderTime: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4 },
  statusText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  divider: { height: 1, marginBottom: 10 },
  itemRow: { flexDirection: "row", alignItems: "center", paddingVertical: 4, gap: 8 },
  itemQty: { fontSize: 13, fontFamily: "Inter_500Medium", width: 28 },
  itemName: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  itemPrice: { fontSize: 13, fontFamily: "Inter_500Medium" },
  orderFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 12 },
  orderTotal: { fontSize: 16, fontFamily: "Inter_700Bold" },
  actionBtn: { paddingHorizontal: 14, paddingVertical: 8 },
  actionBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  emptyState: { alignItems: "center", paddingTop: 80, gap: 10, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold" },
  emptySubtext: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
});
