import { Feather, Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import { useAppContext } from "@/context/AppContext";

const APP_VERSION = "1.0.0";
const WHATSAPP_NUMBER = "+2637712345678";
const SUPPORT_EMAIL = "support@phanda.co.zw";

function SectionHeader({ title }: { title: string }) {
  const colors = useColors();
  return (
    <Text style={[styles.sectionHeader, { color: colors.mutedForeground }]}>{title.toUpperCase()}</Text>
  );
}

function SettingRow({
  icon,
  label,
  desc,
  right,
  onPress,
  danger,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  desc?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  danger?: boolean;
}) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.settingRow,
        { borderBottomColor: colors.border, opacity: pressed && onPress ? 0.7 : 1 },
      ]}
    >
      <View style={[styles.settingIcon, { backgroundColor: danger ? colors.destructive + "15" : colors.secondary }]}>
        <Feather name={icon} size={16} color={danger ? colors.destructive : colors.primary} />
      </View>
      <View style={styles.settingInfo}>
        <Text style={[styles.settingLabel, { color: danger ? colors.destructive : colors.foreground }]}>{label}</Text>
        {desc ? <Text style={[styles.settingDesc, { color: colors.mutedForeground }]}>{desc}</Text> : null}
      </View>
      {right ?? (onPress ? <Feather name="chevron-right" size={16} color={colors.mutedForeground} /> : null)}
    </Pressable>
  );
}

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { userProfile, setUserProfile, role } = useAppContext();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const [orderNotifs, setOrderNotifs] = useState(true);
  const [promoNotifs, setPromoNotifs] = useState(false);
  const [deliveryNotifs, setDeliveryNotifs] = useState(true);

  const handleWhatsApp = () => {
    const url = `whatsapp://send?phone=${WHATSAPP_NUMBER}&text=Hi%20Phanda%20support%2C%20I%20need%20help.`;
    Linking.canOpenURL(url).then((can) => {
      if (can) {
        Linking.openURL(url);
      } else {
        Linking.openURL(`https://wa.me/${WHATSAPP_NUMBER.replace("+", "")}`);
      }
    });
  };

  const handleEmail = () => {
    Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=Phanda%20Support`);
  };

  const handleTerms = () => {
    Alert.alert(
      "Terms & Conditions",
      "By using Phanda, you agree to our Terms of Service. Phanda connects customers with local restaurants and delivery partners in Bulawayo, Zimbabwe. All transactions are subject to our refund and cancellation policy. For the full T&C, visit phanda.co.zw/terms.",
      [{ text: "Close" }]
    );
  };

  const handlePrivacy = () => {
    Alert.alert(
      "Privacy Policy",
      "Phanda collects location, contact details, and order history to deliver our services. We do not share personal data with third parties except as required for delivery services. For the full policy, visit phanda.co.zw/privacy.",
      [{ text: "Close" }]
    );
  };

  const handleFAQ = () => {
    Alert.alert(
      "Frequently Asked Questions",
      "Q: How do I cancel an order?\nA: You can cancel from Order Tracking within 2 minutes of placing.\n\nQ: What areas do you deliver to?\nA: Currently Bulawayo CBD and surrounding areas.\n\nQ: What payment methods are accepted?\nA: Cash on delivery, EcoCash, and OneMoney.\n\nQ: How do I become a delivery driver?\nA: Switch to Driver role from your profile and complete verification.",
      [{ text: "Close" }]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Settings</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        <SectionHeader title="Notifications" />
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <SettingRow
            icon="bell"
            label="Order updates"
            desc="Status changes on your active orders"
            right={
              <Switch
                value={orderNotifs}
                onValueChange={setOrderNotifs}
                trackColor={{ false: colors.border, true: colors.primary + "80" }}
                thumbColor={orderNotifs ? colors.primary : colors.mutedForeground}
              />
            }
          />
          <SettingRow
            icon="truck"
            label="Delivery alerts"
            desc="Driver location and ETA updates"
            right={
              <Switch
                value={deliveryNotifs}
                onValueChange={setDeliveryNotifs}
                trackColor={{ false: colors.border, true: colors.primary + "80" }}
                thumbColor={deliveryNotifs ? colors.primary : colors.mutedForeground}
              />
            }
          />
          <SettingRow
            icon="tag"
            label="Promotions & offers"
            desc="Deals, discounts and new restaurant alerts"
            right={
              <Switch
                value={promoNotifs}
                onValueChange={setPromoNotifs}
                trackColor={{ false: colors.border, true: colors.primary + "80" }}
                thumbColor={promoNotifs ? colors.primary : colors.mutedForeground}
              />
            }
          />
        </View>

        <SectionHeader title="Help & Support" />
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <SettingRow icon="help-circle" label="FAQ" desc="Common questions answered" onPress={handleFAQ} />
          <SettingRow icon="message-circle" label="WhatsApp support" desc={WHATSAPP_NUMBER} onPress={handleWhatsApp} />
          <SettingRow icon="mail" label="Email support" desc={SUPPORT_EMAIL} onPress={handleEmail} />
        </View>

        <SectionHeader title="Legal" />
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <SettingRow icon="file-text" label="Terms & Conditions" onPress={handleTerms} />
          <SettingRow icon="shield" label="Privacy Policy" onPress={handlePrivacy} />
        </View>

        <SectionHeader title="App" />
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <SettingRow
            icon="info"
            label="App version"
            right={<Text style={[styles.versionText, { color: colors.mutedForeground }]}>v{APP_VERSION}</Text>}
          />
          <SettingRow
            icon="globe"
            label="Language"
            right={<Text style={[styles.versionText, { color: colors.mutedForeground }]}>English</Text>}
          />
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
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  headerTitle: { flex: 1, fontSize: 18, fontFamily: "Inter_700Bold", textAlign: "center" },
  scroll: { paddingTop: 8 },
  sectionHeader: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1.2,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 6,
  },
  section: {
    marginHorizontal: 20,
    borderRadius: 12,
    overflow: "hidden",
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  settingIcon: { width: 32, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  settingInfo: { flex: 1 },
  settingLabel: { fontSize: 15, fontFamily: "Inter_500Medium" },
  settingDesc: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  versionText: { fontSize: 14, fontFamily: "Inter_400Regular" },
});
