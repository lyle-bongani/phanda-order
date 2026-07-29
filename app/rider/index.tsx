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

import { useAppContext, type DeliveryJob, type VehicleType } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

const VEHICLE_ICONS: Record<VehicleType | string, keyof typeof Ionicons.glyphMap> = {
  car: "car-outline",
  motorbike: "bicycle-outline",
  bicycle: "bicycle-outline",
  on_foot: "walk-outline",
};

const VEHICLE_LABELS: Record<VehicleType | string, string> = {
  car: "Car",
  motorbike: "Motorbike",
  bicycle: "Bicycle",
  on_foot: "On foot",
};

function JobCard({
  job,
  onAccept,
  disabled,
}: {
  job: DeliveryJob;
  onAccept: () => void;
  disabled: boolean;
}) {
  const colors = useColors();
  const driverTypeBadge = job.driverType === "restaurant_owned" ? "Restaurant Staff" : null;

  return (
    <View style={[styles.jobCard, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
      {/* Top row: earnings + item count */}
      <View style={styles.jobTopRow}>
        <View>
          <Text style={[styles.earningsSmall, { color: colors.mutedForeground }]}>You earn</Text>
          <Text style={[styles.earningsLarge, { color: colors.success }]}>
            ${job.earnings.toFixed(2)}
          </Text>
        </View>
        <View style={styles.jobMeta}>
          {driverTypeBadge && (
            <View style={[styles.typeBadge, { backgroundColor: "#FFF8EC", borderColor: "#F5A623" }]}>
              <Text style={[styles.typeBadgeText, { color: "#B45309" }]}>{driverTypeBadge}</Text>
            </View>
          )}
          <View style={[styles.itemCountBadge, { backgroundColor: colors.muted }]}>
            <Feather name="shopping-bag" size={12} color={colors.mutedForeground} />
            <Text style={[styles.itemCountText, { color: colors.mutedForeground }]}>
              {job.itemCount} item{job.itemCount !== 1 ? "s" : ""}
            </Text>
          </View>
        </View>
      </View>

      {/* Route */}
      <View style={[styles.routeContainer, { borderColor: colors.border }]}>
        {/* Pickup */}
        <View style={styles.routeRow}>
          <View style={styles.routeIconCol}>
            <View style={[styles.routeDot, { backgroundColor: colors.primary }]} />
          </View>
          <View style={styles.routeTextCol}>
            <Text style={[styles.routeTag, { color: colors.primary }]}>PICKUP</Text>
            <Text style={[styles.routeName, { color: colors.foreground }]} numberOfLines={1}>
              {job.restaurantName}
            </Text>
            <Text style={[styles.routeAddr, { color: colors.mutedForeground }]} numberOfLines={1}>
              {job.restaurantAddress}
            </Text>
          </View>
        </View>

        {/* Dashed connector */}
        <View style={styles.connectorRow}>
          <View style={styles.connectorIconCol}>
            <View style={[styles.connectorLine, { borderColor: colors.border }]} />
          </View>
        </View>

        {/* Dropoff */}
        <View style={styles.routeRow}>
          <View style={styles.routeIconCol}>
            <View style={[styles.routeDot, { backgroundColor: colors.accent }]} />
          </View>
          <View style={styles.routeTextCol}>
            <Text style={[styles.routeTag, { color: colors.accent }]}>DROPOFF</Text>
            <Text style={[styles.routeName, { color: colors.foreground }]} numberOfLines={2}>
              {job.deliveryAddress}
            </Text>
          </View>
        </View>
      </View>

      {/* Accept button */}
      <Pressable
        onPress={onAccept}
        disabled={disabled}
        testID={`accept-job-${job.id}`}
        style={({ pressed }) => [
          styles.acceptBtn,
          {
            backgroundColor: disabled ? colors.muted : colors.primary,
            borderRadius: colors.radius,
            opacity: pressed && !disabled ? 0.85 : 1,
          },
        ]}
      >
        <Ionicons
          name={disabled ? "time-outline" : "bicycle"}
          size={17}
          color={disabled ? colors.mutedForeground : "#FFF"}
        />
        <Text style={[styles.acceptBtnText, { color: disabled ? colors.mutedForeground : "#FFF" }]}>
          {disabled ? "Finish current delivery first" : "Accept Job"}
        </Text>
      </Pressable>
    </View>
  );
}

export default function RiderJobsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { deliveryJobs, acceptJob, activeJob, userProfile } = useAppContext();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const verificationStatus = userProfile.verificationStatus ?? "unverified";
  const isVerified = verificationStatus === "verified";
  const vehicleType = userProfile.vehicleType ?? "motorbike";

  const availableJobs = deliveryJobs.filter((j) => j.status === "available");

  const handleAccept = (job: DeliveryJob) => {
    if (activeJob) {
      Alert.alert("Active delivery", "Complete your current delivery before accepting a new one.");
      return;
    }
    Alert.alert(
      "Accept delivery",
      `Pick up from ${job.restaurantName} and deliver to ${job.deliveryAddress}.\n\nYou'll earn $${job.earnings.toFixed(2)}.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Accept",
          onPress: () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            acceptJob(job.id);
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 16, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>Available Jobs</Text>
          <Text style={[styles.headerSubtitle, { color: colors.mutedForeground }]}>Bulawayo CBD</Text>
        </View>
        <View style={styles.headerRight}>
          {/* Vehicle badge */}
          <View style={[styles.vehicleBadge, { backgroundColor: colors.secondary }]}>
            <Ionicons name={VEHICLE_ICONS[vehicleType]} size={14} color={colors.primary} />
            <Text style={[styles.vehicleBadgeText, { color: colors.primary }]}>
              {VEHICLE_LABELS[vehicleType]}
            </Text>
          </View>
          <View style={[styles.onlineBadge, { backgroundColor: colors.success + "18" }]}>
            <View style={[styles.onlineDot, { backgroundColor: colors.success }]} />
            <Text style={[styles.onlineText, { color: colors.success }]}>Online</Text>
          </View>
        </View>
      </View>

      {/* Verification banner */}
      {!isVerified && (
        <Pressable
          onPress={() => router.push("/rider/verify")}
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
            size={15}
            color={verificationStatus === "pending" ? "#F5A623" : "#EF4444"}
          />
          <Text style={[styles.verifyBannerText, { color: verificationStatus === "pending" ? "#B45309" : "#B91C1C" }]}>
            {verificationStatus === "pending"
              ? "Verification under review — accept jobs once approved"
              : "Complete verification to start accepting jobs"}
          </Text>
          <Feather name="chevron-right" size={14} color="#9CA3AF" />
        </Pressable>
      )}

      {/* Jobs list */}
      <FlatList
        data={availableJobs}
        keyExtractor={(item) => item.id}
        scrollEnabled={!!availableJobs.length}
        renderItem={({ item }) => (
          <JobCard
            job={item}
            onAccept={() => handleAccept(item)}
            disabled={!!activeJob || !isVerified}
          />
        )}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + 80 + (Platform.OS === "web" ? 34 : 0) },
        ]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="bicycle-outline" size={56} color={colors.border} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No jobs available</Text>
            <Text style={[styles.emptySubtext, { color: colors.mutedForeground }]}>
              New delivery jobs will appear here when customers place orders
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
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 22, fontFamily: "Inter_700Bold" },
  headerSubtitle: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  headerRight: { flexDirection: "column", alignItems: "flex-end", gap: 6 },
  vehicleBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  vehicleBadgeText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  onlineBadge: { flexDirection: "row", alignItems: "center", paddingHorizontal: 10, paddingVertical: 4, gap: 5, borderRadius: 20 },
  onlineDot: { width: 7, height: 7, borderRadius: 4 },
  onlineText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  verifyBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderBottomWidth: 1,
  },
  verifyBannerText: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium" },
  listContent: { padding: 16, gap: 12 },
  jobCard: {
    padding: 16,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
    gap: 14,
  },
  jobTopRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  earningsSmall: { fontSize: 11, fontFamily: "Inter_400Regular", marginBottom: 2 },
  earningsLarge: { fontSize: 28, fontFamily: "Inter_700Bold" },
  jobMeta: { alignItems: "flex-end", gap: 6 },
  typeBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 1,
  },
  typeBadgeText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  itemCountBadge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10 },
  itemCountText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  routeContainer: { borderWidth: 1, borderRadius: 10, padding: 12 },
  routeRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  routeIconCol: { width: 16, alignItems: "center", paddingTop: 4 },
  routeDot: { width: 12, height: 12, borderRadius: 6 },
  routeTextCol: { flex: 1 },
  routeTag: { fontSize: 10, fontFamily: "Inter_700Bold", letterSpacing: 0.8, marginBottom: 2 },
  routeName: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  routeAddr: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  connectorRow: { flexDirection: "row", alignItems: "center", marginVertical: 4 },
  connectorIconCol: { width: 16, alignItems: "center" },
  connectorLine: { borderLeftWidth: 2, borderStyle: "dashed", height: 20, marginLeft: 5 },
  acceptBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    gap: 8,
  },
  acceptBtnText: { fontSize: 15, fontFamily: "Inter_700Bold" },
  emptyState: { alignItems: "center", paddingTop: 80, gap: 10, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold" },
  emptySubtext: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
});
