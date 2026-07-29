import { Feather, Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import {
  Animated,
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Reanimated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppContext, type MenuItem, type Restaurant } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

const RESTAURANT_IMAGES = [
  require("@/assets/images/restaurant1.png"),
  require("@/assets/images/restaurant2.png"),
  require("@/assets/images/restaurant3.png"),
];

const HERO_HEIGHT = 300;

function MenuItemCard({ item, restaurant, cartQty }: { item: MenuItem; restaurant: Restaurant; cartQty: number }) {
  const colors = useColors();
  const router = useRouter();
  const { addToCart, updateQuantity } = useAppContext();
  const scale = useRef(new Animated.Value(1)).current;

  const handleAdd = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    addToCart(item, restaurant);
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.9, duration: 70, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, useNativeDriver: true }),
    ]).start();
  };

  const handleDecrease = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    updateQuantity(item.id, cartQty - 1);
  };

  const handleCardPress = () => {
    router.push(`/item/${item.id}?restaurantId=${restaurant.id}`);
  };

  return (
    <Pressable
      onPress={handleCardPress}
      style={({ pressed }) => [styles.menuItemCard, { backgroundColor: colors.card, borderRadius: colors.radius, opacity: pressed ? 0.92 : 1 }]}
    >
      <View style={styles.menuItemLeft}>
        <Text style={[styles.menuItemName, { color: colors.foreground }]}>{item.name}</Text>
        <Text style={[styles.menuItemDesc, { color: colors.mutedForeground }]} numberOfLines={2}>
          {item.description}
        </Text>
        <Text style={[styles.menuItemPrice, { color: colors.primary }]}>${item.price.toFixed(2)}</Text>
      </View>
      <View style={styles.menuItemRight}>
        <View style={[styles.menuItemImageBox, { backgroundColor: colors.muted, borderRadius: 12 }]}>
          <Image
            source={RESTAURANT_IMAGES[restaurant.imageIndex % 3]}
            style={styles.menuItemImage}
            contentFit="cover"
          />
        </View>
        {cartQty > 0 ? (
          <View style={styles.qtyRowOverlay}>
            <Pressable
              onPress={handleDecrease}
              style={[styles.qtySmallBtn, { backgroundColor: colors.secondary }]}
              testID={`decrease-${item.id}`}
            >
              <Feather name={cartQty === 1 ? "trash-2" : "minus"} size={12} color={cartQty === 1 ? colors.destructive : colors.primary} />
            </Pressable>
            <Text style={[styles.qtyValue, { color: colors.foreground }]}>{cartQty}</Text>
            <Animated.View style={{ transform: [{ scale }] }}>
              <Pressable
                onPress={handleAdd}
                style={[styles.qtySmallBtn, { backgroundColor: colors.primary }]}
                testID={`add-${item.id}`}
              >
                <Feather name="plus" size={12} color="#FFF" />
              </Pressable>
            </Animated.View>
          </View>
        ) : (
          <Animated.View style={[styles.addBtnOverlay, { transform: [{ scale }] }]}>
            <Pressable
              onPress={handleAdd}
              style={[styles.addCircleBtn, { backgroundColor: colors.primary }]}
              testID={`add-${item.id}`}
            >
              <Feather name="plus" size={16} color="#FFF" />
            </Pressable>
          </Animated.View>
        )}
      </View>
    </Pressable>
  );
}

export default function RestaurantDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { getRestaurant, cart, cartCount, cartTotal, cartRestaurantId } = useAppContext();

  const restaurant = getRestaurant(id);
  const [activeTab, setActiveTab] = useState<"details" | "menu">("menu");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  if (!restaurant) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Text style={[styles.notFoundText, { color: colors.foreground }]}>Restaurant not found</Text>
      </View>
    );
  }

  const categories = [...new Set(restaurant.menu.map((i) => i.category))];
  const selectedCategory = activeCategory ?? categories[0];
  const filteredMenu = restaurant.menu.filter((i) => i.category === selectedCategory);

  const cartItemQty = (itemId: string) => {
    const found = cart.find((c) => c.menuItemId === itemId);
    return found?.quantity ?? 0;
  };

  const hasDifferentRestaurantInCart = cartRestaurantId && cartRestaurantId !== restaurant.id && cartCount > 0;
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  // Pull the hero up behind the status bar / web header on both platforms
  const heroMarginTop = -topPad;
  const heroHeight = HERO_HEIGHT + topPad;
  const bottomPad = insets.bottom + (cartCount > 0 ? 110 : 30) + (Platform.OS === "web" ? 34 : 0);

  // Shared header rendered above both tabs
  const ListHeader = (
    <>
      {/* Hero — full-bleed, no side padding, extends behind status bar on native */}
      <View style={[styles.hero, { height: heroHeight, marginTop: heroMarginTop }]}>
        <Reanimated.View
          sharedTransitionTag={`restaurant-hero-${restaurant.id}`}
          style={StyleSheet.absoluteFill}
        >
          <Image
            source={RESTAURANT_IMAGES[restaurant.imageIndex % 3]}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
          />
        </Reanimated.View>
        <View style={[styles.heroScrim, StyleSheet.absoluteFill]} />
        {!restaurant.isOpen && (
          <View style={styles.closedBanner}>
            <Text style={styles.closedBannerText}>Currently closed</Text>
          </View>
        )}
      </View>

      {/* Info card */}
      <Reanimated.View
        entering={FadeInDown.duration(380).springify().damping(18).stiffness(120)}
        style={[styles.infoCard, { backgroundColor: colors.card }]}
      >
        <View style={styles.infoRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.restaurantName, { color: colors.foreground }]}>{restaurant.name}</Text>
            <Text style={[styles.restaurantAddress, { color: colors.mutedForeground }]} numberOfLines={1}>
              {restaurant.address}
            </Text>
          </View>
          <View style={[styles.ratingPill, { backgroundColor: colors.secondary }]}>
            <Ionicons name="star" size={13} color={colors.accent} />
            <Text style={[styles.ratingPillText, { color: colors.foreground }]}>{restaurant.rating}</Text>
          </View>
        </View>
        <View style={styles.metaRow}>
          <View style={[styles.metaChip, { backgroundColor: colors.muted }]}>
            <Feather name="clock" size={12} color={colors.primary} />
            <Text style={[styles.metaChipText, { color: colors.mutedForeground }]}>{restaurant.deliveryTime}</Text>
          </View>
          <View style={[styles.metaChip, { backgroundColor: colors.muted }]}>
            <Feather name="map-pin" size={12} color={colors.primary} />
            <Text style={[styles.metaChipText, { color: colors.mutedForeground }]}>{restaurant.distance}</Text>
          </View>
          <View style={[styles.metaChip, { backgroundColor: colors.muted }]}>
            <Feather name="truck" size={12} color={colors.primary} />
            <Text style={[styles.metaChipText, { color: colors.mutedForeground }]}>${restaurant.deliveryFee.toFixed(2)} delivery</Text>
          </View>
        </View>

        {/* Compliance badges */}
        {(restaurant.healthCertNumber || (restaurant.foodSafetyCert && restaurant.foodSafetyCert !== "none") || restaurant.cleanlinessScore) && (
          <View style={styles.complianceRow}>
            {restaurant.healthCertNumber ? (
              <View style={[styles.complianceBadge, { backgroundColor: "#EAFAF1", borderColor: "#27AE60" }]}>
                <Ionicons name="shield-checkmark-outline" size={11} color="#27AE60" />
                <Text style={[styles.complianceBadgeText, { color: "#27AE60" }]}>Health Cert</Text>
              </View>
            ) : null}
            {restaurant.foodSafetyCert === "haccp" ? (
              <View style={[styles.complianceBadge, { backgroundColor: "#EFF6FF", borderColor: "#2563EB" }]}>
                <Ionicons name="ribbon-outline" size={11} color="#2563EB" />
                <Text style={[styles.complianceBadgeText, { color: "#2563EB" }]}>HACCP ZWS 749</Text>
              </View>
            ) : restaurant.foodSafetyCert === "fssc22000" ? (
              <View style={[styles.complianceBadge, { backgroundColor: "#EFF6FF", borderColor: "#2563EB" }]}>
                <Ionicons name="ribbon-outline" size={11} color="#2563EB" />
                <Text style={[styles.complianceBadgeText, { color: "#2563EB" }]}>FSSC 22000</Text>
              </View>
            ) : null}
            {restaurant.cleanlinessScore ? (
              <View style={[styles.complianceBadge, { backgroundColor: "#FFFBEB", borderColor: "#F5A623" }]}>
                <Ionicons name="star" size={11} color="#F5A623" />
                <Text style={[styles.complianceBadgeText, { color: "#B45309" }]}>{restaurant.cleanlinessScore}/5 EHO</Text>
              </View>
            ) : null}
          </View>
        )}
      </Reanimated.View>

      {/* Tab row */}
      <Reanimated.View
        entering={FadeInDown.delay(120).duration(340).springify().damping(18).stiffness(120)}
        style={[styles.tabRow, { backgroundColor: colors.card, borderBottomColor: colors.border }]}
      >
        {(["Details", "Menu"] as const).map((tab) => {
          const tabKey = tab.toLowerCase() as "details" | "menu";
          const isActive = activeTab === tabKey;
          return (
            <Pressable
              key={tab}
              onPress={() => setActiveTab(tabKey)}
              style={[
                styles.tabPill,
                {
                  backgroundColor: isActive ? colors.primary : "transparent",
                  borderColor: isActive ? colors.primary : colors.border,
                  borderRadius: 20,
                },
              ]}
            >
              <Text style={[styles.tabPillText, { color: isActive ? "#FFF" : colors.mutedForeground }]}>
                {tab}
              </Text>
            </Pressable>
          );
        })}
      </Reanimated.View>
    </>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Floating back button — always visible over the hero */}
      <Pressable
        onPress={() => router.back()}
        style={[styles.backBtn, { top: topPad + 12 }]}
        testID="back-btn"
      >
        <Feather name="arrow-left" size={20} color="#1B3CC0" />
      </Pressable>

      {activeTab === "details" ? (
        <ScrollView
          key="details"
          contentContainerStyle={{ paddingBottom: bottomPad }}
          showsVerticalScrollIndicator={false}
        >
          {ListHeader}
          <Reanimated.View
            entering={FadeInDown.delay(200).duration(300).springify().damping(20).stiffness(130)}
            style={styles.detailsContent}
          >
            <View style={[styles.detailCard, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
              <View style={styles.detailRow}>
                <View style={[styles.detailIcon, { backgroundColor: colors.secondary, borderRadius: 10 }]}>
                  <Feather name="map-pin" size={16} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.detailLabel, { color: colors.mutedForeground }]}>Address</Text>
                  <Text style={[styles.detailValue, { color: colors.foreground }]}>{restaurant.address}</Text>
                </View>
              </View>
              <View style={[styles.detailDivider, { backgroundColor: colors.border }]} />
              <View style={styles.detailRow}>
                <View style={[styles.detailIcon, { backgroundColor: colors.secondary, borderRadius: 10 }]}>
                  <Feather name="tag" size={16} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.detailLabel, { color: colors.mutedForeground }]}>Cuisine</Text>
                  <Text style={[styles.detailValue, { color: colors.foreground }]}>{restaurant.category}</Text>
                </View>
              </View>
              <View style={[styles.detailDivider, { backgroundColor: colors.border }]} />
              <View style={styles.detailRow}>
                <View style={[styles.detailIcon, { backgroundColor: colors.secondary, borderRadius: 10 }]}>
                  <Feather name="clock" size={16} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.detailLabel, { color: colors.mutedForeground }]}>Delivery time</Text>
                  <Text style={[styles.detailValue, { color: colors.foreground }]}>{restaurant.deliveryTime}</Text>
                </View>
              </View>
              <View style={[styles.detailDivider, { backgroundColor: colors.border }]} />
              <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
                <View style={[styles.detailIcon, { backgroundColor: colors.secondary, borderRadius: 10 }]}>
                  <Feather name="truck" size={16} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.detailLabel, { color: colors.mutedForeground }]}>Delivery fee</Text>
                  <Text style={[styles.detailValue, { color: colors.foreground }]}>${restaurant.deliveryFee.toFixed(2)}</Text>
                </View>
              </View>
            </View>
            <View style={[styles.detailCard, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
              <View style={styles.detailRow}>
                <View style={[styles.detailIcon, { backgroundColor: colors.secondary, borderRadius: 10 }]}>
                  <Feather name="star" size={16} color={colors.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.detailLabel, { color: colors.mutedForeground }]}>Rating</Text>
                  <Text style={[styles.detailValue, { color: colors.foreground }]}>{restaurant.rating} / 5.0</Text>
                </View>
              </View>
              <View style={[styles.detailDivider, { backgroundColor: colors.border }]} />
              <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
                <View style={[styles.detailIcon, { backgroundColor: restaurant.isOpen ? colors.success + "20" : colors.destructive + "15", borderRadius: 10 }]}>
                  <Feather name="power" size={16} color={restaurant.isOpen ? colors.success : colors.destructive} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.detailLabel, { color: colors.mutedForeground }]}>Status</Text>
                  <Text style={[styles.detailValue, { color: restaurant.isOpen ? colors.success : colors.destructive }]}>
                    {restaurant.isOpen ? "Open now" : "Currently closed"}
                  </Text>
                </View>
              </View>
            </View>
          </Reanimated.View>
        </ScrollView>
      ) : (
        <FlatList
          key="menu"
          data={filteredMenu}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <>
              {ListHeader}
              {/* Category filter */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={[styles.categoryRow, { backgroundColor: colors.card }]}
              >
                {categories.map((cat) => (
                  <Pressable
                    key={cat}
                    onPress={() => setActiveCategory(cat)}
                    style={[
                      styles.catChip,
                      {
                        backgroundColor: selectedCategory === cat ? colors.primary : "transparent",
                        borderColor: selectedCategory === cat ? colors.primary : colors.border,
                        borderRadius: 20,
                      },
                    ]}
                  >
                    <Text style={[styles.catChipText, { color: selectedCategory === cat ? "#FFF" : colors.mutedForeground }]}>
                      {cat}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </>
          }
          renderItem={({ item }) => (
            <MenuItemCard
              item={item}
              restaurant={restaurant}
              cartQty={cartItemQty(item.id)}
            />
          )}
          // No horizontal padding here — padding is on individual cards so the hero stays full-width
          contentContainerStyle={{ paddingBottom: bottomPad, paddingTop: 8 }}
        />
      )}

      {/* Fixed cart bar */}
      {cartCount > 0 && (
        <View style={[styles.cartBar, { backgroundColor: colors.card, borderTopColor: colors.border, paddingBottom: insets.bottom + (Platform.OS === "web" ? 24 : 10) }]}>
          {hasDifferentRestaurantInCart && (
            <Text style={[styles.clearWarning, { color: colors.accent }]}>
              Adding will clear your current cart from {cart[0]?.restaurantName}
            </Text>
          )}
          <Pressable
            onPress={() => router.push("/(tabs)/cart")}
            style={[styles.cartBtn, { backgroundColor: colors.primary, borderRadius: colors.radius }]}
            testID="view-cart-btn"
          >
            <View style={[styles.cartBtnCount, { backgroundColor: "rgba(255,255,255,0.22)", borderRadius: 8 }]}>
              <Text style={styles.cartBtnCountText}>{cartCount}</Text>
            </View>
            <Text style={[styles.cartBtnText, { color: "#FFF" }]}>View Cart</Text>
            <Text style={[styles.cartBtnTotal, { color: "rgba(255,255,255,0.8)" }]}>${cartTotal.toFixed(2)}</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  notFoundText: { fontSize: 18, fontFamily: "Inter_500Medium" },
  hero: {
    // height and marginTop set inline so they can use insets
    position: "relative",
    overflow: "hidden",
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  heroScrim: {
    backgroundColor: "rgba(0,0,0,0.15)",
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  backBtn: {
    position: "absolute",
    left: 16,
    zIndex: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  closedBanner: {
    position: "absolute",
    bottom: 20,
    alignSelf: "center",
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: "rgba(0,0,0,0.6)",
  },
  closedBannerText: { color: "#FFF", fontFamily: "Inter_600SemiBold", fontSize: 13 },
  infoCard: {
    marginHorizontal: 16,
    marginTop: -24,
    borderRadius: 20,
    padding: 16,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
    zIndex: 10,
  },
  infoRow: { flexDirection: "row", alignItems: "flex-start", marginBottom: 12 },
  restaurantName: { fontSize: 20, fontFamily: "Inter_700Bold", marginBottom: 3 },
  restaurantAddress: { fontSize: 12, fontFamily: "Inter_400Regular" },
  ratingPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    marginLeft: 10,
  },
  ratingPillText: { fontSize: 14, fontFamily: "Inter_700Bold" },
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  metaChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  metaChipText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  complianceRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 },
  complianceBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
  },
  complianceBadgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  tabRow: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
    borderBottomWidth: 1,
    marginTop: 8,
  },
  tabPill: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderWidth: 1.5,
  },
  tabPillText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  categoryRow: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
    flexDirection: "row",
    marginTop: 8,
  },
  catChip: { paddingHorizontal: 14, paddingVertical: 7, borderWidth: 1.5 },
  catChipText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  // Horizontal padding lives on the card, NOT on the FlatList contentContainerStyle
  menuItemCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    marginHorizontal: 16,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
    gap: 12,
  },
  menuItemLeft: { flex: 1 },
  menuItemName: { fontSize: 15, fontFamily: "Inter_600SemiBold", marginBottom: 4 },
  menuItemDesc: { fontSize: 12, fontFamily: "Inter_400Regular", marginBottom: 8, lineHeight: 18 },
  menuItemPrice: { fontSize: 16, fontFamily: "Inter_700Bold" },
  menuItemRight: { alignItems: "center", gap: 6 },
  menuItemImageBox: { width: 100, height: 100, overflow: "hidden" },
  menuItemImage: { width: "100%", height: "100%" },
  addBtnOverlay: { alignSelf: "flex-end" },
  addCircleBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  qtyRowOverlay: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-end" },
  qtySmallBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  qtyValue: { fontSize: 14, fontFamily: "Inter_600SemiBold", minWidth: 16, textAlign: "center" },
  cartBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  clearWarning: { fontSize: 12, fontFamily: "Inter_400Regular", marginBottom: 8, textAlign: "center" },
  cartBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 15,
    gap: 8,
  },
  cartBtnCount: { paddingHorizontal: 8, paddingVertical: 3 },
  cartBtnCountText: { color: "#FFF", fontSize: 12, fontFamily: "Inter_700Bold" },
  cartBtnText: { flex: 1, fontSize: 16, fontFamily: "Inter_700Bold" },
  cartBtnTotal: { fontSize: 14, fontFamily: "Inter_500Medium" },
  detailsContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 12,
  },
  detailCard: {
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
    overflow: "hidden",
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 12,
  },
  detailDivider: { height: 1, marginHorizontal: 14 },
  detailIcon: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  detailLabel: { fontSize: 11, fontFamily: "Inter_500Medium", marginBottom: 3 },
  detailValue: { fontSize: 14, fontFamily: "Inter_500Medium" },
});
