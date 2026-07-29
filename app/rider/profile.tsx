import { Feather, Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppContext, type VehicleType } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

const VEHICLE_LABELS: Record<VehicleType, string> = {
  car: "Car",
  motorbike: "Motorbike",
  bicycle: "Bicycle",
  on_foot: "On foot",
};

const VEHICLE_ICONS: Record<VehicleType, keyof typeof Ionicons.glyphMap> = {
  car: "car-outline",
  motorbike: "bicycle-outline",
  bicycle: "bicycle-outline",
  on_foot: "walk-outline",
};

const VERIFICATION_CONFIG = {
  unverified: { label: "Not verified", color: "#6B7280", bg: "#F3F4F6", icon: "alert-circle" as const },
  pending: { label: "Under review", color: "#F5A623", bg: "#FFF8EC", icon: "clock" as const },
  verified: { label: "Verified driver", color: "#27AE60", bg: "#EAFAF1", icon: "check-circle" as const },
  rejected: { label: "Rejected — resubmit", color: "#EF4444", bg: "#FEF2F2", icon: "x-circle" as const },
};

function InfoRow({
  icon,
  label,
  value,
  placeholder,
  onPress,
  last,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string;
  placeholder?: string;
  onPress?: () => void;
  last?: boolean;
}) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.infoRow,
        { borderBottomColor: last ? "transparent" : colors.border, opacity: pressed && onPress ? 0.7 : 1 },
      ]}
    >
      <View style={[styles.infoIconWrap, { backgroundColor: colors.secondary }]}>
        <Ionicons name={icon} size={18} color={colors.primary} />
      </View>
      <View style={styles.infoText}>
        <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>{label}</Text>
        <Text
          style={[styles.infoValue, { color: value ? colors.foreground : colors.mutedForeground }]}
          numberOfLines={1}
        >
          {value || placeholder || "—"}
        </Text>
      </View>
      {onPress && <Feather name="chevron-right" size={16} color={colors.mutedForeground} />}
    </Pressable>
  );
}

function DocCard({
  icon,
  title,
  masked,
  status,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  masked: string;
  status?: "ok" | "missing";
  onPress?: () => void;
}) {
  const colors = useColors();
  const isMissing = status === "missing";
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.docCard,
        {
          backgroundColor: colors.card,
          borderColor: isMissing ? colors.destructive + "40" : colors.border,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.docIconWrap,
          { backgroundColor: isMissing ? colors.destructive + "15" : colors.secondary },
        ]}
      >
        <Ionicons name={icon} size={22} color={isMissing ? colors.destructive : colors.primary} />
      </View>
      <Text style={[styles.docTitle, { color: colors.foreground }]}>{title}</Text>
      <Text
        style={[styles.docMasked, { color: isMissing ? colors.destructive : colors.mutedForeground }]}
        numberOfLines={1}
      >
        {masked}
      </Text>
    </Pressable>
  );
}

function SectionHeader({ title, onPress }: { title: string; onPress?: () => void }) {
  const colors = useColors();
  return (
    <View style={styles.sectionHeaderRow}>
      <Text style={[styles.sectionHeaderTitle, { color: colors.foreground }]}>{title}</Text>
      {onPress && (
        <Pressable onPress={onPress} hitSlop={8}>
          <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
        </Pressable>
      )}
    </View>
  );
}

function ListRow({
  icon,
  label,
  onPress,
  danger,
  last,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  onPress?: () => void;
  danger?: boolean;
  last?: boolean;
}) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.listRow,
        { borderBottomColor: last ? "transparent" : colors.border, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <View
        style={[
          styles.listIconWrap,
          { backgroundColor: danger ? colors.destructive + "15" : colors.secondary },
        ]}
      >
        <Feather name={icon} size={16} color={danger ? colors.destructive : colors.primary} />
      </View>
      <Text style={[styles.listLabel, { color: danger ? colors.destructive : colors.foreground }]}>
        {label}
      </Text>
      <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
    </Pressable>
  );
}

export default function RiderProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { userProfile, setUserProfile, setRole, deliveryJobs } = useAppContext();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const [editField, setEditField] = useState<"phone" | "email" | null>(null);
  const [editValue, setEditValue] = useState("");

  const verificationStatus = userProfile.verificationStatus ?? "unverified";
  const verCfg = VERIFICATION_CONFIG[verificationStatus];
  const vehicleType = userProfile.vehicleType ?? "motorbike";

  const maskedId = userProfile.nationalId
    ? `···· ${userProfile.nationalId.slice(-4)}`
    : null;

  const completedJobs = deliveryJobs.filter((j) => j.status === "delivered");
  const totalEarnings = completedJobs.reduce((sum, j) => sum + j.earnings, 0);

  const openEdit = (field: "phone" | "email") => {
    setEditValue(field === "phone" ? userProfile.phone : (userProfile as any).email ?? "");
    setEditField(field);
  };

  const saveEdit = async () => {
    if (editField === "phone") {
      await setUserProfile({ ...userProfile, phone: editValue.trim() });
    } else if (editField === "email") {
      await setUserProfile({ ...userProfile, email: editValue.trim() } as typeof userProfile);
    }
    setEditField(null);
  };

  const handleSwitchRole = () => {
    Alert.alert("Switch role", "You will return to the role selection screen.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Switch",
        onPress: async () => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          await setRole(null);
          router.replace("/role-select");
        },
      },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: "#FFFFFF" }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          { paddingTop: topPad + 12, backgroundColor: colors.card, borderBottomColor: colors.border },
        ]}
      >
        <View style={{ width: 36 }} />
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Profile</Text>
        <Pressable
          onPress={() => router.push("/settings")}
          style={[styles.headerBtn, { backgroundColor: colors.secondary }]}
        >
          <Feather name="settings" size={17} color={colors.primary} />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 110 }]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Avatar + Name */}
        <View style={[styles.avatarCard, { backgroundColor: colors.card }]}>
          <View style={styles.avatarWrap}>
            <View style={[styles.avatarCircle, { backgroundColor: colors.primary }]}>
              <Ionicons name={VEHICLE_ICONS[vehicleType]} size={38} color="#FFF" />
            </View>
            <Pressable
              onPress={() => router.push("/rider/verify")}
              style={[styles.editBadge, { backgroundColor: colors.primary, borderColor: colors.card }]}
            >
              <Feather name="edit-2" size={11} color="#FFF" />
            </Pressable>
          </View>
          <Text style={[styles.avatarName, { color: colors.foreground }]}>
            {userProfile.name || "Phanda Driver"}
          </Text>
          <View style={[styles.vehiclePill, { backgroundColor: colors.secondary }]}>
            <Ionicons name={VEHICLE_ICONS[vehicleType]} size={12} color={colors.primary} />
            <Text style={[styles.vehiclePillText, { color: colors.primary }]}>
              {VEHICLE_LABELS[vehicleType]}
            </Text>
          </View>

          {/* Mini stats */}
          <View style={[styles.statsRow, { borderTopColor: colors.border }]}>
            <View style={styles.statItem}>
              <Text style={[styles.statVal, { color: colors.primary }]}>{completedJobs.length}</Text>
              <Text style={[styles.statLbl, { color: colors.mutedForeground }]}>Deliveries</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
            <View style={styles.statItem}>
              <Text style={[styles.statVal, { color: colors.success }]}>${totalEarnings.toFixed(0)}</Text>
              <Text style={[styles.statLbl, { color: colors.mutedForeground }]}>Earned</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
            <View style={styles.statItem}>
              <Text
                style={[
                  styles.statVal,
                  { color: verificationStatus === "verified" ? colors.success : colors.mutedForeground },
                ]}
              >
                {verificationStatus === "verified" ? "✓" : "—"}
              </Text>
              <Text style={[styles.statLbl, { color: colors.mutedForeground }]}>Verified</Text>
            </View>
          </View>
        </View>

        {/* Edit inline field */}
        {editField && (
          <View style={[styles.editInlineCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.editInlineTitle, { color: colors.foreground }]}>
              {editField === "phone" ? "Edit phone" : "Edit email"}
            </Text>
            <View style={[styles.editInlineRow, { backgroundColor: colors.muted, borderColor: colors.border }]}>
              <TextInput
                value={editValue}
                onChangeText={setEditValue}
                placeholder={editField === "phone" ? "+263 7XX XXX XXX" : "your@email.com"}
                placeholderTextColor={colors.mutedForeground}
                style={[styles.editInlineInput, { color: colors.foreground }]}
                keyboardType={editField === "phone" ? "phone-pad" : "email-address"}
                autoCapitalize="none"
                autoFocus
              />
            </View>
            <View style={styles.editInlineActions}>
              <Pressable
                onPress={() => setEditField(null)}
                style={[styles.editInlineBtn, { backgroundColor: colors.secondary }]}
              >
                <Text style={[styles.editInlineBtnText, { color: colors.foreground }]}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={saveEdit}
                style={[styles.editInlineBtn, { backgroundColor: colors.primary, flex: 1 }]}
              >
                <Text style={[styles.editInlineBtnText, { color: "#FFF" }]}>Save</Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* Personal info */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <InfoRow
            icon="call-outline"
            label="Phone"
            value={userProfile.phone}
            placeholder="Add phone number"
            onPress={() => openEdit("phone")}
          />
          <InfoRow
            icon="mail-outline"
            label="Email"
            value={(userProfile as any).email}
            placeholder="Add email"
            onPress={() => openEdit("email")}
            last
          />
        </View>

        {/* My Documents */}
        <SectionHeader title="My documents" onPress={() => router.push("/rider/verify")} />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.docRow}
        >
          <DocCard
            icon="shield-checkmark-outline"
            title="National ID"
            masked={maskedId ?? "Not added"}
            status={maskedId ? "ok" : "missing"}
            onPress={() => router.push("/rider/verify")}
          />
          <DocCard
            icon={VEHICLE_ICONS[vehicleType]}
            title="Vehicle"
            masked={VEHICLE_LABELS[vehicleType]}
            status="ok"
            onPress={() => router.push("/rider/verify")}
          />
          <DocCard
            icon="ribbon-outline"
            title="Verification"
            masked={verCfg.label}
            status={verificationStatus === "verified" ? "ok" : "missing"}
            onPress={() => router.push("/rider/verify")}
          />
        </ScrollView>

        {/* Verification banner */}
        <Pressable
          onPress={() => router.push("/rider/verify")}
          style={[
            styles.verifyBanner,
            { backgroundColor: verCfg.bg, borderColor: verCfg.color + "50" },
          ]}
        >
          <Feather name={verCfg.icon} size={20} color={verCfg.color} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.verifyLabel, { color: verCfg.color }]}>{verCfg.label}</Text>
            <Text style={[styles.verifyDesc, { color: colors.mutedForeground }]}>
              {verificationStatus === "verified"
                ? "Your account is fully verified."
                : verificationStatus === "pending"
                ? "Review usually takes 1–2 business days."
                : "Complete verification to accept delivery jobs."}
            </Text>
          </View>
          <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
        </Pressable>

        {/* Settings */}
        <SectionHeader title="Advanced settings" />
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <ListRow icon="shield" label="Verification documents" onPress={() => router.push("/rider/verify")} />
          <ListRow icon="bar-chart-2" label="Earnings & history" onPress={() => router.push("/rider/history")} />
          <ListRow icon="settings" label="Settings" onPress={() => router.push("/settings")} last />
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, marginTop: 4 }]}>
          <ListRow icon="refresh-cw" label="Switch role" onPress={handleSwitchRole} danger last />
        </View>
      </ScrollView>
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
    paddingBottom: 14,
  },
  headerTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  headerBtn: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  scroll: { padding: 16, gap: 12 },

  avatarCard: {
    borderRadius: 16,
    paddingTop: 24,
    paddingHorizontal: 24,
    paddingBottom: 0,
    alignItems: "center",
  },
  avatarWrap: { position: "relative", marginBottom: 12 },
  avatarCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  editBadge: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarName: { fontSize: 20, fontFamily: "Inter_700Bold", marginBottom: 8, textAlign: "center" },
  vehiclePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    marginBottom: 16,
  },
  vehiclePillText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },

  statsRow: {
    flexDirection: "row",
    paddingVertical: 16,
    width: "100%",
    marginTop: 4,
  },
  statItem: { flex: 1, alignItems: "center" },
  statVal: { fontSize: 18, fontFamily: "Inter_700Bold", marginBottom: 2 },
  statLbl: { fontSize: 11, fontFamily: "Inter_400Regular" },
  statDivider: { width: 0, marginHorizontal: 0 },

  editInlineCard: { borderRadius: 14, padding: 16, gap: 10 },
  editInlineTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  editInlineRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 10,
  },
  editInlineInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular", padding: 0 },
  editInlineActions: { flexDirection: "row", gap: 10 },
  editInlineBtn: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  editInlineBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },

  card: { borderRadius: 14, overflow: "hidden" },

  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 14,
  },
  infoIconWrap: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  infoText: { flex: 1 },
  infoLabel: { fontSize: 11, fontFamily: "Inter_400Regular", marginBottom: 2 },
  infoValue: { fontSize: 15, fontFamily: "Inter_500Medium" },

  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 4,
    marginBottom: 8,
    marginTop: 4,
  },
  sectionHeaderTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },

  docRow: { gap: 10, paddingBottom: 4 },
  docCard: {
    width: 120,
    borderRadius: 14,
    padding: 14,
    gap: 8,
  },
  docIconWrap: { width: 40, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  docTitle: { fontSize: 13, fontFamily: "Inter_600SemiBold", lineHeight: 16 },
  docMasked: { fontSize: 11, fontFamily: "Inter_400Regular", lineHeight: 15 },

  verifyBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 14,
  },
  verifyLabel: { fontSize: 13, fontFamily: "Inter_700Bold", marginBottom: 2 },
  verifyDesc: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 16 },

  listRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 14,
  },
  listIconWrap: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  listLabel: { flex: 1, fontSize: 15, fontFamily: "Inter_500Medium" },
});
