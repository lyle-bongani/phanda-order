import { Feather, Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Reanimated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppContext, type DriverInfo, type OrderStatus } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import DeliveryMap from "@/components/DeliveryMap";

const STATUS_STEPS: { status: OrderStatus; label: string; sublabel: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { status: "placed", label: "Order placed", sublabel: "We received your order", icon: "receipt-outline" },
  { status: "accepted", label: "Accepted", sublabel: "Restaurant confirmed your order", icon: "checkmark-circle-outline" },
  { status: "preparing", label: "Preparing", sublabel: "Your food is being cooked", icon: "flame-outline" },
  { status: "ready", label: "Ready for pickup", sublabel: "Food is ready, driver on the way", icon: "checkmark-done-outline" },
  { status: "out_for_delivery", label: "On the way", sublabel: "Your driver is heading to you", icon: "bicycle-outline" },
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
        {order.status === "out_for_delivery" ? "Your driver is on the way" : "Preparing your order"}
      </Text>
    </View>
  );
}

const VEHICLE_ICON_MAP: Record<string, keyof typeof Ionicons.glyphMap> = {
  car: "car-outline",
  motorbike: "bicycle-outline",
  bicycle: "bicycle-outline",
  on_foot: "walk-outline",
};

const VEHICLE_LABEL_MAP: Record<string, string> = {
  car: "Car",
  motorbike: "Motorbike",
  bicycle: "Bicycle",
  on_foot: "On foot",
};

function DriverCard({ driverInfo, colors }: { driverInfo: DriverInfo; colors: ReturnType<typeof useColors> }) {
  const isRestaurantOwned = driverInfo.driverType === "restaurant_owned";
  const vehicleIcon = VEHICLE_ICON_MAP[driverInfo.vehicleType] ?? "bicycle-outline";
  const vehicleLabel = VEHICLE_LABEL_MAP[driverInfo.vehicleType] ?? driverInfo.vehicleType;
  const maskedId = driverInfo.nationalId
    ? `ID ···· ${driverInfo.nationalId.slice(-4)}`
    : null;

  const handleCallDriver = () => {
    Alert.alert("Call driver", `Calling ${driverInfo.name}…\n(Phone calls are not available in this demo)`, [
      { text: "OK" },
    ]);
  };

  return (
    <View style={[driverStyles.card, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
      {/* Left: avatar */}
      <View style={[driverStyles.avatar, { backgroundColor: colors.secondary }]}>
        <Ionicons name={vehicleIcon} size={26} color={colors.primary} />
      </View>

      {/* Middle: info */}
      <View style={driverStyles.info}>
        <View style={driverStyles.nameRow}>
          <Text style={[driverStyles.name, { color: colors.foreground }]}>{driverInfo.name || "Phanda Driver"}</Text>
          <View
            style={[
              driverStyles.typeBadge,
              { backgroundColor: isRestaurantOwned ? "#FFF8EC" : colors.secondary, borderColor: isRestaurantOwned ? "#F5A623" : colors.primary + "40" },
            ]}
          >
            <Text style={[driverStyles.typeBadgeText, { color: isRestaurantOwned ? "#B45309" : colors.primary }]}>
              {isRestaurantOwned ? "Restaurant Staff" : "Phanda Network"}
            </Text>
          </View>
        </View>
        <Text style={[driverStyles.vehicleText, { color: colors.mutedForeground }]}>
          {vehicleLabel}
        </Text>
        {maskedId && (
          <Text style={[driverStyles.idText, { color: colors.mutedForeground }]}>{maskedId}</Text>
        )}
      </View>

      {/* Right: call button */}
      <Pressable
        onPress={handleCallDriver}
        style={({ pressed }) => [
          driverStyles.callBtn,
          { backgroundColor: colors.primary, borderRadius: colors.radius, opacity: pressed ? 0.8 : 1 },
        ]}
      >
        <Ionicons name="call-outline" size={18} color="#FFF" />
      </Pressable>
    </View>
  );
}

function StarRow({ value, onChange, label, colors }: { value: number; onChange: (v: number) => void; label: string; colors: ReturnType<typeof useColors> }) {
  return (
    <View style={styles.starRow}>
      <Text style={[styles.starLabel, { color: colors.foreground }]}>{label}</Text>
      <View style={styles.stars}>
        {[1,2,3,4,5].map((star) => (
          <Pressable key={star} onPress={() => onChange(star)} hitSlop={6}>
            <Ionicons
              name={star <= value ? "star" : "star-outline"}
              size={28}
              color={star <= value ? "#F5A623" : colors.border}
            />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function RatingModal({ order, visible, onClose, colors }: {
  order: { id: string; restaurantName: string; rating?: { restaurantStars: number; driverStars?: number; comment?: string } };
  visible: boolean;
  onClose: () => void;
  colors: ReturnType<typeof useColors>;
}) {
  const { rateOrder } = useAppContext();
  const [restaurantStars, setRestaurantStars] = useState(order.rating?.restaurantStars ?? 0);
  const [driverStars, setDriverStars] = useState(order.rating?.driverStars ?? 0);
  const [comment, setComment] = useState(order.rating?.comment ?? "");

  const handleSubmit = () => {
    if (restaurantStars === 0) { Alert.alert("Rate the restaurant", "Please give at least 1 star for the restaurant."); return; }
    rateOrder(order.id, { restaurantStars, driverStars: driverStars || undefined, comment: comment.trim() || undefined });
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.ratingModal, { backgroundColor: colors.background }]}>
        <View style={[styles.ratingHeader, { borderBottomColor: colors.border }]}>
          <Text style={[styles.ratingTitle, { color: colors.foreground }]}>Rate your order</Text>
          <Pressable onPress={onClose} style={[styles.ratingClose, { backgroundColor: colors.muted }]}>
            <Feather name="x" size={18} color={colors.foreground} />
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={styles.ratingBody} keyboardShouldPersistTaps="handled">
          <Text style={[styles.ratingSubtitle, { color: colors.mutedForeground }]}>
            How was your experience with {order.restaurantName}?
          </Text>

          <StarRow value={restaurantStars} onChange={setRestaurantStars} label="Restaurant" colors={colors} />
          <StarRow value={driverStars} onChange={setDriverStars} label="Delivery driver" colors={colors} />

          <Text style={[styles.commentLabel, { color: colors.mutedForeground }]}>Leave a comment (optional)</Text>
          <TextInput
            value={comment}
            onChangeText={setComment}
            placeholder="Tell us about your experience..."
            placeholderTextColor={colors.mutedForeground}
            multiline
            numberOfLines={4}
            style={[styles.commentInput, { backgroundColor: colors.muted, borderColor: colors.border, color: colors.foreground }]}
          />

          <Pressable
            onPress={handleSubmit}
            style={[styles.ratingSubmitBtn, { backgroundColor: colors.primary, borderRadius: colors.radius }]}
          >
            <Text style={[styles.ratingSubmitText, { color: colors.primaryForeground }]}>Submit review</Text>
          </Pressable>
        </ScrollView>
      </View>
    </Modal>
  );
}

export default function OrderTrackingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { orders, cancelOrder } = useAppContext();
  const [showRating, setShowRating] = useState(false);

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

        {(order.status === "out_for_delivery" || order.status === "delivered") && order.driverInfo && (
          <DriverCard driverInfo={order.driverInfo} colors={colors} />
        )}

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

        {order.status === "delivered" && (
          <View style={[styles.receiptCard, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
            <View style={styles.receiptHeader}>
              <View style={styles.receiptTitleRow}>
                <Ionicons name="receipt-outline" size={20} color={colors.primary} />
                <Text style={[styles.sectionTitle, { color: colors.foreground, marginBottom: 0 }]}>Receipt</Text>
              </View>
              <Pressable
                onPress={() => {
                  const lines = [
                    `PHANDA ORDER RECEIPT`,
                    `━━━━━━━━━━━━━━━━━━━━`,
                    `Order #${order.id.slice(-8).toUpperCase()}`,
                    `Date: ${new Date(order.placedAt).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" })}`,
                    ``,
                    `From: ${order.restaurantName}`,
                    `To: ${order.address}`,
                    ``,
                    `ITEMS`,
                    ...order.items.map((i) => `  ${i.quantity}x ${i.menuItemName.padEnd(20)} $${(i.menuItemPrice * i.quantity).toFixed(2)}`),
                    ``,
                    `Subtotal:  $${(order.total - order.deliveryFee).toFixed(2)}`,
                    `Delivery:  $${order.deliveryFee.toFixed(2)}`,
                    `━━━━━━━━━━━━━━━━━━━━`,
                    `TOTAL PAID: $${order.total.toFixed(2)}`,
                    ``,
                    `Thank you for ordering with Phanda!`,
                  ];
                  Share.share({ message: lines.join("\n"), title: "Phanda Receipt" });
                }}
                style={({ pressed }) => [styles.shareBtn, { backgroundColor: colors.secondary, opacity: pressed ? 0.7 : 1 }]}
              >
                <Feather name="share-2" size={14} color={colors.primary} />
                <Text style={[styles.shareBtnText, { color: colors.primary }]}>Share</Text>
              </Pressable>
            </View>

            <View style={[styles.receiptDivider, { backgroundColor: colors.border }]} />

            <View style={styles.receiptMeta}>
              <Text style={[styles.receiptMetaLabel, { color: colors.mutedForeground }]}>Order ID</Text>
              <Text style={[styles.receiptMetaValue, { color: colors.foreground }]}>#{order.id.slice(-8).toUpperCase()}</Text>
            </View>
            <View style={styles.receiptMeta}>
              <Text style={[styles.receiptMetaLabel, { color: colors.mutedForeground }]}>Date</Text>
              <Text style={[styles.receiptMetaValue, { color: colors.foreground }]}>
                {new Date(order.placedAt).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" })}
              </Text>
            </View>
            <View style={styles.receiptMeta}>
              <Text style={[styles.receiptMetaLabel, { color: colors.mutedForeground }]}>Restaurant</Text>
              <Text style={[styles.receiptMetaValue, { color: colors.foreground }]}>{order.restaurantName}</Text>
            </View>
            {order.paymentMethod && (
              <View style={styles.receiptMeta}>
                <Text style={[styles.receiptMetaLabel, { color: colors.mutedForeground }]}>Payment</Text>
                <Text style={[styles.receiptMetaValue, { color: colors.foreground }]}>{order.paymentMethod}</Text>
              </View>
            )}

            <View style={[styles.receiptDivider, { backgroundColor: colors.border }]} />

            {order.items.map((item) => (
              <View key={item.menuItemId} style={styles.receiptItem}>
                <Text style={[styles.receiptItemQty, { color: colors.mutedForeground }]}>{item.quantity}x</Text>
                <Text style={[styles.receiptItemName, { color: colors.foreground }]}>{item.menuItemName}</Text>
                <Text style={[styles.receiptItemPrice, { color: colors.foreground }]}>${(item.menuItemPrice * item.quantity).toFixed(2)}</Text>
              </View>
            ))}

            <View style={[styles.receiptDivider, { backgroundColor: colors.border }]} />

            <View style={styles.receiptMeta}>
              <Text style={[styles.receiptMetaLabel, { color: colors.mutedForeground }]}>Subtotal</Text>
              <Text style={[styles.receiptMetaValue, { color: colors.foreground }]}>${(order.total - order.deliveryFee).toFixed(2)}</Text>
            </View>
            <View style={styles.receiptMeta}>
              <Text style={[styles.receiptMetaLabel, { color: colors.mutedForeground }]}>Delivery fee</Text>
              <Text style={[styles.receiptMetaValue, { color: colors.foreground }]}>${order.deliveryFee.toFixed(2)}</Text>
            </View>
            <View style={[styles.receiptTotal, { borderTopColor: colors.border }]}>
              <Text style={[styles.receiptTotalLabel, { color: colors.foreground }]}>Total paid</Text>
              <Text style={[styles.receiptTotalValue, { color: colors.primary }]}>${order.total.toFixed(2)}</Text>
            </View>
          </View>
        )}

        {order.status === "delivered" && (
          <Pressable
            onPress={() => setShowRating(true)}
            style={({ pressed }) => [
              styles.rateBtn,
              {
                backgroundColor: order.rating ? colors.muted : colors.primary,
                borderRadius: colors.radius,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Ionicons name="star-outline" size={18} color={order.rating ? colors.mutedForeground : "#FFF"} />
            <Text style={[styles.rateBtnText, { color: order.rating ? colors.mutedForeground : "#FFF" }]}>
              {order.rating ? `Rated ${order.rating.restaurantStars}★ — Edit review` : "Rate this order"}
            </Text>
          </Pressable>
        )}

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

      <RatingModal
        order={order}
        visible={showRating}
        onClose={() => setShowRating(false)}
        colors={colors}
      />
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
  receiptCard: {
    padding: 16,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  receiptHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  receiptTitleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  shareBtn: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  shareBtnText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  receiptDivider: { height: 1, marginVertical: 10 },
  receiptMeta: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4 },
  receiptMetaLabel: { fontSize: 13, fontFamily: "Inter_400Regular" },
  receiptMetaValue: { fontSize: 13, fontFamily: "Inter_500Medium", maxWidth: "60%", textAlign: "right" },
  receiptItem: { flexDirection: "row", alignItems: "center", paddingVertical: 6, gap: 8 },
  receiptItemQty: { fontSize: 13, fontFamily: "Inter_500Medium", width: 28 },
  receiptItemName: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  receiptItemPrice: { fontSize: 14, fontFamily: "Inter_500Medium" },
  receiptTotal: { flexDirection: "row", justifyContent: "space-between", borderTopWidth: 1, paddingTop: 10, marginTop: 4 },
  receiptTotalLabel: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  receiptTotalValue: { fontSize: 18, fontFamily: "Inter_700Bold" },
  rateBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
  },
  rateBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  ratingModal: { flex: 1 },
  ratingHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  ratingTitle: { fontSize: 20, fontFamily: "Inter_700Bold" },
  ratingClose: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  ratingBody: { padding: 20, gap: 4 },
  ratingSubtitle: { fontSize: 14, fontFamily: "Inter_400Regular", marginBottom: 16 },
  starRow: { marginBottom: 20 },
  starLabel: { fontSize: 15, fontFamily: "Inter_600SemiBold", marginBottom: 8 },
  stars: { flexDirection: "row", gap: 8 },
  commentLabel: { fontSize: 13, fontFamily: "Inter_500Medium", marginTop: 8, marginBottom: 6 },
  commentInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    height: 100,
    textAlignVertical: "top",
  },
  ratingSubmitBtn: { paddingVertical: 16, alignItems: "center", marginTop: 16 },
  ratingSubmitText: { fontSize: 16, fontFamily: "Inter_700Bold" },
});

const driverStyles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 12,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  avatar: { width: 50, height: 50, borderRadius: 25, alignItems: "center", justifyContent: "center" },
  info: { flex: 1, gap: 3 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  name: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  typeBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, borderWidth: 1 },
  typeBadgeText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  vehicleText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  idText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  callBtn: { width: 42, height: 42, alignItems: "center", justifyContent: "center" },
});
