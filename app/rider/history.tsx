import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { FlatList, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppContext, type DeliveryJob } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

type Period = "daily" | "weekly" | "monthly";

function getStartOfDay(ts: number) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function getStartOfWeek(ts: number) {
  const d = new Date(ts);
  const day = d.getDay();
  d.setDate(d.getDate() - day);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function getStartOfMonth(ts: number) {
  const d = new Date(ts);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function groupByPeriod(jobs: DeliveryJob[], period: Period): { label: string; earnings: number; count: number }[] {
  const now = Date.now();
  const buckets = new Map<string, { earnings: number; count: number }>();

  jobs.forEach((job) => {
    const ts = job.acceptedAt ?? now;
    let key: string;
    const date = new Date(ts);

    if (period === "daily") {
      key = date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
    } else if (period === "weekly") {
      const weekStart = new Date(getStartOfWeek(ts));
      const weekEnd = new Date(weekStart.getTime() + 6 * 24 * 60 * 60 * 1000);
      key = `${weekStart.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${weekEnd.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
    } else {
      key = date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    }

    const existing = buckets.get(key) ?? { earnings: 0, count: 0 };
    buckets.set(key, { earnings: existing.earnings + job.earnings, count: existing.count + 1 });
  });

  return Array.from(buckets.entries())
    .map(([label, data]) => ({ label, ...data }))
    .sort((a, b) => b.earnings - a.earnings);
}

function EarningsBar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = max > 0 ? value / max : 0;
  return (
    <View style={styles.barBg}>
      <View style={[styles.barFill, { width: `${Math.round(pct * 100)}%`, backgroundColor: color }]} />
    </View>
  );
}

function DeliveredJobCard({ job }: { job: DeliveryJob }) {
  const colors = useColors();
  const date = job.acceptedAt
    ? new Date(job.acceptedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
    : "";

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
          {date ? <Text style={[styles.jobDate, { color: colors.mutedForeground }]}>{date}</Text> : null}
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
  const [period, setPeriod] = useState<Period>("daily");
  const [tab, setTab] = useState<"breakdown" | "history">("breakdown");

  const completedJobs = deliveryJobs.filter((j) => j.status === "delivered");
  const totalEarned = completedJobs.reduce((sum, j) => sum + j.earnings, 0);

  const grouped = groupByPeriod(completedJobs, period);
  const maxEarnings = grouped.reduce((m, g) => Math.max(m, g.earnings), 0);

  const PERIODS: { id: Period; label: string }[] = [
    { id: "daily", label: "Daily" },
    { id: "weekly", label: "Weekly" },
    { id: "monthly", label: "Monthly" },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 16, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Earnings</Text>
      </View>

      {completedJobs.length > 0 && (
        <View style={[styles.summaryCard, { backgroundColor: colors.primary }]}>
          <Text style={styles.summaryLabel}>Total earned</Text>
          <Text style={styles.summaryValue}>${totalEarned.toFixed(2)}</Text>
          <Text style={styles.summarySubtext}>{completedJobs.length} deliveries completed</Text>
        </View>
      )}

      <View style={[styles.tabRow, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        {(["breakdown", "history"] as const).map((t) => (
          <Pressable
            key={t}
            onPress={() => setTab(t)}
            style={[
              styles.tabBtn,
              { borderBottomColor: tab === t ? colors.primary : "transparent", borderBottomWidth: 2 },
            ]}
          >
            <Text style={[styles.tabBtnText, { color: tab === t ? colors.primary : colors.mutedForeground }]}>
              {t === "breakdown" ? "Breakdown" : "History"}
            </Text>
          </Pressable>
        ))}
      </View>

      {tab === "breakdown" ? (
        completedJobs.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="receipt-outline" size={48} color={colors.border} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No earnings yet</Text>
            <Text style={[styles.emptySubtext, { color: colors.mutedForeground }]}>Complete deliveries to see your breakdown</Text>
          </View>
        ) : (
          <FlatList
            data={grouped}
            keyExtractor={(item) => item.label}
            scrollEnabled
            ListHeaderComponent={
              <View style={styles.periodToggle}>
                {PERIODS.map((p) => (
                  <Pressable
                    key={p.id}
                    onPress={() => setPeriod(p.id)}
                    style={[
                      styles.periodBtn,
                      { backgroundColor: period === p.id ? colors.primary : colors.muted, borderRadius: 8 },
                    ]}
                  >
                    <Text style={[styles.periodBtnText, { color: period === p.id ? colors.primaryForeground : colors.mutedForeground }]}>
                      {p.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            }
            renderItem={({ item }) => (
              <View style={[styles.breakdownRow, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
                <View style={styles.breakdownInfo}>
                  <Text style={[styles.breakdownLabel, { color: colors.foreground }]}>{item.label}</Text>
                  <Text style={[styles.breakdownCount, { color: colors.mutedForeground }]}>{item.count} deliveries</Text>
                  <EarningsBar value={item.earnings} max={maxEarnings} color={colors.primary} />
                </View>
                <Text style={[styles.breakdownEarnings, { color: colors.success }]}>${item.earnings.toFixed(2)}</Text>
              </View>
            )}
            contentContainerStyle={[
              styles.listContent,
              { paddingBottom: insets.bottom + 80 + (Platform.OS === "web" ? 34 : 0) },
            ]}
            showsVerticalScrollIndicator={false}
          />
        )
      ) : (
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
      )}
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
  tabRow: { flexDirection: "row", borderBottomWidth: 1 },
  tabBtn: { flex: 1, alignItems: "center", paddingVertical: 12 },
  tabBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  periodToggle: { flexDirection: "row", gap: 8, padding: 20, paddingBottom: 8 },
  periodBtn: { flex: 1, alignItems: "center", paddingVertical: 8 },
  periodBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  listContent: { padding: 20, gap: 10 },
  breakdownRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 12,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  breakdownInfo: { flex: 1 },
  breakdownLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold", marginBottom: 2 },
  breakdownCount: { fontSize: 12, fontFamily: "Inter_400Regular", marginBottom: 6 },
  breakdownEarnings: { fontSize: 18, fontFamily: "Inter_700Bold" },
  barBg: { height: 6, backgroundColor: "#F0F0F0", borderRadius: 3, overflow: "hidden" },
  barFill: { height: 6, borderRadius: 3 },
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
  emptyState: { alignItems: "center", paddingTop: 60, gap: 10, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold" },
  emptySubtext: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
});
