import { Feather, Ionicons } from "@expo/vector-icons";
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

type DocStatus = "not_uploaded" | "uploaded";

interface DocItem {
  id: string;
  label: string;
  desc: string;
  icon: keyof typeof Feather.glyphMap;
}

const REQUIRED_DOCS: DocItem[] = [
  { id: "licence", label: "Driver's licence", desc: "Front and back of your driver's licence", icon: "credit-card" },
  { id: "vehicle_reg", label: "Vehicle registration", desc: "Current vehicle registration document", icon: "file-text" },
  { id: "profile_photo", label: "Profile photo", desc: "Clear headshot photo of yourself", icon: "camera" },
];

const STATUS_CONFIG = {
  unverified: { label: "Not submitted", color: "#6B7280", bg: "#F3F4F6", icon: "alert-circle" as const },
  pending: { label: "Under review", color: "#F5A623", bg: "#FFF8EC", icon: "clock" as const },
  verified: { label: "Verified", color: "#27AE60", bg: "#EAFAF1", icon: "check-circle" as const },
  rejected: { label: "Rejected — resubmit", color: "#EF4444", bg: "#FEF2F2", icon: "x-circle" as const },
};

const VEHICLE_OPTIONS: { id: VehicleType; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: "car", label: "Car", icon: "car-outline" },
  { id: "motorbike", label: "Motorbike", icon: "bicycle-outline" },
  { id: "bicycle", label: "Bicycle", icon: "bicycle-outline" },
  { id: "on_foot", label: "On Foot", icon: "walk-outline" },
];

export default function RiderVerifyScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { userProfile, setUserProfile } = useAppContext();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const status = userProfile.verificationStatus ?? "unverified";
  const statusCfg = STATUS_CONFIG[status];

  const [docStatus, setDocStatus] = useState<Record<string, DocStatus>>(
    Object.fromEntries(REQUIRED_DOCS.map((d) => [d.id, "not_uploaded"]))
  );

  const [nationalId, setNationalId] = useState(userProfile.nationalId ?? "");
  const [vehicleType, setVehicleType] = useState<VehicleType>(userProfile.vehicleType ?? "motorbike");

  const allUploaded = REQUIRED_DOCS.every((d) => docStatus[d.id] === "uploaded");

  const handleUpload = (docId: string) => {
    Alert.alert(
      "Simulate upload",
      "In the full app this opens your camera/gallery. For now we'll mark it as uploaded.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Mark uploaded",
          onPress: () => setDocStatus((prev) => ({ ...prev, [docId]: "uploaded" })),
        },
      ]
    );
  };

  const handleSubmit = async () => {
    if (!allUploaded) {
      Alert.alert("Missing documents", "Please upload all required documents before submitting.");
      return;
    }
    if (!nationalId.trim()) {
      Alert.alert("National ID required", "Please enter your national ID number.");
      return;
    }
    await setUserProfile({
      ...userProfile,
      verificationStatus: "pending",
      nationalId: nationalId.trim(),
      vehicleType,
    });
    Alert.alert(
      "Submitted!",
      "Your verification documents have been submitted. We'll review them within 1–2 business days.",
      [{ text: "OK", onPress: () => router.back() }]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Verification</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Status card */}
        <View style={[styles.statusCard, { backgroundColor: statusCfg.bg, borderColor: statusCfg.color + "40" }]}>
          <Feather name={statusCfg.icon} size={28} color={statusCfg.color} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.statusLabel, { color: statusCfg.color }]}>{statusCfg.label}</Text>
            <Text style={[styles.statusDesc, { color: colors.mutedForeground }]}>
              {status === "unverified" && "Complete verification to start accepting delivery jobs."}
              {status === "pending" && "Your documents are being reviewed. This usually takes 1–2 business days."}
              {status === "verified" && "You are fully verified and can accept delivery jobs."}
              {status === "rejected" && "Some documents were rejected. Please resubmit corrected documents."}
            </Text>
          </View>
        </View>

        {/* National ID input */}
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Driver details</Text>

        <View style={[styles.inputCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.inputLabel, { color: colors.foreground }]}>National ID number</Text>
          <Text style={[styles.inputHint, { color: colors.mutedForeground }]}>
            National ID or employee ID — shown partially to customers for safety
          </Text>
          <TextInput
            value={nationalId}
            onChangeText={setNationalId}
            placeholder="e.g. 63-123456 B78"
            placeholderTextColor={colors.mutedForeground}
            editable={status !== "verified"}
            style={[
              styles.textInput,
              {
                backgroundColor: colors.muted,
                borderColor: colors.border,
                color: colors.foreground,
              },
            ]}
            autoCapitalize="characters"
          />
        </View>

        {/* Vehicle type selector */}
        <View style={[styles.inputCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.inputLabel, { color: colors.foreground }]}>Vehicle type</Text>
          <Text style={[styles.inputHint, { color: colors.mutedForeground }]}>
            Select how you will be making deliveries
          </Text>
          <View style={styles.vehicleChips}>
            {VEHICLE_OPTIONS.map((opt) => {
              const isSelected = vehicleType === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => status !== "verified" && setVehicleType(opt.id)}
                  style={[
                    styles.vehicleChip,
                    {
                      backgroundColor: isSelected ? colors.primary : colors.muted,
                      borderColor: isSelected ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Ionicons name={opt.icon} size={16} color={isSelected ? "#FFF" : colors.mutedForeground} />
                  <Text style={[styles.vehicleChipText, { color: isSelected ? "#FFF" : colors.foreground }]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Documents */}
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Required documents</Text>

        {REQUIRED_DOCS.map((doc) => {
          const uploaded = docStatus[doc.id] === "uploaded";
          return (
            <View
              key={doc.id}
              style={[styles.docCard, { backgroundColor: colors.card, borderColor: uploaded ? colors.success + "50" : colors.border }]}
            >
              <View style={[styles.docIcon, { backgroundColor: uploaded ? colors.success + "15" : colors.secondary }]}>
                <Feather name={doc.icon} size={22} color={uploaded ? colors.success : colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.docLabel, { color: colors.foreground }]}>{doc.label}</Text>
                <Text style={[styles.docDesc, { color: colors.mutedForeground }]}>{doc.desc}</Text>
              </View>
              <Pressable
                onPress={() => handleUpload(doc.id)}
                disabled={status === "verified"}
                style={[
                  styles.uploadBtn,
                  { backgroundColor: uploaded ? colors.success + "15" : colors.primary },
                ]}
              >
                <Feather
                  name={uploaded ? "check" : "upload"}
                  size={14}
                  color={uploaded ? colors.success : "#FFF"}
                />
                <Text style={[styles.uploadBtnText, { color: uploaded ? colors.success : "#FFF" }]}>
                  {uploaded ? "Done" : "Upload"}
                </Text>
              </Pressable>
            </View>
          );
        })}

        {status !== "verified" && (
          <Pressable
            onPress={handleSubmit}
            disabled={!allUploaded || status === "pending"}
            style={[
              styles.submitBtn,
              {
                backgroundColor: allUploaded && status !== "pending" ? colors.primary : colors.muted,
                borderRadius: colors.radius,
              },
            ]}
          >
            <Ionicons
              name="shield-checkmark-outline"
              size={18}
              color={allUploaded && status !== "pending" ? "#FFF" : colors.mutedForeground}
            />
            <Text style={[styles.submitBtnText, { color: allUploaded && status !== "pending" ? "#FFF" : colors.mutedForeground }]}>
              {status === "pending" ? "Awaiting review..." : "Submit for verification"}
            </Text>
          </Pressable>
        )}

        {status === "verified" && (
          <View style={[styles.verifiedBanner, { backgroundColor: colors.success + "18" }]}>
            <Ionicons name="shield-checkmark" size={24} color={colors.success} />
            <Text style={[styles.verifiedText, { color: colors.success }]}>Account fully verified!</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  headerTitle: { flex: 1, fontSize: 18, fontFamily: "Inter_700Bold", textAlign: "center" },
  scroll: { padding: 20, gap: 12 },
  statusCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  statusLabel: { fontSize: 15, fontFamily: "Inter_700Bold", marginBottom: 4 },
  statusDesc: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19 },
  sectionTitle: { fontSize: 17, fontFamily: "Inter_700Bold", marginTop: 8 },
  inputCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  inputLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  inputHint: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 },
  textInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === "ios" ? 12 : 8,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    marginTop: 4,
  },
  vehicleChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 4,
  },
  vehicleChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  vehicleChipText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  docCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  docIcon: { width: 48, height: 48, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  docLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold", marginBottom: 2 },
  docDesc: { fontSize: 12, fontFamily: "Inter_400Regular" },
  uploadBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  uploadBtnText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  submitBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    marginTop: 8,
  },
  submitBtnText: { fontSize: 15, fontFamily: "Inter_700Bold" },
  verifiedBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 16,
    borderRadius: 12,
    marginTop: 8,
  },
  verifiedText: { fontSize: 16, fontFamily: "Inter_700Bold" },
});
