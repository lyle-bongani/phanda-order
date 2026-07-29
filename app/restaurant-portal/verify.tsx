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

import { useAppContext } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

type DocStatus = "not_uploaded" | "uploaded";

const REQUIRED_DOCS = [
  { id: "business_licence", label: "Business licence", desc: "Valid certificate of incorporation or trading licence", icon: "briefcase" as const },
  { id: "food_safety", label: "Food safety certificate", desc: "Current food safety / health certificate", icon: "shield" as const },
  { id: "restaurant_photo", label: "Restaurant photo", desc: "Clear exterior or interior photo of your restaurant", icon: "camera" as const },
];

const STATUS_CONFIG = {
  unverified: { label: "Not submitted", color: "#6B7280", bg: "#F3F4F6", icon: "alert-circle" as const },
  pending: { label: "Under review", color: "#F5A623", bg: "#FFF8EC", icon: "clock" as const },
  verified: { label: "Verified", color: "#27AE60", bg: "#EAFAF1", icon: "check-circle" as const },
  rejected: { label: "Rejected — resubmit", color: "#EF4444", bg: "#FEF2F2", icon: "x-circle" as const },
};

export default function RestaurantVerifyScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { userProfile, setUserProfile } = useAppContext();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const status = userProfile.verificationStatus ?? "unverified";
  const statusCfg = STATUS_CONFIG[status];

  const [regNumber, setRegNumber] = useState("");
  const [docStatus, setDocStatus] = useState<Record<string, DocStatus>>(
    Object.fromEntries(REQUIRED_DOCS.map((d) => [d.id, "not_uploaded"]))
  );

  const allUploaded = REQUIRED_DOCS.every((d) => docStatus[d.id] === "uploaded");
  const canSubmit = allUploaded && regNumber.trim().length > 3 && status !== "pending";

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
    if (!canSubmit) return;
    await setUserProfile({ ...userProfile, verificationStatus: "pending" });
    Alert.alert(
      "Submitted!",
      "Your restaurant verification has been submitted. We'll review it within 2–3 business days.",
      [{ text: "OK", onPress: () => router.back() }]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Restaurant Verification</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.statusCard, { backgroundColor: statusCfg.bg, borderColor: statusCfg.color + "40" }]}>
          <Feather name={statusCfg.icon} size={28} color={statusCfg.color} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.statusLabel, { color: statusCfg.color }]}>{statusCfg.label}</Text>
            <Text style={[styles.statusDesc, { color: colors.mutedForeground }]}>
              {status === "unverified" && "Complete verification so customers can place orders at your restaurant."}
              {status === "pending" && "Your documents are under review. This usually takes 2–3 business days."}
              {status === "verified" && "Your restaurant is verified and visible to customers."}
              {status === "rejected" && "Some details were rejected. Please correct and resubmit."}
            </Text>
          </View>
        </View>

        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Business registration</Text>
        <View style={[styles.inputWrap, { backgroundColor: colors.muted, borderColor: colors.border }]}>
          <Feather name="hash" size={16} color={colors.mutedForeground} />
          <TextInput
            value={regNumber}
            onChangeText={setRegNumber}
            placeholder="Business registration number"
            placeholderTextColor={colors.mutedForeground}
            style={[styles.textInput, { color: colors.foreground }]}
            editable={status !== "verified"}
          />
        </View>

        <Text style={[styles.sectionTitle, { color: colors.foreground, marginTop: 8 }]}>Required documents</Text>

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
                style={[styles.uploadBtn, { backgroundColor: uploaded ? colors.success + "15" : colors.primary }]}
              >
                <Feather name={uploaded ? "check" : "upload"} size={14} color={uploaded ? colors.success : "#FFF"} />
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
            disabled={!canSubmit}
            style={[
              styles.submitBtn,
              { backgroundColor: canSubmit ? colors.primary : colors.muted, borderRadius: colors.radius },
            ]}
          >
            <Ionicons name="shield-checkmark-outline" size={18} color={canSubmit ? "#FFF" : colors.mutedForeground} />
            <Text style={[styles.submitBtnText, { color: canSubmit ? "#FFF" : colors.mutedForeground }]}>
              {status === "pending" ? "Awaiting review..." : "Submit for verification"}
            </Text>
          </Pressable>
        )}

        {status === "verified" && (
          <View style={[styles.verifiedBanner, { backgroundColor: colors.success + "18" }]}>
            <Ionicons name="shield-checkmark" size={24} color={colors.success} />
            <Text style={[styles.verifiedText, { color: colors.success }]}>Restaurant fully verified!</Text>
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
  headerTitle: { flex: 1, fontSize: 17, fontFamily: "Inter_700Bold", textAlign: "center" },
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
  sectionTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  textInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular", padding: 0 },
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
