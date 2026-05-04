import { Feather, Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Easing,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Reanimated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppContext, type OrderStatus } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import DeliveryMap from "@/components/DeliveryMap";

const STATUS_STEPS: { status: OrderStatus; label: string; sublabel: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { status: "placed", label: "Order placed", sublabel: "We received your order", icon: "receipt-outline" },
  { status: "accepted", label: "Accepted", sublabel: "Restaurant confirmed your order", icon: "checkmark-circle-outline" },
  { status: "preparing", label: "Preparing", sublabel: "Your food is being cooked", icon: "flame-outline" },
  { status: "ready", label: "Ready for pickup", sublabel: "Food is ready, rider on the way", icon: "checkmark-done-outline" },
  { status: "out_for_delivery", label: "On the way", sublabel: "Your rider is heading to you", icon: "bicycle-outline" },
  { status: "delivered", label: "Delivered", sublabel: "Enjoy your meal!", icon: "home-outline" },
];

const STATUS_ORDER: OrderStatus[] = ["placed", "accepted", "preparing", "ready", "out_for_delivery", "delivered"];

const STATUS_ETA_SECONDS: Partial<Record<OrderStatus, number>> = {
  placed: 83,
  accepted: 77,
  preparing: 67,
  ready: 42,
  out_for_delivery: 35,
  delivered: 0,
};

function PulsingDot({ color, size = 24 }: { color: string; size?: number }) {
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.35, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [pulse]);

  return (
    <Animated.View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color + "30",
        alignItems: "center",
        justifyContent: "center",
        transform: [{ scale: pulse }],
      }}
    >
      <View
        style={{
          width: size * 0.6,
          height: size * 0.6,
          borderRadius: (size * 0.6) / 2,
          backgroundColor: color,
          alignItems: "center",
          justifyContent: "center",
        }}
      />
    </Animated.View>
  );
}

function TimelineStep({
  step,
  isDone,
  isCurrent,
  isLast,
  colors,
  index,
  currentStep,
}: {
  step: (typeof STATUS_STEPS)[0];
  isDone: boolean;
  isCurrent: boolean;
  isLast: boolean;
  colors: ReturnType<typeof useColors>;
  index: number;
  currentStep: number;
}) {
  const fadeAnim = useRef(new Animated.Value(isDone ? 1 : 0.4)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: isDone ? 1 : 0.4,
      duration: 400,
      useNativeDriver: true,
    }).start();
  }, [isDone]);

  return (
    <Animated.View style={[styles.timelineStep, { opacity: fadeAnim }]}>
      <View style={styles.timelineLeft}>
        {isCurrent ? (
          <PulsingDot color={colors.primary} size={26} />
        ) : (
          <View
            style={[
              styles.timelineDot,
              {
                backgroundColor: isDone ? colors.primary : colors.muted,
                borderColor: isDone ? colors.primary : colors.border,
              },
            ]}
          >
            {isDone && <Ionicons name={step.icon} size={11} color="#FFF" />}
          </View>
        )}
        {!isLast && (
          <View
            style={[
              styles.timelineLine,
              { backgroundColor: index < currentStep ? colors.primary : colors.border },
            ]}
          />
        )}
      </View>
      <View style={styles.timelineContent}>
        <Text
          style={[
            styles.stepLabel,
            {
              color: isCurrent ? colors.primary : isDone ? colors.foreground : colors.mutedForeground,
              fontFamily: isCurrent ? "Inter_700Bold" : isDone ? "Inter_500Medium" : "Inter_400Regular",
            },
          ]}
        >
          {step.label}
        </Text>
        {isCurrent && (
          <Text style={[styles.stepSublabel, { color: colors.mutedForeground }]}>
            {step.sublabel}
          </Text>
        )}
      </View>
      {isCurrent && (
        <View style={[styles.liveChip, { backgroundColor: colors.primary + "18" }]}>
          <View style={[styles.liveDot, { backgroundColor: colors.primary }]} />
          <Text style={[styles.liveChipText, { color: colors.primary }]}>Live</Text>
        </View>
      )}
    </Animated.View>
  );
}

function CountdownTimer({ order }: { order: { status: OrderStatus; statusChangedAt: number; estimatedMinutes: number; placedAt: number } }) {
  const colors = useColors();
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    const compute = () => {
      if (order.status === "delivered") {
        setSecondsLeft(0);
        return;
      }
      const baseEta = STATUS_ETA_SECONDS[order.status] ?? 0;
      const elapsed = Math.floor((Date.now() - (order.statusChangedAt ?? order.placedAt)) / 1000);
      const remaining = Math.max(0, baseEta - elapsed);
      setSecondsLeft(remaining);
    };

    compute();
    const interval = setInterval(compute, 1000);
    return () => clearInterval(interval);
  }, [order.status, order.statusChangedAt, order.placedAt]);

  const minutes = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  if (order.status === "delivered") {
    return (
      <View style={[styles.timeCard, { backgroundColor: colors.success }]}>
        <Ionicons name="checkmark-circle" size={32} color="#FFF" style={{ marginBottom: 6 }} />
        <Text style={styles.timeLabel}>Order delivered!</Text>
        <Text style={styles.timeSubtext}>Thank you for ordering with Phanda</Text>
      </View>
    );
  }

  if (order.status === "cancelled") {
    return (
      <View style={[styles.timeCard, { backgroundColor: "#EF4444" }]}>
        <Ionicons name="close-circle" size={32} color="#FFF" style={{ marginBottom: 6 }} />
        <Text style={styles.timeLabel}>Order cancelled</Text>
        <Text style={styles.timeSubtext}>Your order has been cancelled</Text>
      </View>
    );
  }

  return (
    <View style={[styles.timeCard, { backgroundColor: colors.primary }]}>
      <Text style={styles.timeLabel}>Estimated arrival</Text>
      <Text style={styles.timeValue}>
        {minutes > 0 ? `${minutes}:${secs.toString().padStart(2, "0")}` : `${secs}s`}
      </Text>
      <Text style={styles.timeSubtext}>
        {order.status === "out_for_delivery" ? "Your rider is on the way" : "Preparing your order"}
      </Text>
    </View>
  );
}

export default function OrderTrackingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { orders, cancelOrder } = useAppContext();

  const order = orders.find((o) => o.id === id);
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  if (!order) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Text style={[styles.notFoundText, { color: colors.foreground }]}>Order not found</Text>
      </View>
    );
  }

  const isCancelled = order.status === "cancelled";
  const currentStep = isCancelled ? -1 : STATUS_ORDER.indexOf(order.status);

  const handleCancelOrder = () => {
    if (Platform.OS === "web") {
      const confirmed = window.confirm("Are you sure you want to cancel this order?");
      if (confirmed) cancelOrder(order.id);
      return;
    }
    Alert.alert(
      "Cancel order?",
      "Are you sure you want to cancel this order?",
      [
        { text: "Keep order", style: "cancel" },
        {
          text: "Cancel order",
          style: "destructive",
          onPress: () => cancelOrder(order.id),
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Reanimated.View
        entering={FadeInDown.duration(260).springify().damping(22).stiffness(140)}
        style={[styles.header, { paddingTop: topPad + 12, backgroundColor: colors.card, borderBottomColor: colors.border }]}
      >
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Order Tracking</Text>
        <View style={{ width: 36 }} />
      </Reanimated.View>

      <Reanimated.ScrollView
        entering={FadeIn.delay(150).duration(400)}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 24 + (Platform.OS === "web" ? 34 : 0) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.restaurantCard, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
          <View style={[styles.restaurantIcon, { backgroundColor: colors.secondary, borderRadius: colors.radius }]}>
            <Ionicons name="restaurant" size={24} color={colors.primary} />
          </View>
          <View style={styles.restaurantInfo}>
            <Text style={[styles.restaurantName, { color: colors.foreground }]}>{order.restaurantName}</Text>
            <Text style={[styles.restaurantAddress, { color: colors.mutedForeground }]} numberOfLines={1}>
              {order.restaurantAddress}
            </Text>
          </View>
        </View>

        <DeliveryMap
          restaurantId={order.restaurantId}
          restaurantName={order.restaurantName}
          deliveryAddress={order.address}
          height={200}
        />

        <CountdownTimer order={order} />

        <View style={[styles.timelineCard, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Order status</Text>
          {STATUS_STEPS.map((step, index) => {
            const isDone = index <= currentStep;
            const isCurrent = index === currentStep;
            const isLast = index === STATUS_STEPS.length - 1;
            return (
              <TimelineStep
                key={step.status}
                step={step}
                isDone={isDone}
                isCurrent={isCurrent}
                isLast={isLast}
                colors={colors}
                index={index}
                currentStep={currentStep}
              />
            );
          })}
        </View>

        <View style={[styles.itemsCard, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Items ordered</Text>
          {order.items.map((item) => (
            <View key={item.menuItemId} style={[styles.orderItem, { borderBottomColor: colors.border }]}>
              <Text style={[styles.orderItemQty, { color: colors.mutedForeground }]}>{item.quantity}x</Text>
              <Text style={[styles.orderItemName, { color: colors.foreground }]}>{item.menuItemName}</Text>
              <Text style={[styles.orderItemPrice, { color: colors.foreground }]}>
                ${(item.menuItemPrice * item.quantity).toFixed(2)}
              </Text>
            </View>
          ))}
          <View style={styles.orderSummaryRow}>
            <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Delivery fee</Text>
            <Text style={[styles.summaryValue, { color: colors.foreground }]}>${order.deliveryFee.toFixed(2)}</Text>
          </View>
          <View style={[styles.orderTotalRow, { borderTopColor: colors.border }]}>
            <Text style={[styles.totalLabel, { color: colors.foreground }]}>Total paid</Text>
            <Text style={[styles.totalValue, { color: colors.primary }]}>${order.total.toFixed(2)}</Text>
          </View>
        </View>

        <View style={[styles.addressCard, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
          <Ionicons name="location" size={18} color={colors.primary} />
          <View>
            <Text style={[styles.addressLabel, { color: colors.mutedForeground }]}>Delivering to</Text>
            <Text style={[styles.addressValue, { color: colors.foreground }]}>{order.address}</Text>
          </View>
        </View>

        {(order.status === "placed" || order.status === "accepted") && (
          <Pressable
            onPress={handleCancelOrder}
            style={({ pressed }) => [
              styles.cancelBtn,
              { borderColor: "#EF4444", opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <Ionicons name="close-circle-outline" size={18} color="#EF4444" />
            <Text style={styles.cancelBtnText}>Cancel Order</Text>
          </Pressable>
        )}
      </Reanimated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  notFoundText: { fontSize: 18, fontFamily: "Inter_500Medium" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  headerTitle: { flex: 1, fontSize: 18, fontFamily: "Inter_700Bold", textAlign: "center" },
  scrollContent: { padding: 20, gap: 12 },
  restaurantCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 12,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  restaurantIcon: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  restaurantInfo: { flex: 1 },
  restaurantName: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  restaurantAddress: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  timeCard: {
    padding: 24,
    alignItems: "center",
    borderRadius: 12,
  },
  timeLabel: { fontSize: 13, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.85)", marginBottom: 6 },
  timeValue: { fontSize: 48, fontFamily: "Inter_700Bold", color: "#FFF", marginBottom: 6, letterSpacing: -1 },
  timeSubtext: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.75)" },
  timelineCard: {
    padding: 16,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", marginBottom: 20 },
  timelineStep: { flexDirection: "row", marginBottom: 4 },
  timelineLeft: { width: 30, alignItems: "center" },
  timelineDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  timelineLine: { width: 2, flex: 1, marginVertical: 4, minHeight: 20 },
  timelineContent: {
    flex: 1,
    paddingLeft: 12,
    paddingBottom: 20,
  },
  stepLabel: { fontSize: 14 },
  stepSublabel: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  liveChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
    alignSelf: "flex-start",
    marginTop: 2,
  },
  liveDot: { width: 6, height: 6, borderRadius: 3 },
  liveChipText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  itemsCard: {
    padding: 16,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  orderItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 8,
  },
  orderItemQty: { fontSize: 13, fontFamily: "Inter_500Medium", width: 28 },
  orderItemName: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  orderItemPrice: { fontSize: 14, fontFamily: "Inter_500Medium" },
  orderSummaryRow: { flexDirection: "row", justifyContent: "space-between", paddingTop: 10 },
  summaryLabel: { fontSize: 13, fontFamily: "Inter_400Regular" },
  summaryValue: { fontSize: 13, fontFamily: "Inter_500Medium" },
  orderTotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    paddingTop: 12,
    marginTop: 8,
  },
  totalLabel: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  totalValue: { fontSize: 18, fontFamily: "Inter_700Bold" },
  addressCard: {
    flexDirection: "row",
    padding: 16,
    gap: 12,
    alignItems: "flex-start",
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  addressLabel: { fontSize: 12, fontFamily: "Inter_400Regular", marginBottom: 2 },
  addressValue: { fontSize: 14, fontFamily: "Inter_500Medium" },
  cancelBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  cancelBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#EF4444" },
});
