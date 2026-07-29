import { Feather, Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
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

import { useAppContext, type Restaurant } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

type FoodSafetyCert = "none" | "haccp" | "fssc22000";
type CleanlinessScore = 1 | 2 | 3 | 4 | 5;

const SAZ_OPTIONS: { id: FoodSafetyCert; label: string; desc: string }[] = [
  { id: "none", label: "None", desc: "No SAZ certification" },
  { id: "haccp", label: "HACCP ZWS 749", desc: "Hazard Analysis Critical Control Points" },
  { id: "fssc22000", label: "FSSC 22000", desc: "Food Safety System Certification" },
];

const VERIFICATION_CONFIG = {
  unverified: { label: "Not verified", color: "#6B7280", bg: "#F3F4F6", icon: "alert-circle" as const },
  pending: { label: "Under review", color: "#F5A623", bg: "#FFF8EC", icon: "clock" as const },
  verified: { label: "Verified restaurant", color: "#27AE60", bg: "#EAFAF1", icon: "check-circle" as const },
  rejected: { label: "Rejected — resubmit", color: "#EF4444", bg: "#FEF2F2", icon: "x-circle" as const },
};

function StarSelector({
  value,
  onChange,
}: {
  value: CleanlinessScore;
  onChange: (v: CleanlinessScore) => void;
}) {
  const colors = useColors();
  return (
    <View style={{ flexDirection: "row", gap: 4 }}>
      {([1, 2, 3, 4, 5] as CleanlinessScore[]).map((n) => (
        <Pressable key={n} onPress={() => onChange(n)} hitSlop={6}>
          <Ionicons
            name={n <= value ? "star" : "star-outline"}
            size={24}
            color={n <= value ? "#F5A623" : colors.border}
          />
        </Pressable>
      ))}
    </View>
  );
}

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
        numberOfLines={2}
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

export default function RestaurantProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { userProfile, setUserProfile, setRole, restaurants, updateRestaurantProfile } = useAppContext();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const restaurantId = userProfile.restaurantId ?? "r1";
  const restaurant = restaurants.find((r) => r.id === restaurantId) ?? restaurants[0];

  const verificationStatus = userProfile.verificationStatus ?? "unverified";
  const verCfg = VERIFICATION_CONFIG[verificationStatus];

  const [certNumber, setCertNumber] = useState(restaurant?.healthCertNumber ?? "");
  const [lastInspection, setLastInspection] = useState(restaurant?.lastInspectionDate ?? "");
  const [licenseExpiry, setLicenseExpiry] = useState(restaurant?.licenseExpiry ?? "");
  const [cleanlinessScore, setCleanlinessScore] = useState<CleanlinessScore>(
    restaurant?.cleanlinessScore ?? 3
  );
  const [foodSafetyCert, setFoodSafetyCert] = useState<FoodSafetyCert>(
    restaurant?.foodSafetyCert ?? "none"
  );
  const [isSaving, setIsSaving] = useState(false);
  const [showCompliance, setShowCompliance] = useState(false);

  const [editField, setEditField] = useState<"phone" | "email" | "address" | null>(null);
  const [editValue, setEditValue] = useState("");

  useEffect(() => {
    if (restaurant) {
      setCertNumber(restaurant.healthCertNumber ?? "");
      setLastInspection(restaurant.lastInspectionDate ?? "");
      setLicenseExpiry(restaurant.licenseExpiry ?? "");
      setCleanlinessScore(restaurant.cleanlinessScore ?? 3);
      setFoodSafetyCert(restaurant.foodSafetyCert ?? "none");
    }
  }, [restaurantId]);

  const openEdit = (field: "phone" | "email" | "address") => {
    const current =
      field === "phone"
        ? userProfile.phone
        : field === "email"
        ? (userProfile as any).email ?? ""
        : restaurant?.address ?? "";
    setEditValue(current);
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

  const handleSaveCompliance = () => {
    setIsSaving(true);
    updateRestaurantProfile(restaurantId, {
      healthCertNumber: certNumber.trim() || undefined,
      lastInspectionDate: lastInspection.trim() || undefined,
      licenseExpiry: licenseExpiry.trim() || undefined,
      cleanlinessScore,
      foodSafetyCert,
    });
    setTimeout(() => {
      setIsSaving(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Saved", "Compliance details updated.");
    }, 300);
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

  if (!restaurant) return null;

  const hasCert = !!certNumber;
  const certLabel = hasCert
    ? `···· ${certNumber.slice(-4)}`
    : "Not added";
  const hasLicense = !!restaurant.licenseExpiry;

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
          onPress={() => router.push("/settings" as any)}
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
              <Ionicons name="restaurant" size={38} color="#FFF" />
            </View>
            <Pressable
          onPress={() => router.push("/restaurant-portal/verify" as any)}
          style={[styles.editBadge, { backgroundColor: colors.primary, borderColor: colors.card }]}
            >
              <Feather name="edit-2" size={11} color="#FFF" />
            </Pressable>
          </View>
          <Text style={[styles.avatarName, { color: colors.foreground }]}>
            {restaurant.name}
          </Text>
          <Text style={[styles.avatarSub, { color: colors.mutedForeground }]}>
            {restaurant.category} · {restaurant.address}
          </Text>

          {/* Rating row */}
          <View style={styles.ratingRow}>
            <Ionicons name="star" size={14} color="#F5A623" />
            <Text style={[styles.ratingText, { color: colors.foreground }]}>
              {restaurant.rating.toFixed(1)}
            </Text>
            <Text style={[styles.ratingMuted, { color: colors.mutedForeground }]}>
              · {restaurant.deliveryTime} min · ${restaurant.deliveryFee.toFixed(2)} delivery
            </Text>
          </View>

          {/* Stats */}
          <View style={[styles.statsRow, { borderTopColor: colors.border }]}>
            <View style={styles.statItem}>
              <Text style={[styles.statVal, { color: colors.primary }]}>
                {restaurant.menu.length}
              </Text>
              <Text style={[styles.statLbl, { color: colors.mutedForeground }]}>Menu items</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
            <View style={styles.statItem}>
              <Text
                style={[
                  styles.statVal,
                  { color: hasCert ? colors.success : colors.mutedForeground },
                ]}
              >
                {hasCert ? "✓" : "—"}
              </Text>
              <Text style={[styles.statLbl, { color: colors.mutedForeground }]}>Health Cert</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
            <View style={styles.statItem}>
              <Text
                style={[
                  styles.statVal,
                  {
                    color:
                      verificationStatus === "verified" ? colors.success : colors.mutedForeground,
                  },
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
          <View
            style={[styles.editInlineCard, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <Text style={[styles.editInlineTitle, { color: colors.foreground }]}>
              {editField === "phone" ? "Edit phone" : editField === "email" ? "Edit email" : "Edit address"}
            </Text>
            <View
              style={[styles.editInlineRow, { backgroundColor: colors.muted, borderColor: colors.border }]}
            >
              <TextInput
                value={editValue}
                onChangeText={setEditValue}
                placeholder={
                  editField === "phone"
                    ? "+263 7XX XXX XXX"
                    : editField === "email"
                    ? "your@email.com"
                    : "Restaurant address"
                }
                placeholderTextColor={colors.mutedForeground}
                style={[styles.editInlineInput, { color: colors.foreground }]}
                keyboardType={
                  editField === "phone" ? "phone-pad" : editField === "email" ? "email-address" : "default"
                }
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
          />
          <InfoRow
            icon="location-outline"
            label="Address"
            value={restaurant.address}
            last
          />
        </View>

        {/* My documents */}
        <SectionHeader
          title="My documents"
          onPress={() => router.push("/restaurant-portal/verify" as any)}
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.docRow}
        >
          <DocCard
            icon="business-outline"
            title="Business Licence"
            masked={hasLicense ? `Exp. ${restaurant.licenseExpiry}` : "Not added"}
            status={hasLicense ? "ok" : "missing"}
            onPress={() => router.push("/restaurant-portal/verify" as any)}
          />
          <DocCard
            icon="shield-checkmark-outline"
            title="Health Cert"
            masked={certLabel}
            status={hasCert ? "ok" : "missing"}
            onPress={() => setShowCompliance(true)}
          />
          <DocCard
            icon="ribbon-outline"
            title="SAZ Cert"
            masked={
              foodSafetyCert === "haccp"
                ? "HACCP ZWS 749"
                : foodSafetyCert === "fssc22000"
                ? "FSSC 22000"
                : "Not certified"
            }
            status={foodSafetyCert !== "none" ? "ok" : "missing"}
            onPress={() => setShowCompliance(true)}
          />
        </ScrollView>

        {/* Verification banner */}
        <Pressable
          onPress={() => router.push("/restaurant-portal/verify" as any)}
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
                ? "Your restaurant is fully verified and visible to customers."
                : verificationStatus === "pending"
                ? "Documents submitted — review usually takes 1–2 business days."
                : "Tap to complete verification and activate your restaurant."}
            </Text>
          </View>
          <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
        </Pressable>

        {/* Compliance section (expandable) */}
        <Pressable
          onPress={() => setShowCompliance((v) => !v)}
          style={[styles.complianceToggle, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <View style={[styles.listIconWrap, { backgroundColor: colors.secondary }]}>
            <Ionicons name="shield-checkmark-outline" size={16} color={colors.primary} />
          </View>
          <Text style={[styles.listLabel, { color: colors.foreground }]}>Health & Compliance</Text>
          <Feather
            name={showCompliance ? "chevron-up" : "chevron-down"}
            size={16}
            color={colors.mutedForeground}
          />
        </Pressable>

        {showCompliance && (
          <View style={[styles.compliancePanel, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.complianceNote, { color: colors.mutedForeground }]}>
              Regulated under Zimbabwe's Food and Food Standards Act (Chapter 15:04). Certifications
              issued by the Environmental Health Officer (EHO) and Standards Association of Zimbabwe (SAZ).
            </Text>

            {/* EHO cert inputs */}
            <Text style={[styles.complianceSubHeader, { color: colors.foreground }]}>
              EHO Health Certificate
            </Text>
            <View style={[styles.complianceInputRow, { backgroundColor: colors.muted, borderColor: colors.border }]}>
              <Ionicons name="document-text-outline" size={16} color={colors.mutedForeground} />
              <TextInput
                value={certNumber}
                onChangeText={setCertNumber}
                placeholder="Certificate number"
                placeholderTextColor={colors.mutedForeground}
                style={[styles.complianceInput, { color: colors.foreground }]}
              />
            </View>
            <View style={[styles.complianceInputRow, { backgroundColor: colors.muted, borderColor: colors.border }]}>
              <Ionicons name="calendar-outline" size={16} color={colors.mutedForeground} />
              <TextInput
                value={lastInspection}
                onChangeText={setLastInspection}
                placeholder="Last inspection date (e.g. 2024-03-15)"
                placeholderTextColor={colors.mutedForeground}
                style={[styles.complianceInput, { color: colors.foreground }]}
              />
            </View>
            <View style={[styles.complianceInputRow, { backgroundColor: colors.muted, borderColor: colors.border }]}>
              <Ionicons name="time-outline" size={16} color={colors.mutedForeground} />
              <TextInput
                value={licenseExpiry}
                onChangeText={setLicenseExpiry}
                placeholder="License expiry date (e.g. 2025-12-31)"
                placeholderTextColor={colors.mutedForeground}
                style={[styles.complianceInput, { color: colors.foreground }]}
              />
            </View>

            {/* Cleanliness score */}
            <View style={styles.complianceScoreRow}>
              <View>
                <Text style={[styles.complianceSubHeader, { color: colors.foreground, marginBottom: 2 }]}>
                  EHO Inspection Score
                </Text>
                <Text style={[styles.complianceNote, { color: colors.mutedForeground }]}>
                  1 = needs improvement · 5 = excellent
                </Text>
              </View>
              <StarSelector value={cleanlinessScore} onChange={setCleanlinessScore} />
            </View>

            {/* SAZ cert */}
            <Text style={[styles.complianceSubHeader, { color: colors.foreground }]}>
              SAZ Food Safety Certification
            </Text>
            <View style={styles.sazOptions}>
              {SAZ_OPTIONS.map((opt) => {
                const selected = foodSafetyCert === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => setFoodSafetyCert(opt.id)}
                    style={[
                      styles.sazOption,
                      {
                        backgroundColor: selected ? colors.primary + "12" : colors.muted,
                        borderColor: selected ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.sazRadio,
                        {
                          borderColor: selected ? colors.primary : colors.border,
                          backgroundColor: selected ? colors.primary : "transparent",
                        },
                      ]}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.sazLabel, { color: colors.foreground }]}>{opt.label}</Text>
                      <Text style={[styles.sazDesc, { color: colors.mutedForeground }]}>{opt.desc}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>

            {/* Save button */}
            <Pressable
              onPress={handleSaveCompliance}
              disabled={isSaving}
              style={[
                styles.saveBtn,
                { backgroundColor: isSaving ? colors.border : colors.primary },
              ]}
            >
              <Text style={styles.saveBtnText}>{isSaving ? "Saving…" : "Save compliance details"}</Text>
            </Pressable>
          </View>
        )}

        {/* Settings */}
        <SectionHeader title="Advanced settings" />
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <ListRow
            icon="shield"
            label="Verification documents"
            onPress={() => router.push("/restaurant-portal/verify" as any)}
          />
          <ListRow
            icon="menu"
            label="Manage menu"
            onPress={() => router.push("/restaurant-portal/menu" as any)}
          />
          <ListRow icon="settings" label="Settings" onPress={() => router.push("/settings" as any)} last />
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
    paddingHorizontal: 20,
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
  avatarName: { fontSize: 20, fontFamily: "Inter_700Bold", marginBottom: 4, textAlign: "center" },
  avatarSub: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center", marginBottom: 8 },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 16,
  },
  ratingText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  ratingMuted: { fontSize: 12, fontFamily: "Inter_400Regular" },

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
    width: 124,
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

  complianceToggle: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 14,
    gap: 14,
  },
  compliancePanel: {
    borderRadius: 14,
    padding: 16,
    gap: 12,
  },
  complianceNote: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 },
  complianceSubHeader: { fontSize: 14, fontFamily: "Inter_600SemiBold", marginTop: 4 },
  complianceInputRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 10,
    gap: 8,
  },
  complianceInput: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular", padding: 0 },
  complianceScoreRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  sazOptions: { gap: 8 },
  sazOption: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 10,
    gap: 12,
  },
  sazRadio: { width: 16, height: 16, borderRadius: 8, borderWidth: 2 },
  sazLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  sazDesc: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1 },
  saveBtn: {
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 4,
  },
  saveBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#FFF" },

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
