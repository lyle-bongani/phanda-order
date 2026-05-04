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

function MenuItem({ icon, label, value, onPress, danger }: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  value?: string;
  onPress?: () => void;
  danger?: boolean;
}) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.menuItem, { borderBottomColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
    >
      <View style={[styles.menuIcon, { backgroundColor: danger ? colors.destructive + "15" : colors.secondary, borderRadius: 8 }]}>
        <Feather name={icon} size={16} color={danger ? colors.destructive : colors.primary} />
      </View>
      <Text style={[styles.menuLabel, { color: danger ? colors.destructive : colors.foreground }]}>{label}</Text>
      {value && <Text style={[styles.menuValue, { color: colors.mutedForeground }]}>{value}</Text>}
      {onPress && <Feather name="chevron-right" size={16} color={colors.mutedForeground} style={styles.menuChevron} />}
    </Pressable>
  );
}

const ROLE_LABELS: Record<Role, string> = {
  customer: "Customer",
  rider: "Delivery Rider",
  restaurant: "Restaurant",
};

const ROLE_ICONS: Record<Role, keyof typeof Ionicons.glyphMap> = {
  customer: "bag-handle",
  rider: "bicycle",
  restaurant: "restaurant",
};

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { role, setRole, orders, userProfile, setUserProfile, addSavedAddress, removeSavedAddress } = useAppContext();

  const [showAddresses, setShowAddresses] = useState(false);
  const [newAddress, setNewAddress] = useState("");
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [editName, setEditName] = useState(userProfile.name);
  const [editPhone, setEditPhone] = useState(userProfile.phone);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const deliveredCount = orders.filter((o) => o.status === "delivered").length;
  const totalSpent = orders.reduce((sum, o) => sum + o.total, 0);

  const displayName = userProfile.name || (role ? ROLE_LABELS[role] : "Guest");

  const handleSwitchRole = () => {
    Alert.alert(
      "Switch role",
      "You will return to the role selection screen.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Switch",
          onPress: async () => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            await setRole(null);
            router.replace("/role-select");
          },
        },
      ]
    );
  };

  const handleSaveProfile = async () => {
    if (!editName.trim()) return;
    await setUserProfile({ ...userProfile, name: editName.trim(), phone: editPhone.trim() });
    setShowEditProfile(false);
  };

  const handleAddAddress = async () => {
    if (!newAddress.trim()) return;
    await addSavedAddress(newAddress.trim());
    setNewAddress("");
  };

  const handleRemoveAddress = (address: string) => {
    Alert.alert("Remove address", `Remove "${address}"?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => removeSavedAddress(address) },
    ]);
  };

  return (
    <ScreenTransition type="fade">
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 16, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Profile</Text>
        <Pressable
          onPress={() => { setEditName(userProfile.name); setEditPhone(userProfile.phone); setShowEditProfile(true); }}
          style={[styles.editBtn, { backgroundColor: colors.secondary, borderRadius: 8 }]}
          testID="edit-profile-btn"
        >
          <Feather name="edit-2" size={15} color={colors.primary} />
        </Pressable>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 100 + (Platform.OS === "web" ? 14 : 0) }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.profileCard, { backgroundColor: colors.card, borderRadius: colors.radius,
          shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 16, shadowOffset: { width: 0, height: 4 }, elevation: 4 }]}>
          <View style={[styles.profileBanner, { backgroundColor: colors.primary,
            borderTopLeftRadius: colors.radius, borderTopRightRadius: colors.radius }]} />
          <View style={{ alignItems: "center", paddingHorizontal: 20, paddingBottom: 22 }}>
            <View style={[styles.avatarRing, { borderColor: colors.card, backgroundColor: colors.primary }]}>
              <Ionicons name={role ? ROLE_ICONS[role] : "person"} size={30} color="#FFF" />
            </View>
            <Text style={[styles.profileName, { color: colors.foreground }]}>{displayName}</Text>
            {userProfile.phone ? (
              <Text style={[styles.profilePhone, { color: colors.mutedForeground }]}>{userProfile.phone}</Text>
            ) : null}
            <View style={[styles.roleBadge, { backgroundColor: colors.primary + "15", borderRadius: 20 }]}>
              <Text style={[styles.locationLabel, { color: colors.primary }]}>
                {role ? ROLE_LABELS[role] : "Guest"} · Bulawayo CBD
              </Text>
            </View>
          </View>
        </View>

        <View style={[styles.statsRow, { backgroundColor: colors.card }]}>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: colors.primary }]}>{deliveredCount}</Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Orders</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: colors.primary }]}>${totalSpent.toFixed(2)}</Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Spent</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: colors.primary }]}>{userProfile.savedAddresses.length}</Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Addresses</Text>
          </View>
        </View>

        {showEditProfile && (
          <View style={[styles.editCard, { backgroundColor: colors.card, borderRadius: colors.radius, borderColor: colors.border }]}>
            <Text style={[styles.editCardTitle, { color: colors.foreground }]}>Edit profile</Text>
            <View style={[styles.inputRow, { backgroundColor: colors.muted, borderColor: colors.border, borderRadius: 8 }]}>
              <Ionicons name="person-outline" size={16} color={colors.mutedForeground} />
              <TextInput
                value={editName}
                onChangeText={setEditName}
                placeholder="Full name"
                placeholderTextColor={colors.mutedForeground}
                style={[styles.inputField, { color: colors.foreground }]}
                testID="edit-name-input"
              />
            </View>
            <View style={[styles.inputRow, { backgroundColor: colors.muted, borderColor: colors.border, borderRadius: 8 }]}>
              <Ionicons name="call-outline" size={16} color={colors.mutedForeground} />
              <TextInput
                value={editPhone}
                onChangeText={setEditPhone}
                placeholder="Phone number"
                placeholderTextColor={colors.mutedForeground}
                style={[styles.inputField, { color: colors.foreground }]}
                keyboardType="phone-pad"
                testID="edit-phone-input"
              />
            </View>
            <View style={styles.editActions}>
              <Pressable
                onPress={() => setShowEditProfile(false)}
                style={[styles.editActionBtn, { backgroundColor: colors.secondary, borderRadius: 8 }]}
              >
                <Text style={[styles.editActionText, { color: colors.foreground }]}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleSaveProfile}
                style={[styles.editActionBtn, { backgroundColor: colors.primary, borderRadius: 8, flex: 1 }]}
                testID="save-profile-btn"
              >
                <Text style={[styles.editActionText, { color: colors.primaryForeground }]}>Save</Text>
              </Pressable>
            </View>
          </View>
        )}

        <View style={[styles.section, { backgroundColor: colors.card, marginTop: 16 }]}>
          <Pressable
            onPress={() => setShowAddresses((v) => !v)}
            style={({ pressed }) => [styles.menuItem, { borderBottomColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
            testID="saved-addresses-btn"
          >
            <View style={[styles.menuIcon, { backgroundColor: colors.secondary, borderRadius: 8 }]}>
              <Feather name="map-pin" size={16} color={colors.primary} />
            </View>
            <Text style={[styles.menuLabel, { color: colors.foreground }]}>Saved addresses</Text>
            {userProfile.savedAddresses.length > 0 && (
              <Text style={[styles.menuValue, { color: colors.mutedForeground }]}>{userProfile.savedAddresses.length}</Text>
            )}
            <Feather name={showAddresses ? "chevron-up" : "chevron-down"} size={16} color={colors.mutedForeground} style={styles.menuChevron} />
          </Pressable>

          {showAddresses && (
            <View style={[styles.addressesPanel, { borderTopColor: colors.border }]}>
              {userProfile.savedAddresses.length === 0 ? (
                <Text style={[styles.emptyAddresses, { color: colors.mutedForeground }]}>No saved addresses yet</Text>
              ) : (
                userProfile.savedAddresses.map((addr, i) => (
                  <View key={i} style={[styles.addressRow, { borderBottomColor: colors.border }]}>
                    <Ionicons name="location-outline" size={14} color={colors.primary} style={{ marginTop: 2 }} />
                    <Text style={[styles.addressText, { color: colors.foreground }]} numberOfLines={2}>{addr}</Text>
                    <Pressable onPress={() => handleRemoveAddress(addr)} hitSlop={8}>
                      <Feather name="x" size={15} color={colors.mutedForeground} />
                    </Pressable>
                  </View>
                ))
              )}
              <View style={[styles.addAddressRow, { borderTopColor: colors.border }]}>
                <Ionicons name="add-circle-outline" size={16} color={colors.primary} />
                <TextInput
                  value={newAddress}
                  onChangeText={setNewAddress}
                  placeholder="Add new address..."
                  placeholderTextColor={colors.mutedForeground}
                  style={[styles.addAddressInput, { color: colors.foreground }]}
                  returnKeyType="done"
                  onSubmitEditing={handleAddAddress}
                  testID="add-address-input"
                />
                {newAddress.trim() ? (
                  <Pressable onPress={handleAddAddress} testID="add-address-btn">
                    <Feather name="check" size={16} color={colors.primary} />
                  </Pressable>
                ) : null}
              </View>
            </View>
          )}

          <MenuItem icon="bell" label="Notifications" onPress={() => {}} />
          <MenuItem icon="help-circle" label="Help & support" onPress={() => {}} />
          <MenuItem icon="info" label="App version" value="1.0.0" />
        </View>

        <View style={[styles.section, { backgroundColor: colors.card, marginTop: 12 }]}>
          <MenuItem icon="refresh-cw" label="Switch role" onPress={handleSwitchRole} danger />
        </View>
      </ScrollView>
    </View>
    </ScreenTransition>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerTitle: { fontSize: 24, fontFamily: "Inter_700Bold" },
  editBtn: { width: 34, height: 34, alignItems: "center", justifyContent: "center" },
  profileCard: {
    margin: 20,
  },
  profileBanner: {
    height: 84,
  },
  avatarRing: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 4,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -40,
    alignSelf: "center",
    marginBottom: 12,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  profileName: { fontSize: 20, fontFamily: "Inter_700Bold", marginBottom: 4, textAlign: "center" },
  profilePhone: { fontSize: 14, fontFamily: "Inter_400Regular", marginBottom: 8, textAlign: "center" },
  roleBadge: { paddingHorizontal: 14, paddingVertical: 6 },
  locationLabel: { fontSize: 13, fontFamily: "Inter_500Medium", textAlign: "center" },
  statsRow: {
    flexDirection: "row",
    marginHorizontal: 20,
    borderRadius: 12,
    padding: 16,
  },
  statItem: { flex: 1, alignItems: "center" },
  statValue: { fontSize: 20, fontFamily: "Inter_700Bold", marginBottom: 2 },
  statLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  statDivider: { width: 1, marginHorizontal: 8 },
  editCard: {
    marginHorizontal: 20,
    marginTop: 16,
    padding: 16,
    borderWidth: 1,
    gap: 10,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  editCardTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", marginBottom: 2 },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    gap: 8,
  },
  inputField: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular", padding: 0 },
  editActions: { flexDirection: "row", gap: 10 },
  editActionBtn: { paddingVertical: 10, paddingHorizontal: 16, alignItems: "center", justifyContent: "center" },
  editActionText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  section: { marginHorizontal: 20, borderRadius: 12, overflow: "hidden" },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  menuIcon: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  menuLabel: { flex: 1, fontSize: 15, fontFamily: "Inter_500Medium" },
  menuValue: { fontSize: 13, fontFamily: "Inter_400Regular" },
  menuChevron: { marginLeft: 4 },
  addressesPanel: { borderTopWidth: 1, paddingVertical: 4 },
  emptyAddresses: { fontSize: 13, fontFamily: "Inter_400Regular", paddingHorizontal: 14, paddingVertical: 12 },
  addressRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 8,
  },
  addressText: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  addAddressRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
    gap: 8,
  },
  addAddressInput: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular", padding: 0 },
});
