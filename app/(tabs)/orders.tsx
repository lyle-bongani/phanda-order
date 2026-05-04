import { Feather, Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import {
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
import { ScreenTransition } from "@/components/ScreenTransition";

const STATUS_CONFIG: Record<OrderStatus, { label: string; color: string; icon: keyof typeof Ionicons.glyphMap }> = {
  placed: { label: "Order placed", color: "#F5A623", icon: "receipt-outline" },
  accepted: { label: "Accepted", color: "#C0392B", icon: "checkmark-circle-outline" },
  preparing: { label: "Preparing", color: "#8B5CF6", icon: "time-outline" },
  ready: { label: "Ready", color: "#10B981", icon: "checkmark-done-outline" },
  out_for_delivery: { label: "On the way", color: "#C0392B", icon: "bicycle-outline" },
  delivered: { label: "Delivered", color: "#27AE60", icon: "checkmark-circle" },
  cancelled: { label: "Cancelled", color: "#EF4444", icon: "close-circle-outline" },
};

function OrderCard({ order, onPress }: { order: Order; onPress: () => void }) {
  const colors = useColors();
  const statusCfg = STATUS_CONFIG[order.status];
  const dateStr = new Date(order.placedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

  return (
    <Pressable
      onPress={onPress}
      testID={`order-${order.id}`}
      style={({ pressed }) => [
        styles.orderCard,
        { backgroundColor: colors.card, borderRadius: colors.radius, opacity: pressed ? 0.95 : 1 },
      ]}
    >
      <View style={[styles.statusAccentBar, { backgroundColor: statusCfg.color }]} />
      <View style={styles.orderCardInner}>
        <View style={styles.orderHeader}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <Text style={[styles.restaurantName, { color: colors.foreground }]}>{order.restaurantName}</Text>
            <Text style={[styles.orderDate, { color: colors.mutedForeground }]}>{dateStr}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusCfg.color + "18", borderRadius: 20 }]}>
            <Ionicons name={statusCfg.icon} size={12} color={statusCfg.color} />
            <Text style={[styles.statusText, { color: statusCfg.color }]}>{statusCfg.label}</Text>
          </View>
        </View>
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <Text style={[styles.itemsList, { color: colors.mutedForeground }]} numberOfLines={2}>
          {order.items.map((i) => `${i.quantity}x ${i.menuItemName}`).join(", ")}
        </Text>
        <View style={styles.orderFooter}>
          <Text style={[styles.orderTotal, { color: colors.foreground }]}>${order.total.toFixed(2)}</Text>
          <View style={styles.chevronRow}>
            <Text style={[styles.trackText, { color: colors.primary }]}>Track order</Text>
            <Feather name="chevron-right" size={14} color={colors.primary} />
          </View>
        </View>
      </View>
    </Pressable>
  );
}

export default function OrdersScreen() {
  const { orders } = useAppContext();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const activeOrders = orders.filter((o) => o.status !== "delivered" && o.status !== "cancelled");
  const pastOrders = orders.filter((o) => o.status === "delivered" || o.status === "cancelled");

  return (
    <ScreenTransition type="fade">
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 16, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>My Orders</Text>
      </View>

      <FlatList
        data={[...activeOrders, ...pastOrders]}
        keyExtractor={(item) => item.id}
        scrollEnabled={!!(activeOrders.length + pastOrders.length)}
        renderItem={({ item, index }) => {
          const showSectionHeader = (index === 0 && activeOrders.length > 0) ||
            (index === activeOrders.length && pastOrders.length > 0);
          const sectionLabel = index === 0 && activeOrders.length > 0 ? "Active" : "Past orders";
          return (
            <>
              {showSectionHeader && (
                <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
                  {sectionLabel.toUpperCase()}
                </Text>
              )}
              <OrderCard order={item} onPress={() => router.push(`/order/${item.id}`)} />
            </>
          );
        }}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + 100 + (Platform.OS === "web" ? 14 : 0) },
        ]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Feather name="clock" size={48} color={colors.border} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No orders yet</Text>
            <Text style={[styles.emptySubtext, { color: colors.mutedForeground }]}>
              Your orders will appear here once you place one
            </Text>
          </View>
        }
      />
    </View>
    </ScreenTransition>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 24, fontFamily: "Inter_700Bold" },
  listContent: { paddingHorizontal: 20, paddingTop: 8 },
  sectionLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1.2,
    marginTop: 16,
    marginBottom: 8,
  },
  orderCard: {
    marginBottom: 12,
    flexDirection: "row",
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  statusAccentBar: {
    width: 5,
    borderTopLeftRadius: 16,
    borderBottomLeftRadius: 16,
  },
  orderCardInner: { flex: 1, padding: 16 },
  orderHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 },
  restaurantName: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  orderDate: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  statusBadge: { flexDirection: "row", alignItems: "center", paddingHorizontal: 8, paddingVertical: 4, gap: 4 },
  statusText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  divider: { height: 1, marginBottom: 10 },
  itemsList: { fontSize: 13, fontFamily: "Inter_400Regular", marginBottom: 12 },
  orderFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  orderTotal: { fontSize: 16, fontFamily: "Inter_700Bold" },
  chevronRow: { flexDirection: "row", alignItems: "center", gap: 2 },
  trackText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  emptyState: { flex: 1, alignItems: "center", paddingTop: 100, gap: 10, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold" },
  emptySubtext: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
});
