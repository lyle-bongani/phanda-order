import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { FlatList, Platform, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppContext, type DeliveryJob } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

function DeliveredJobCard({ job }: { job: DeliveryJob }) {
  const colors = useColors();
  const date = job.acceptedAt ? new Date(job.acceptedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "";

  return (
    <View style={[styles.jobCard, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
      <View style={styles.jobRow}>
        <View style={[styles.jobIcon, { backgroundColor: colors.success + "18", borderRadius: 10 }]}>
          <Ionicons name="checkmark-circle" size={20} color={colors.success} />
        </View>
        <View style={styles.jobInfo}>
          <Text style={[styles.restaurantName, { color: colors.foreground }]}>{job.restaurantName}</Text>
          <Text style={[styles.deliveryAddress, { color: colors.mutedForeground }]} numberOfLines={1}>
            {job.deliveryAddress}
          </Text>
          {date && <Text style={[styles.jobDate, { color: colors.mutedForeground }]}>{date}</Text>}
        </View>
        <Text style={[styles.earnings, { color: colors.success }]}>${job.earnings.toFixed(2)}</Text>
      </View>
    </View>
  );
}

export default function RiderHistoryScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { deliveryJobs } = useAppContext();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const completedJobs = deliveryJobs.filter((j) => j.status === "delivered");
  const totalEarned = completedJobs.reduce((sum, j) => sum + j.earnings, 0);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 16, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>History</Text>
      </View>

      {completedJobs.length > 0 && (
        <View style={[styles.summaryCard, { backgroundColor: colors.primary }]}>
          <Text style={styles.summaryLabel}>Total earned</Text>
          <Text style={styles.summaryValue}>${totalEarned.toFixed(2)}</Text>
          <Text style={styles.summarySubtext}>{completedJobs.length} deliveries completed</Text>
        </View>
      )}

      <FlatList
        data={completedJobs}
        keyExtractor={(item) => item.id}
        scrollEnabled={!!completedJobs.length}
        renderItem={({ item }) => <DeliveredJobCard job={item} />}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + 80 + (Platform.OS === "web" ? 34 : 0) },
        ]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="receipt-outline" size={48} color={colors.border} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No deliveries yet</Text>
            <Text style={[styles.emptySubtext, { color: colors.mutedForeground }]}>Your completed deliveries will appear here</Text>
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
  jobCard: {
    padding: 14,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  jobRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  jobIcon: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  jobInfo: { flex: 1 },
  restaurantName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  deliveryAddress: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  jobDate: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  earnings: { fontSize: 18, fontFamily: "Inter_700Bold" },
  emptyState: { alignItems: "center", paddingTop: 80, gap: 10, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold" },
  emptySubtext: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
});
