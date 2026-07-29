import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";

import { useAppContext, type Role, type UserProfile } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

interface RoleCard {
  role: Role;
  label: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
}

const ROLES: RoleCard[] = [
  {
    role: "customer",
    label: "Order Food",
    subtitle: "Browse restaurants and get meals delivered to you",
    icon: "bag-handle",
    color: "#1B3CC0",
  },
  {
    role: "rider",
    label: "Deliver",
    subtitle: "Accept delivery jobs and earn income on your schedule",
    icon: "bicycle",
    color: "#27AE60",
  },
  {
    role: "restaurant",
    label: "Sell Food",
    subtitle: "Manage incoming orders and grow your restaurant sales",
    icon: "restaurant",
    color: "#E67E22",
  },
];

function RoleButton({ card, onPress }: { card: RoleCard; onPress: () => void }) {
  const colors = useColors();
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scale, { toValue: 0.97, useNativeDriver: true }).start();
  };
  const handlePressOut = () => {
    Animated.spring(scale, { toValue: 1, useNativeDriver: true }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        testID={`role-${card.role}`}
        style={[styles.roleCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}
      >
        <View style={[styles.iconContainer, { backgroundColor: card.color + "18", borderRadius: 14 }]}>
          <Ionicons name={card.icon} size={26} color={card.color} />
        </View>
        <View style={styles.roleText}>
          <Text style={[styles.roleLabel, { color: colors.foreground }]}>{card.label}</Text>
          <Text style={[styles.roleSubtitle, { color: colors.mutedForeground }]}>{card.subtitle}</Text>
        </View>
        <View style={[styles.arrowCircle, { backgroundColor: colors.secondary }]}>
          <Ionicons name="chevron-forward" size={16} color={colors.primary} />
        </View>
      </Pressable>
    </Animated.View>
  );
}

export default function RoleSelectScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { setRole, setUserProfile } = useAppContext();

  const [step, setStep] = useState<"role" | "profile">("role");
  const [pendingRole, setPendingRole] = useState<Role | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [nameError, setNameError] = useState("");

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const handleSelectRole = (role: Role) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setPendingRole(role);
    setStep("profile");
  };

  const handleContinue = async () => {
    if (!name.trim()) {
      setNameError("Please enter your name to continue.");
      return;
    }
    setNameError("");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const profile: UserProfile = {
      name: name.trim(),
      phone: phone.trim(),
      savedAddresses: [],
    };
    await setUserProfile(profile);
    await setRole(pendingRole!);

    if (pendingRole === "customer") router.replace("/(tabs)");
    else if (pendingRole === "rider") router.replace("/rider");
    else router.replace("/restaurant-portal");
  };

  const handleBack = () => {
    setStep("role");
    setNameError("");
  };

  if (step === "profile") {
    const roleCard = ROLES.find((r) => r.role === pendingRole)!;
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <KeyboardAwareScrollViewCompat
          contentContainerStyle={[styles.profileContent, { paddingTop: topPad + 32, paddingBottom: insets.bottom + 40 }]}
          keyboardShouldPersistTaps="handled"
          bottomOffset={20}
        >
          <View style={styles.profileHeader}>
            <View style={[styles.profileIconCircle, { backgroundColor: roleCard.color + "18" }]}>
              <Ionicons name={roleCard.icon} size={36} color={roleCard.color} />
            </View>
            <Text style={[styles.profileTitle, { color: colors.foreground }]}>{roleCard.label}</Text>
            <Text style={[styles.profileSubtitle, { color: colors.mutedForeground }]}>
              Set up your profile to get started
            </Text>
          </View>

          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>YOUR DETAILS</Text>

          <View style={[styles.fieldGroup, { backgroundColor: colors.card, borderRadius: colors.radius, borderColor: colors.border }]}>
            <View style={[styles.fieldRow, { borderBottomColor: colors.border }]}>
              <View style={[styles.fieldIcon, { backgroundColor: colors.secondary, borderRadius: 10 }]}>
                <Ionicons name="person-outline" size={18} color={colors.primary} />
              </View>
              <View style={styles.fieldContent}>
                <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Full name *</Text>
                <TextInput
                  value={name}
                  onChangeText={(t) => { setName(t); setNameError(""); }}
                  placeholder="e.g. Tendai Moyo"
                  placeholderTextColor={colors.mutedForeground}
                  style={[styles.fieldInput, { color: colors.foreground }]}
                  autoFocus
                  testID="profile-name-input"
                  returnKeyType="next"
                />
              </View>
            </View>
            {nameError ? (
              <Text style={[styles.errorText, { color: colors.destructive }]}>{nameError}</Text>
            ) : null}
            <View style={[styles.fieldRow, { borderBottomWidth: 0 }]}>
              <View style={[styles.fieldIcon, { backgroundColor: colors.secondary, borderRadius: 10 }]}>
                <Ionicons name="call-outline" size={18} color={colors.primary} />
              </View>
              <View style={styles.fieldContent}>
                <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Phone number (optional)</Text>
                <TextInput
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="e.g. 0771 234 567"
                  placeholderTextColor={colors.mutedForeground}
                  style={[styles.fieldInput, { color: colors.foreground }]}
                  keyboardType="phone-pad"
                  testID="profile-phone-input"
                  returnKeyType="done"
                  onSubmitEditing={handleContinue}
                />
              </View>
            </View>
          </View>

          <Pressable
            onPress={handleContinue}
            testID="profile-continue-btn"
            style={[styles.continueBtn, { backgroundColor: colors.primary, borderRadius: colors.radius }]}
          >
            <Text style={[styles.continueBtnText, { color: "#FFF" }]}>Continue</Text>
            <Ionicons name="arrow-forward" size={18} color="#FFF" />
          </Pressable>

          <Pressable onPress={handleBack} style={styles.backLink}>
            <Ionicons name="chevron-back" size={16} color={colors.mutedForeground} />
            <Text style={[styles.backLinkText, { color: colors.mutedForeground }]}>Back to role selection</Text>
          </Pressable>
        </KeyboardAwareScrollViewCompat>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.topSection, { paddingTop: topPad + 20, backgroundColor: colors.card }]}>
        <View style={[styles.brandIcon, { backgroundColor: colors.primary }]}>
          <Image
            source={require("@/assets/images/logo p only.jpeg")}
            style={styles.brandLogo}
            contentFit="cover"
          />
        </View>
        <Text style={[styles.brandTitle, { color: colors.foreground }]}>Phanda Order</Text>
        <Text style={[styles.brandSubtitle, { color: colors.mutedForeground }]}>
          Hustle delivered.
        </Text>
      </View>

      <KeyboardAwareScrollViewCompat
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}
        keyboardShouldPersistTaps="handled"
        bottomOffset={20}
      >
        <Text style={[styles.chooseLabel, { color: colors.mutedForeground }]}>
          HOW ARE YOU USING THE APP?
        </Text>
        <View style={styles.cards}>
          {ROLES.map((card) => (
            <RoleButton key={card.role} card={card} onPress={() => handleSelectRole(card.role)} />
          ))}
        </View>
      </KeyboardAwareScrollViewCompat>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topSection: {
    alignItems: "center",
    paddingHorizontal: 24,
    paddingBottom: 28,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  brandIcon: {
    width: 72,
    height: 72,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
    overflow: "hidden",
  },
  brandLogo: {
    width: 72,
    height: 72,
  },
  brandTitle: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    marginBottom: 6,
  },
  brandSubtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 28,
  },
  chooseLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1.2,
    marginBottom: 14,
  },
  cards: { gap: 12 },
  roleCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderWidth: 1.5,
    gap: 14,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  iconContainer: {
    width: 52,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
  },
  roleText: { flex: 1 },
  roleLabel: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    marginBottom: 2,
  },
  roleSubtitle: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
  arrowCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  profileContent: {
    paddingHorizontal: 24,
    gap: 16,
  },
  profileHeader: {
    alignItems: "center",
    marginBottom: 8,
  },
  profileIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  profileTitle: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    marginBottom: 6,
  },
  profileSubtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  sectionLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1.2,
    marginBottom: -4,
  },
  fieldGroup: {
    overflow: "hidden",
    borderWidth: 1,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  fieldRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  fieldIcon: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  fieldContent: { flex: 1 },
  fieldLabel: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  fieldInput: {
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    padding: 0,
  },
  errorText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    paddingHorizontal: 14,
    paddingBottom: 10,
    marginTop: -4,
  },
  continueBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    gap: 8,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  continueBtnText: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
  },
  backLink: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingVertical: 4,
  },
  backLinkText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
});
