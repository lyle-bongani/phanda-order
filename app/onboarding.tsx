import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import {
  Dimensions,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewToken,
} from "react-native";
import Reanimated, { FadeInDown, FadeInUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppContext } from "@/context/AppContext";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

// Phanda Order brand blue extracted from official brand identity
const BRAND_BLUE = "#1B3CC0";
const ONBOARDING_HERO_BLUE = "#021D88";
const BRAND_BLUE_LIGHT = "#E8F0FE";

interface OnboardSlide {
  id: string;
  useLogo?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  iconBg: string;
  title: string;
  subtitle: string;
  accent: string;
}

const SLIDES: OnboardSlide[] = [
  {
    id: "welcome",
    useLogo: true,
    iconColor: "#FFFFFF",
    iconBg: BRAND_BLUE,
    title: "Phanda Order",
    subtitle: "Fast food delivery in Bulawayo CBD.\nHustle delivered.",
    accent: ONBOARDING_HERO_BLUE,
  },
  {
    id: "how",
    icon: "flash",
    iconColor: "#FFFFFF",
    iconBg: "#F5A623",
    title: "How it works",
    subtitle: "Order from local restaurants, track your driver in real time, and pay with cash, EcoCash, OneMoney, or PayNow.",
    accent: "#F5A623",
  },
  {
    id: "start",
    icon: "rocket",
    iconColor: "#FFFFFF",
    iconBg: "#27AE60",
    title: "Ready to go?",
    subtitle: "Whether you want to order food, deliver for income, or manage your restaurant — we've got you covered.",
    accent: "#27AE60",
  },
];

const FEATURE_ROWS = [
  { icon: "bag-handle-outline" as const, label: "Order food", desc: "Browse verified local restaurants" },
  { icon: "navigate-outline" as const, label: "Live tracking", desc: "See your driver's route in real time" },
  { icon: "card-outline" as const, label: "Flexible payments", desc: "Cash, EcoCash, OneMoney & PayNow" },
];

function SlideItem({ slide, index }: { slide: OnboardSlide; index: number }) {
  const isMiddle = index === 1;
  const isFirst = index === 0;

  return (
    <View style={[styles.slide, { width: SCREEN_WIDTH }]}>
      {/* Hero area */}
      <Reanimated.View entering={FadeInUp.delay(100).duration(500)} style={styles.heroArea}>
        {isFirst ? (
          // Phanda Order full brand lockup (wordmark + tagline on blue)
          <View style={[styles.logoContainer, { backgroundColor: ONBOARDING_HERO_BLUE }]}>
            <Image
              source={require("@/assets/images/logo full.jpeg")}
              style={styles.logoImage}
              contentFit="contain"
            />
          </View>
        ) : (
          <View style={[styles.iconOuter, { backgroundColor: slide.accent + "18" }]}>
            <View style={[styles.iconInner, { backgroundColor: slide.iconBg }]}>
              <Ionicons name={slide.icon!} size={54} color={slide.iconColor} />
            </View>
          </View>
        )}
      </Reanimated.View>

      {/* Text */}
      <Reanimated.View entering={FadeInDown.delay(200).duration(500)} style={styles.textArea}>
        {!isFirst && (
          <Text style={[styles.slideTitle, { color: "#0D1B3E" }]}>
            {slide.title}
          </Text>
        )}
        <Text style={[styles.slideSubtitle, { color: isFirst ? "#DCE7FF" : "#6B7280" }]}>
          {slide.subtitle}
        </Text>

        {/* Feature rows only on slide 2 */}
        {isMiddle && (
          <View style={styles.featureList}>
            {FEATURE_ROWS.map((f) => (
              <View key={f.label} style={styles.featureRow}>
                <View style={[styles.featureIcon, { backgroundColor: BRAND_BLUE_LIGHT }]}>
                  <Ionicons name={f.icon} size={18} color={BRAND_BLUE} />
                </View>
                <View style={styles.featureText}>
                  <Text style={styles.featureLabel}>{f.label}</Text>
                  <Text style={styles.featureDesc}>{f.desc}</Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </Reanimated.View>
    </View>
  );
}

export default function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { setHasSeenOnboarding } = useAppContext();
  const flatListRef = useRef<FlatList>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const viewabilityConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current;
  const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    if (viewableItems.length > 0 && viewableItems[0].index != null) {
      setActiveIndex(viewableItems[0].index);
    }
  }).current;

  const handleNext = () => {
    if (activeIndex < SLIDES.length - 1) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const nextIndex = activeIndex + 1;
      // Use offset-based paging for more reliable navigation on web/native.
      flatListRef.current?.scrollToOffset({ offset: nextIndex * SCREEN_WIDTH, animated: true });
      setActiveIndex(nextIndex);
    }
  };

  const handleGetStarted = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await setHasSeenOnboarding(true);
    router.replace("/role-select");
  };

  const handleSkip = async () => {
    await setHasSeenOnboarding(true);
    router.replace("/role-select");
  };

  const isLast = activeIndex === SLIDES.length - 1;
  const accentColor = activeIndex === 0 ? "#FFFFFF" : SLIDES[activeIndex].accent;

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: Platform.OS === "web" ? 40 : insets.top,
          backgroundColor: activeIndex === 0 ? ONBOARDING_HERO_BLUE : "#FFFFFF",
        },
      ]}
    >
      {/* Skip button */}
      {!isLast && (
        <Pressable onPress={handleSkip} style={styles.skipBtn}>
          <Text style={[styles.skipText, { color: activeIndex === 0 ? "#FFFFFF" : "#9CA3AF" }]}>Skip</Text>
        </Pressable>
      )}

      {/* Slides */}
      <FlatList
        ref={flatListRef}
        data={SLIDES}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        renderItem={({ item, index }) => <SlideItem slide={item} index={index} />}
        style={{ flex: 1 }}
      />

      {/* Bottom controls */}
      <View
        style={[
          styles.bottomBar,
          { paddingBottom: insets.bottom + (Platform.OS === "web" ? 20 : 16) },
        ]}
      >
        {/* Dots */}
        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                {
                  backgroundColor: i === activeIndex ? accentColor : activeIndex === 0 ? "#9DB2FF" : "#E5E7EB",
                  width: i === activeIndex ? 24 : 8,
                },
              ]}
            />
          ))}
        </View>

        {/* CTA */}
        {isLast ? (
          <Pressable
            onPress={handleGetStarted}
            style={({ pressed }) => [
              styles.ctaBtn,
              { backgroundColor: BRAND_BLUE, opacity: pressed ? 0.88 : 1 },
            ]}
            testID="onboarding-cta"
          >
            <Ionicons name="storefront-outline" size={20} color="#FFF" />
            <Text style={styles.ctaBtnText}>Let's go</Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={handleNext}
            style={({ pressed }) => [
              styles.nextBtn,
              { backgroundColor: accentColor, opacity: pressed ? 0.88 : 1 },
            ]}
            testID="onboarding-next"
          >
            <Ionicons
              name="arrow-forward"
              size={22}
              color={activeIndex === 0 ? ONBOARDING_HERO_BLUE : "#FFF"}
            />
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFFFF" },
  skipBtn: {
    position: "absolute",
    top: Platform.OS === "web" ? 52 : 60,
    right: 20,
    zIndex: 10,
    padding: 8,
  },
  skipText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  slide: { flex: 1, paddingHorizontal: 28, justifyContent: "center" },
  heroArea: { alignItems: "center", marginBottom: 36 },
  logoContainer: {
    width: 280,
    height: 170,
    borderRadius: 28,
    overflow: "hidden",
  },
  logoImage: { width: "100%", height: "100%" },
  iconOuter: {
    width: 160,
    height: 160,
    borderRadius: 80,
    alignItems: "center",
    justifyContent: "center",
  },
  iconInner: {
    width: 110,
    height: 110,
    borderRadius: 55,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  textArea: { alignItems: "center" },
  taglineRow: { marginBottom: 10 },
  taglinePill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  taglineText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  slideTitle: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    textAlign: "center",
    marginBottom: 14,
    letterSpacing: -0.5,
  },
  slideSubtitle: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 23,
    marginBottom: 24,
  },
  featureList: { width: "100%", gap: 12 },
  featureRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  featureIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  featureText: { flex: 1 },
  featureLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#0D1B3E", marginBottom: 2 },
  featureDesc: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#6B7280" },
  bottomBar: {
    paddingHorizontal: 28,
    paddingTop: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "transparent",
    borderTopWidth: 0,
    borderTopColor: "transparent",
  },
  dots: { flexDirection: "row", gap: 6, alignItems: "center" },
  dot: { height: 8, borderRadius: 4 },
  nextBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 3,
  },
  ctaBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 28,
    paddingVertical: 15,
    borderRadius: 30,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 3,
  },
  ctaBtnText: { fontSize: 16, fontFamily: "Inter_700Bold", color: "#FFF" },
});
