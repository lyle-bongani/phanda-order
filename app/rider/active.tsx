import { Feather, Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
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
          <Ionicons name="bicycle-outline" size={64} color={colors.border} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No active delivery</Text>
          <Text style={[styles.emptySubtext, { color: colors.mutedForeground }]}>
            Accept a job from the Jobs tab to start delivering
          </Text>
        </View>
      </View>
    );
  }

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
      `Have you delivered the order to the customer?`,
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

  const isPickedUp = activeJob.status === "picked_up";

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 16, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Active Delivery</Text>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 80 + (Platform.OS === "web" ? 34 : 0) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={[colors.primary, "#7B0000"]}
          style={[styles.earningsCard, { borderRadius: colors.radius }]}
        >
          <Text style={styles.earningsLabel}>Your earnings</Text>
          <Text style={styles.earningsValue}>${activeJob.earnings.toFixed(2)}</Text>
          <Text style={styles.earningsNote}>Paid on delivery</Text>
        </LinearGradient>

        <View style={[styles.statusCard, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
          <View style={styles.statusRow}>
            <View style={[styles.statusDot, { backgroundColor: isPickedUp ? colors.success : colors.accent }]} />
            <Text style={[styles.statusText, { color: isPickedUp ? colors.success : colors.accent }]}>
              {isPickedUp ? "Order picked up — heading to customer" : "Accepted — go to restaurant"}
            </Text>
          </View>
        </View>

        <DeliveryMap
          restaurantId={order?.restaurantId ?? "r1"}
          restaurantName={activeJob.restaurantName}
          deliveryAddress={activeJob.deliveryAddress}
          height={180}
        />

        <View style={[styles.routeCard, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Delivery route</Text>
          <View style={styles.routeStop}>
            <View style={[styles.routeIconContainer, { backgroundColor: colors.secondary, borderRadius: 20 }]}>
              <Ionicons name="restaurant" size={18} color={colors.primary} />
            </View>
            <View style={styles.routeInfo}>
              <Text style={[styles.routeLabel, { color: colors.mutedForeground }]}>PICKUP FROM</Text>
              <Text style={[styles.routeName, { color: colors.foreground }]}>{activeJob.restaurantName}</Text>
              <Text style={[styles.routeAddress, { color: colors.mutedForeground }]}>{activeJob.restaurantAddress}</Text>
            </View>
          </View>
          <View style={[styles.routeConnector, { borderColor: colors.border }]} />
          <View style={styles.routeStop}>
            <View style={[styles.routeIconContainer, { backgroundColor: colors.accent + "20", borderRadius: 20 }]}>
              <Ionicons name="home" size={18} color={colors.accent} />
            </View>
            <View style={styles.routeInfo}>
              <Text style={[styles.routeLabel, { color: colors.mutedForeground }]}>DELIVER TO</Text>
              <Text style={[styles.routeAddress, { color: colors.foreground }]}>{activeJob.deliveryAddress}</Text>
            </View>
          </View>
        </View>

        {order && (
          <View style={[styles.itemsCard, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
              {activeJob.itemCount} item{activeJob.itemCount !== 1 ? "s" : ""}
            </Text>
            {order.items.map((item) => (
              <View key={item.menuItemId} style={[styles.orderItem, { borderBottomColor: colors.border }]}>
                <Text style={[styles.orderItemQty, { color: colors.mutedForeground }]}>{item.quantity}x</Text>
                <Text style={[styles.orderItemName, { color: colors.foreground }]}>{item.menuItemName}</Text>
              </View>
            ))}
          </View>
        )}

        {!isPickedUp ? (
          <Pressable
            onPress={handlePickedUp}
            style={[styles.actionBtn, { backgroundColor: colors.primary, borderRadius: colors.radius }]}
            testID="pickup-btn"
          >
            <Feather name="check" size={20} color={colors.primaryForeground} />
            <Text style={[styles.actionBtnText, { color: colors.primaryForeground }]}>Mark as Picked Up</Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={handleDelivered}
            style={[styles.actionBtn, { backgroundColor: colors.success, borderRadius: colors.radius }]}
            testID="deliver-btn"
          >
            <Feather name="check-circle" size={20} color="#FFF" />
            <Text style={[styles.actionBtnText, { color: "#FFF" }]}>Mark as Delivered</Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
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
  emptyState: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold" },
  emptySubtext: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  scrollContent: { padding: 20, gap: 12 },
  earningsCard: { padding: 24, alignItems: "center" },
  earningsLabel: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.8)", marginBottom: 4 },
  earningsValue: { fontSize: 40, fontFamily: "Inter_700Bold", color: "#FFF", marginBottom: 4 },
  earningsNote: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.7)" },
  statusCard: { padding: 14 },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  statusText: { fontSize: 14, fontFamily: "Inter_500Medium", flex: 1 },
  routeCard: { padding: 16 },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", marginBottom: 16 },
  routeStop: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  routeIconContainer: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  routeInfo: { flex: 1 },
  routeLabel: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8, marginBottom: 2 },
  routeName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  routeAddress: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  routeConnector: {
    borderLeftWidth: 2,
    borderStyle: "dashed",
    height: 20,
    marginLeft: 19,
    marginVertical: 6,
  },
  itemsCard: { padding: 16 },
  orderItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    gap: 8,
  },
  orderItemQty: { fontSize: 13, fontFamily: "Inter_500Medium", width: 28 },
  orderItemName: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    gap: 10,
  },
  actionBtnText: { fontSize: 16, fontFamily: "Inter_700Bold" },
});
