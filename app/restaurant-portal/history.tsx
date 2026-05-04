import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { FlatList, Platform, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppContext, type Order } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

function CompletedOrderCard({ order }: { order: Order }) {
  const colors = useColors();
  const date = new Date(order.placedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

  return (
    <View style={[styles.orderCard, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
      <View style={styles.orderHeader}>
        <View>
          <Text style={[styles.orderAddress, { color: colors.foreground }]} numberOfLines={1}>{order.address}</Text>
          <Text style={[styles.orderDate, { color: colors.mutedForeground }]}>{date}</Text>
        </View>
        <Text style={[styles.orderTotal, { color: colors.primary }]}>${order.total.toFixed(2)}</Text>
      </View>
      <Text style={[styles.orderItems, { color: colors.mutedForeground }]} numberOfLines={2}>
        {order.items.map((i) => `${i.quantity}x ${i.menuItemName}`).join(", ")}
      </Text>
    </View>
  );
}

export default function RestaurantHistoryScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { orders } = useAppContext();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const completedOrders = orders.filter((o) => o.status === "delivered");
  const totalRevenue = completedOrders.reduce((sum, o) => sum + (o.total - o.deliveryFee), 0);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 16, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>History</Text>
      </View>

      {completedOrders.length > 0 && (
        <View style={[styles.summaryCard, { backgroundColor: colors.primary }]}>
          <Text style={styles.summaryLabel}>Total revenue</Text>
          <Text style={styles.summaryValue}>${totalRevenue.toFixed(2)}</Text>
          <Text style={styles.summarySubtext}>{completedOrders.length} orders completed</Text>
        </View>
      )}

      <FlatList
        data={completedOrders}
        keyExtractor={(item) => item.id}
        scrollEnabled={!!completedOrders.length}
        renderItem={({ item }) => <CompletedOrderCard order={item} />}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + 80 + (Platform.OS === "web" ? 34 : 0) },
        ]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="receipt-outline" size={48} color={colors.border} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No completed orders</Text>
            <Text style={[styles.emptySubtext, { color: colors.mutedForeground }]}>Completed orders will appear here</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1 },
  headerTitle: { fontSize: 24, fontFamily: "Inter_700Bold" },
  summaryCard: { margin: 20, padding: 20, borderRadius: 12, alignItems: "center" },
  summaryLabel: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.8)", marginBottom: 4 },
  summaryValue: { fontSize: 32, fontFamily: "Inter_700Bold", color: "#FFF", marginBottom: 4 },
  summarySubtext: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.7)" },
  listContent: { padding: 20, gap: 10 },
  orderCard: {
    padding: 14,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  orderHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 },
  orderAddress: { fontSize: 14, fontFamily: "Inter_600SemiBold", flex: 1, marginRight: 8 },
  orderDate: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  orderTotal: { fontSize: 16, fontFamily: "Inter_700Bold" },
  orderItems: { fontSize: 13, fontFamily: "Inter_400Regular" },
  emptyState: { alignItems: "center", paddingTop: 80, gap: 10, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold" },
  emptySubtext: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
});
