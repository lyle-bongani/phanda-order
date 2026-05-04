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

import { useAppContext, type DeliveryJob } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

function JobCard({ job, onAccept, hasActiveJob }: { job: DeliveryJob; onAccept: () => void; hasActiveJob: boolean }) {
  const colors = useColors();
  return (
    <View style={[styles.jobCard, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
      <View style={styles.jobHeader}>
        <View style={[styles.jobEarnings, { backgroundColor: colors.success + "18", borderRadius: 8 }]}>
          <Text style={[styles.earningsLabel, { color: colors.success }]}>Earn</Text>
          <Text style={[styles.earningsValue, { color: colors.success }]}>${job.earnings.toFixed(2)}</Text>
        </View>
        <Text style={[styles.itemCount, { color: colors.mutedForeground }]}>{job.itemCount} item{job.itemCount !== 1 ? "s" : ""}</Text>
      </View>
      <View style={styles.routeRow}>
        <View style={styles.routeStop}>
          <View style={[styles.routeDot, { backgroundColor: colors.primary }]} />
          <View style={styles.routeInfo}>
            <Text style={[styles.routeLabel, { color: colors.mutedForeground }]}>PICKUP</Text>
            <Text style={[styles.routeText, { color: colors.foreground }]}>{job.restaurantName}</Text>
            <Text style={[styles.routeAddress, { color: colors.mutedForeground }]} numberOfLines={1}>{job.restaurantAddress}</Text>
          </View>
        </View>
        <View style={[styles.routeLine, { backgroundColor: colors.border }]} />
        <View style={styles.routeStop}>
          <View style={[styles.routeDot, { backgroundColor: colors.accent }]} />
          <View style={styles.routeInfo}>
            <Text style={[styles.routeLabel, { color: colors.mutedForeground }]}>DROPOFF</Text>
            <Text style={[styles.routeText, { color: colors.foreground }]} numberOfLines={2}>{job.deliveryAddress}</Text>
          </View>
        </View>
      </View>
      <Pressable
        onPress={onAccept}
        disabled={hasActiveJob}
        style={[
          styles.acceptBtn,
          {
            backgroundColor: hasActiveJob ? colors.muted : colors.primary,
            borderRadius: colors.radius,
          },
        ]}
        testID={`accept-job-${job.id}`}
      >
        <Ionicons name="bicycle" size={16} color={hasActiveJob ? colors.mutedForeground : colors.primaryForeground} />
        <Text style={[styles.acceptBtnText, { color: hasActiveJob ? colors.mutedForeground : colors.primaryForeground }]}>
          {hasActiveJob ? "Finish current delivery first" : "Accept Job"}
        </Text>
      </Pressable>
    </View>
  );
}

export default function RiderJobsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { deliveryJobs, acceptJob, activeJob } = useAppContext();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const availableJobs = deliveryJobs.filter((j) => j.status === "available");

  const handleAccept = (job: DeliveryJob) => {
    if (activeJob) {
      Alert.alert("Active delivery", "Complete your current delivery before accepting a new one.");
      return;
    }
    Alert.alert(
      "Accept delivery",
      `Pick up from ${job.restaurantName} and deliver to ${job.deliveryAddress}. You'll earn $${job.earnings.toFixed(2)}.`,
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
      <View style={[styles.header, { paddingTop: topPad + 16, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <View>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>Available Jobs</Text>
          <Text style={[styles.headerSubtitle, { color: colors.mutedForeground }]}>Bulawayo CBD</Text>
        </View>
        <View style={[styles.onlineBadge, { backgroundColor: colors.success + "18", borderRadius: 16 }]}>
          <View style={[styles.onlineDot, { backgroundColor: colors.success }]} />
          <Text style={[styles.onlineText, { color: colors.success }]}>Online</Text>
        </View>
      </View>

      <FlatList
        data={availableJobs}
        keyExtractor={(item) => item.id}
        scrollEnabled={!!availableJobs.length}
        renderItem={({ item }) => (
          <JobCard job={item} onAccept={() => handleAccept(item)} hasActiveJob={!!activeJob} />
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
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 24, fontFamily: "Inter_700Bold" },
  headerSubtitle: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  onlineBadge: { flexDirection: "row", alignItems: "center", paddingHorizontal: 10, paddingVertical: 6, gap: 6 },
  onlineDot: { width: 8, height: 8, borderRadius: 4 },
  onlineText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  listContent: { padding: 20, gap: 12 },
  jobCard: {
    padding: 16,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  jobHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  jobEarnings: { paddingHorizontal: 12, paddingVertical: 6, alignItems: "center" },
  earningsLabel: { fontSize: 10, fontFamily: "Inter_500Medium" },
  earningsValue: { fontSize: 22, fontFamily: "Inter_700Bold" },
  itemCount: { fontSize: 13, fontFamily: "Inter_400Regular" },
  routeRow: { marginBottom: 14 },
  routeStop: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  routeDot: { width: 12, height: 12, borderRadius: 6, marginTop: 2 },
  routeInfo: { flex: 1 },
  routeLabel: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8, marginBottom: 2 },
  routeText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  routeAddress: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  routeLine: { width: 2, height: 16, marginLeft: 5, marginVertical: 4 },
  acceptBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 13,
    gap: 8,
  },
  acceptBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  emptyState: { alignItems: "center", paddingTop: 80, gap: 10, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold" },
  emptySubtext: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
});
