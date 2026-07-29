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

import { useAppContext, type Role } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { ScreenTransition } from "@/components/ScreenTransition";

const ROLE_LABELS: Record<Role, string> = {
  customer: "Customer",
  rider: "Delivery Driver",
  restaurant: "Restaurant",
};

const ROLE_ICONS: Record<Role, keyof typeof Ionicons.glyphMap> = {
  customer: "bag-handle",
  rider: "bicycle",
  restaurant: "restaurant",
};

function InfoRow({
  icon,
  label,
  value,
  placeholder,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string;
  placeholder?: string;
  onPress?: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.infoRow,
        { borderBottomColor: colors.border, opacity: pressed && onPress ? 0.7 : 1 },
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
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  masked: string;
  onPress?: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.docCard,
        { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.8 : 1 },
      ]}
    >
      <View style={[styles.docIconWrap, { backgroundColor: colors.secondary }]}>
        <Ionicons name={icon} size={22} color={colors.primary} />
      </View>
      <Text style={[styles.docTitle, { color: colors.foreground }]}>{title}</Text>
      <Text style={[styles.docMasked, { color: colors.mutedForeground }]} numberOfLines={1}>
        {masked}
      </Text>
    </Pressable>
  );
}

function SectionHeader({
  title,
  onPress,
}: {
  title: string;
  onPress?: () => void;
}) {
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
        <Feather
          name={icon}
          size={16}
          color={danger ? colors.destructive : colors.primary}
        />
      </View>
      <Text
        style={[styles.listLabel, { color: danger ? colors.destructive : colors.foreground }]}
      >
        {label}
      </Text>
      <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
    </Pressable>
  );
}

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { role, setRole, orders, userProfile, setUserProfile, addSavedAddress } = useAppContext();

  const [editField, setEditField] = useState<"phone" | "email" | "address" | null>(null);
  const [editValue, setEditValue] = useState("");

  const deliveredCount = orders.filter((o) => o.status === "delivered").length;
  const totalSpent = orders.reduce((sum, o) => sum + o.total, 0);
  const displayName = userProfile.name || (role ? ROLE_LABELS[role] : "Guest");
  const firstAddress = userProfile.savedAddresses[0] ?? null;

  const openEdit = (field: "phone" | "email" | "address") => {
    const current =
      field === "phone"
        ? userProfile.phone
        : field === "email"
        ? userProfile.email ?? ""
        : firstAddress ?? "";
    setEditValue(current);
    setEditField(field);
  };

  const saveEdit = async () => {
    if (editField === "phone") {
      await setUserProfile({ ...userProfile, phone: editValue.trim() });
    } else if (editField === "email") {
      await setUserProfile({ ...userProfile, email: editValue.trim() } as typeof userProfile);
    } else if (editField === "address") {
      if (editValue.trim()) await addSavedAddress(editValue.trim());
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
    <ScreenTransition type="fade">
      <View style={[styles.container, { backgroundColor: "#FFFFFF" }]}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scroll,
            { paddingBottom: insets.bottom + 110 + (Platform.OS === "web" ? 14 : 0) },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          {/* Avatar + Name */}
          <View style={[styles.avatarCard, { backgroundColor: colors.card }]}>
            <View style={styles.avatarWrap}>
              <View style={[styles.avatarCircle, { backgroundColor: colors.primary }]}>
                <Ionicons
                  name={role ? ROLE_ICONS[role] : "person"}
                  size={38}
                  color="#FFF"
                />
              </View>
              <Pressable
                onPress={() => {
                  setEditValue(userProfile.name);
                  setEditField(null);
                  Alert.prompt
                    ? Alert.prompt("Edit name", undefined, (v) => {
                        if (v?.trim()) setUserProfile({ ...userProfile, name: v.trim() });
                      }, "plain-text", userProfile.name)
                    : null;
                }}
                style={[styles.editBadge, { backgroundColor: colors.primary, borderColor: colors.card }]}
              >
                <Feather name="edit-2" size={11} color="#FFF" />
              </Pressable>
            </View>
            <Text style={[styles.avatarName, { color: colors.foreground }]}>{displayName}</Text>
            <View style={[styles.rolePill, { backgroundColor: colors.secondary }]}>
              <Text style={[styles.rolePillText, { color: colors.primary }]}>
                {role ? ROLE_LABELS[role] : "Guest"} · Bulawayo CBD
              </Text>
            </View>

            {/* Mini stats */}
            <View style={[styles.statsRow, { borderTopColor: colors.border }]}>
              <View style={styles.statItem}>
                <Text style={[styles.statVal, { color: colors.primary }]}>{deliveredCount}</Text>
                <Text style={[styles.statLbl, { color: colors.mutedForeground }]}>Orders</Text>
              </View>
              <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
              <View style={styles.statItem}>
                <Text style={[styles.statVal, { color: colors.primary }]}>${totalSpent.toFixed(0)}</Text>
                <Text style={[styles.statLbl, { color: colors.mutedForeground }]}>Spent</Text>
              </View>
              <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
              <View style={styles.statItem}>
                <Text style={[styles.statVal, { color: colors.primary }]}>
                  {userProfile.savedAddresses.length}
                </Text>
                <Text style={[styles.statLbl, { color: colors.mutedForeground }]}>Addresses</Text>
              </View>
            </View>
          </View>

          {/* Edit inline field */}
          {editField && (
            <View
              style={[
                styles.editInlineCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.editInlineTitle, { color: colors.foreground }]}>
                {editField === "phone"
                  ? "Edit phone"
                  : editField === "email"
                  ? "Edit email"
                  : "Add address"}
              </Text>
              <View
                style={[
                  styles.editInlineRow,
                  { backgroundColor: colors.muted, borderColor: colors.border },
                ]}
              >
                <TextInput
                  value={editValue}
                  onChangeText={setEditValue}
                  placeholder={
                    editField === "phone"
                      ? "+263 7XX XXX XXX"
                      : editField === "email"
                      ? "your@email.com"
                      : "Enter address"
                  }
                  placeholderTextColor={colors.mutedForeground}
                  style={[styles.editInlineInput, { color: colors.foreground }]}
                  keyboardType={editField === "phone" ? "phone-pad" : editField === "email" ? "email-address" : "default"}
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
              value={firstAddress ?? undefined}
              placeholder="Add delivery address"
              onPress={() => openEdit("address")}
            />
          </View>

          {/* My documents */}
          <SectionHeader title="My documents" onPress={() => router.push("/settings")} />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.docRow}
          >
            <DocCard
              icon="document-text-outline"
              title="National ID"
              masked="Not added"
              onPress={() => router.push("/settings")}
            />
            <DocCard
              icon="card-outline"
              title="Payment"
              masked="Cash on delivery"
              onPress={() => router.push("/(tabs)/cart")}
            />
            {userProfile.savedAddresses.length > 0 && (
              <DocCard
                icon="location-outline"
                title="Addresses"
                masked={`${userProfile.savedAddresses.length} saved`}
                onPress={() => openEdit("address")}
              />
            )}
          </ScrollView>

          {/* Settings section */}
          <SectionHeader title="Advanced settings" />
          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <ListRow icon="bell" label="Notifications" onPress={() => router.push("/settings")} />
            <ListRow icon="help-circle" label="Help & support" onPress={() => router.push("/settings")} />
            <ListRow icon="info" label="About" onPress={() => router.push("/settings")} last />
          </View>

          {/* Switch role */}
          <View style={[styles.card, { backgroundColor: colors.card, marginTop: 4 }]}>
            <ListRow icon="refresh-cw" label="Switch role" onPress={handleSwitchRole} danger last />
          </View>
        </ScrollView>
      </View>
    </ScreenTransition>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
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
  avatarName: { fontSize: 20, fontFamily: "Inter_700Bold", marginBottom: 6, textAlign: "center" },
  rolePill: { paddingHorizontal: 14, paddingVertical: 5, borderRadius: 20, marginBottom: 16 },
  rolePillText: { fontSize: 12, fontFamily: "Inter_500Medium" },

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

  editInlineCard: {
    borderRadius: 14,
    padding: 16,
    gap: 10,
  },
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

  card: {
    borderRadius: 14,
    overflow: "hidden",
  },

  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 14,
  },
  infoIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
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
  docIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  docTitle: { fontSize: 13, fontFamily: "Inter_600SemiBold", lineHeight: 16 },
  docMasked: { fontSize: 11, fontFamily: "Inter_400Regular", lineHeight: 15 },

  listRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 14,
  },
  listIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  listLabel: { flex: 1, fontSize: 15, fontFamily: "Inter_500Medium" },
});
