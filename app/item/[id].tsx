import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppContext } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

const RESTAURANT_IMAGES = [
  require("@/assets/images/restaurant1.png"),
  require("@/assets/images/restaurant2.png"),
  require("@/assets/images/restaurant3.png"),
];

const HERO_HEIGHT = 260;
const IMAGE_SIZE = 240;

export default function ItemDetailScreen() {
  const { id, restaurantId } = useLocalSearchParams<{ id: string; restaurantId: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { getRestaurant, cart, addToCart, updateQuantity } = useAppContext();

  const [activeTab, setActiveTab] = useState<"details" | "reviews">("details");
  const [expanded, setExpanded] = useState(false);

  const restaurant = getRestaurant(restaurantId);
  const item = restaurant?.menu.find((m) => m.id === id);

  if (!restaurant || !item) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Text style={[styles.notFound, { color: colors.foreground }]}>Item not found</Text>
      </View>
    );
  }

  const cartItem = cart.find((c) => c.menuItemId === item.id);
  const qty = cartItem?.quantity ?? 0;
  const displayQty = qty > 0 ? qty : 1;

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const imageSource = RESTAURANT_IMAGES[restaurant.imageIndex % 3];

  const handleAdd = () => {
    if (qty === 0) {
      addToCart(item, restaurant);
    } else {
      updateQuantity(item.id, qty + 1);
    }
  };

  const handleDecrease = () => {
    if (qty > 0) updateQuantity(item.id, qty - 1);
  };

  const descriptionLong = item.description.length > 120;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Red hero background */}
      <View style={[styles.heroBg, { height: HERO_HEIGHT, backgroundColor: colors.primary }]} />

      {/* Back button */}
      <Pressable
        onPress={() => router.back()}
        style={[styles.backBtn, { top: topPad + 12 }]}
        testID="back-btn"
      >
        <Feather name="arrow-left" size={20} color="#FFF" />
      </Pressable>

      {/* Food image — floats straddling the hero/content boundary */}
      <View style={[styles.imageWrapper, { top: HERO_HEIGHT - IMAGE_SIZE * 0.65 }]}>
        <Image
          source={imageSource}
          style={styles.foodImage}
          contentFit="contain"
        />
      </View>

      {/* Scrollable content — top padding accounts for image overflow */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 110 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Spacer for hero + image overflow */}
        <View style={{ height: HERO_HEIGHT + IMAGE_SIZE * 0.35 + 8 }} />

        <View style={styles.body}>
          {/* Name + price */}
          <View style={styles.nameRow}>
            <Text style={[styles.itemName, { color: colors.foreground }]} numberOfLines={2}>
              {item.name}
            </Text>
            <Text style={[styles.itemPrice, { color: colors.primary }]}>
              ${item.price.toFixed(2)}
            </Text>
          </View>

          {/* Category */}
          <Text style={[styles.category, { color: colors.mutedForeground }]}>
            {item.category}
          </Text>

          {/* Tabs */}
          <View style={styles.tabRow}>
            {(["Details", "Reviews"] as const).map((tab) => {
              const key = tab.toLowerCase() as "details" | "reviews";
              const isActive = activeTab === key;
              return (
                <Pressable
                  key={tab}
                  onPress={() => setActiveTab(key)}
                  style={[
                    styles.tabPill,
                    {
                      backgroundColor: isActive ? colors.primary : "transparent",
                      borderColor: isActive ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.tabPillText,
                      { color: isActive ? "#FFF" : colors.mutedForeground },
                    ]}
                  >
                    {tab}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Tab content */}
          {activeTab === "details" ? (
            <View>
              <Text
                style={[styles.description, { color: colors.foreground }]}
                numberOfLines={expanded ? undefined : 4}
              >
                {item.description}
              </Text>
              {descriptionLong && (
                <Pressable onPress={() => setExpanded(!expanded)}>
                  <Text style={[styles.seeMore, { color: colors.primary }]}>
                    {expanded ? " See less." : " See more."}
                  </Text>
                </Pressable>
              )}
            </View>
          ) : (
            <Text style={[styles.description, { color: colors.mutedForeground }]}>
              No reviews yet. Be the first to review {item.name}!
            </Text>
          )}
        </View>
      </ScrollView>

      {/* Fixed bottom action bar */}
      <View
        style={[
          styles.bottomBar,
          {
            backgroundColor: colors.card,
            borderTopColor: colors.border,
            paddingBottom: insets.bottom + (Platform.OS === "web" ? 16 : 10),
          },
        ]}
      >
        {/* Quantity control */}
        <View style={[styles.qtyControl, { backgroundColor: "#F2F2F2" }]}>
          <Pressable
            onPress={handleDecrease}
            style={[styles.qtyBtn, { backgroundColor: colors.primary }]}
          >
            <Feather
              name={qty <= 1 ? "trash-2" : "minus"}
              size={15}
              color="#FFF"
            />
          </Pressable>
          <Text style={[styles.qtyText, { color: colors.foreground }]}>
            {displayQty}
          </Text>
          <Pressable
            onPress={handleAdd}
            style={[styles.qtyBtn, { backgroundColor: colors.primary }]}
          >
            <Feather name="plus" size={15} color="#FFF" />
          </Pressable>
        </View>

        {/* Add to cart */}
        <Pressable
          onPress={handleAdd}
          style={[styles.addCartBtn, { backgroundColor: colors.primary }]}
        >
          <Text style={styles.addCartText}>Add to Cart</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  notFound: { fontSize: 18, fontFamily: "Inter_500Medium" },
  heroBg: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
  backBtn: {
    position: "absolute",
    left: 16,
    zIndex: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.25)",
    alignItems: "center",
    justifyContent: "center",
  },
  imageWrapper: {
    position: "absolute",
    alignSelf: "center",
    width: IMAGE_SIZE,
    height: IMAGE_SIZE,
    zIndex: 10,
  },
  foodImage: {
    width: "100%",
    height: "100%",
  },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  body: {
    paddingHorizontal: 22,
    paddingTop: 4,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 6,
    gap: 12,
  },
  itemName: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    flex: 1,
    lineHeight: 32,
  },
  itemPrice: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    marginTop: 3,
  },
  category: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    marginBottom: 22,
  },
  tabRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 20,
  },
  tabPill: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 24,
    borderWidth: 1.5,
  },
  tabPillText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  description: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    lineHeight: 22,
  },
  seeMore: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    marginTop: 4,
  },
  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 20,
    paddingTop: 14,
    borderTopWidth: 1,
  },
  qtyControl: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 40,
    paddingHorizontal: 8,
    paddingVertical: 8,
    gap: 12,
  },
  qtyBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
  qtyText: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    minWidth: 24,
    textAlign: "center",
  },
  addCartBtn: {
    flex: 1,
    borderRadius: 32,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  addCartText: {
    color: "#FFF",
    fontSize: 16,
    fontFamily: "Inter_700Bold",
  },
});
