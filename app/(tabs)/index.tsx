import { Ionicons, Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useRouter, Redirect } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import Reanimated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppContext, type Restaurant } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

const RESTAURANT_IMAGES = [
  require("@/assets/images/restaurant1.png"),
  require("@/assets/images/restaurant2.png"),
  require("@/assets/images/restaurant3.png"),
];

const CATEGORIES = ["All", "Fast Food", "Seafood", "Peri Peri", "Pizza", "African Cuisine", "Burgers"];

function RestaurantGridCard({ restaurant, onPress, cardWidth }: { restaurant: Restaurant; onPress: () => void; cardWidth: number }) {
  const colors = useColors();

  return (
    <Pressable
      onPress={onPress}
      testID={`restaurant-${restaurant.id}`}
      style={({ pressed }) => [
        styles.gridCard,
        { backgroundColor: colors.card, borderRadius: colors.radius, width: cardWidth, opacity: pressed ? 0.93 : 1 },
      ]}
    >
      <View style={[styles.gridImageContainer, { borderTopLeftRadius: colors.radius, borderTopRightRadius: colors.radius }]}>
        <Reanimated.View
          sharedTransitionTag={`restaurant-hero-${restaurant.id}`}
          style={StyleSheet.absoluteFill}
        >
          <Image
            source={RESTAURANT_IMAGES[restaurant.imageIndex % 3]}
            style={styles.gridImage}
            contentFit="cover"
          />
        </Reanimated.View>
        {!restaurant.isOpen && (
          <View style={styles.closedOverlay}>
            <Text style={styles.closedText}>Closed</Text>
          </View>
        )}
        <Pressable style={styles.heartBtn} hitSlop={8}>
          <Ionicons name="heart-outline" size={16} color="#FFF" />
        </Pressable>
        <View style={[styles.ratingBubble, { backgroundColor: "rgba(0,0,0,0.55)" }]}>
          <Ionicons name="star" size={10} color={colors.accent} />
          <Text style={styles.ratingBubbleText}>{restaurant.rating}</Text>
        </View>
      </View>
      <View style={styles.gridCardBody}>
        <Text style={[styles.gridCardName, { color: colors.foreground }]} numberOfLines={1}>
          {restaurant.name}
        </Text>
        <Text style={[styles.gridCardCategory, { color: colors.mutedForeground }]} numberOfLines={1}>
          {restaurant.category}
        </Text>
        <View style={styles.gridCardFooter}>
          <View style={styles.gridCardMeta}>
            <Feather name="truck" size={11} color={colors.primary} />
            <Text style={[styles.gridCardMetaText, { color: colors.primary, fontFamily: "Inter_600SemiBold" }]}>
              ${restaurant.deliveryFee.toFixed(2)}
            </Text>
          </View>
          <View style={[styles.addCircle, { backgroundColor: colors.primary }]}>
            <Feather name="plus" size={14} color="#FFF" />
          </View>
        </View>
      </View>
    </Pressable>
  );
}

function RestaurantListCard({ restaurant, onPress }: { restaurant: Restaurant; onPress: () => void }) {
  const colors = useColors();

  return (
    <Pressable
      onPress={onPress}
      testID={`restaurant-${restaurant.id}`}
      style={({ pressed }) => [
        styles.listCard,
        { backgroundColor: colors.card, borderRadius: colors.radius, opacity: pressed ? 0.93 : 1 },
      ]}
    >
      <View style={[styles.listImageContainer, { borderRadius: 12 }]}>
        <Reanimated.View
          sharedTransitionTag={`restaurant-hero-${restaurant.id}`}
          style={StyleSheet.absoluteFill}
        >
          <Image
            source={RESTAURANT_IMAGES[restaurant.imageIndex % 3]}
            style={styles.listImage}
            contentFit="cover"
          />
        </Reanimated.View>
        {!restaurant.isOpen && (
          <View style={styles.closedOverlaySmall}>
            <Text style={styles.closedTextSmall}>Closed</Text>
          </View>
        )}
      </View>
      <View style={styles.listCardInfo}>
        <View style={styles.listCardTop}>
          <Text style={[styles.listCardName, { color: colors.foreground }]} numberOfLines={1}>
            {restaurant.name}
          </Text>
          <View style={styles.ratingRowSmall}>
            <Ionicons name="star" size={11} color={colors.accent} />
            <Text style={[styles.ratingSmallText, { color: colors.foreground }]}>{restaurant.rating}</Text>
          </View>
        </View>
        <Text style={[styles.listCardCategory, { color: colors.mutedForeground }]}>{restaurant.category}</Text>
        <View style={styles.listCardMeta}>
          <Feather name="clock" size={11} color={colors.mutedForeground} />
          <Text style={[styles.listCardMetaText, { color: colors.mutedForeground }]}>{restaurant.deliveryTime}</Text>
          <View style={[styles.metaDot, { backgroundColor: colors.border }]} />
          <Feather name="map-pin" size={11} color={colors.mutedForeground} />
          <Text style={[styles.listCardMetaText, { color: colors.mutedForeground }]}>{restaurant.distance}</Text>
        </View>
      </View>
      <View style={[styles.deliveryFeeBadge, { backgroundColor: colors.secondary, borderRadius: 8 }]}>
        <Text style={[styles.deliveryFeeText, { color: colors.primary }]}>${restaurant.deliveryFee.toFixed(2)}</Text>
      </View>
    </Pressable>
  );
}

export default function BrowseScreen() {
  const { role, isLoading, restaurants } = useAppContext();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width: windowWidth } = useWindowDimensions();
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  if (isLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (!role) return <Redirect href="/role-select" />;
  if (role === "rider") return <Redirect href="/rider" />;
  if (role === "restaurant") return <Redirect href="/restaurant-portal" />;

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const isSearching = search.trim().length > 0;

  const filtered = restaurants.filter((r) => {
    const matchesSearch =
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.category.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = activeCategory === "All" || r.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  const GRID_PADDING = 16;
  const GRID_GAP = 12;
  const cardWidth = (windowWidth - GRID_PADDING * 2 - GRID_GAP) / 2;

  const popularRestaurants = filtered.filter((r) => r.isOpen).slice(0, 4);
  const nearestRestaurants = filtered.filter((r) => r.isOpen && !popularRestaurants.includes(r))
    .concat(filtered.filter((r) => !r.isOpen));

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 100 + (Platform.OS === "web" ? 24 : 0) }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.header, { paddingTop: topPad + 12, backgroundColor: colors.card }]}>
          <View style={styles.headerTopRow}>
            <Pressable
              onPress={() => router.push("/(tabs)/profile")}
              style={[styles.avatarCircle, { backgroundColor: colors.secondary }]}
              hitSlop={8}
            >
              <Feather name="user" size={18} color={colors.primary} />
            </Pressable>
            <Pressable
              onPress={() => Alert.alert("Location", "Location switching will be available soon.")}
              style={styles.locationPill}
              hitSlop={8}
            >
              <Ionicons name="location" size={13} color={colors.primary} />
              <Text style={[styles.locationText, { color: colors.foreground }]}>Bulawayo CBD</Text>
              <Feather name="chevron-down" size={13} color={colors.mutedForeground} />
            </Pressable>
            <Pressable
              onPress={() => router.push("/settings")}
              style={[styles.bellBtn, { backgroundColor: colors.secondary }]}
              hitSlop={8}
            >
              <Feather name="bell" size={18} color={colors.primary} />
            </Pressable>
          </View>

          <Text style={[styles.headline, { color: colors.foreground }]}>
            {"Choose Your\nFavorite "}
            <Text style={{ color: colors.primary }}>Food</Text>
          </Text>

          <View style={styles.searchRow}>
            <View style={[styles.searchPill, { backgroundColor: colors.muted, borderRadius: 28 }]}>
              <Feather name="search" size={16} color={colors.mutedForeground} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search restaurants or cuisines..."
                placeholderTextColor={colors.mutedForeground}
                style={[styles.searchInput, { color: colors.foreground }]}
              />
              {search.length > 0 && (
                <Pressable onPress={() => setSearch("")} hitSlop={8}>
                  <Feather name="x" size={15} color={colors.mutedForeground} />
                </Pressable>
              )}
            </View>
            <Pressable style={[styles.filterBtn, { backgroundColor: colors.primary, borderRadius: 14 }]}>
              <Feather name="sliders" size={18} color="#FFF" />
            </Pressable>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryScroll}
          >
            {CATEGORIES.map((cat) => (
              <Pressable
                key={cat}
                onPress={() => setActiveCategory(cat)}
                style={[
                  styles.categoryChip,
                  {
                    backgroundColor: activeCategory === cat ? colors.primary : colors.card,
                    borderColor: activeCategory === cat ? colors.primary : colors.border,
                    borderRadius: 20,
                  },
                ]}
              >
                <Text style={[styles.categoryChipText, { color: activeCategory === cat ? "#FFF" : colors.mutedForeground }]}>
                  {cat}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {isSearching ? (
          <View style={{ paddingHorizontal: GRID_PADDING, paddingTop: 16 }}>
            {filtered.length === 0 ? (
              <View style={styles.emptyState}>
                <Feather name="search" size={44} color={colors.border} />
                <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No results found</Text>
                <Text style={[styles.emptySubtext, { color: colors.mutedForeground }]}>
                  Try a different search or category
                </Text>
              </View>
            ) : (
              filtered.map((r) => (
                <RestaurantListCard
                  key={r.id}
                  restaurant={r}
                  onPress={() => router.push(`/restaurant/${r.id}`)}
                />
              ))
            )}
          </View>
        ) : (
          <View style={{ paddingHorizontal: GRID_PADDING, paddingTop: 20 }}>
            {popularRestaurants.length > 0 && (
              <>
                <View style={styles.sectionHeader}>
                  <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Popular Food</Text>
                  <Pressable>
                    <Text style={[styles.seeAll, { color: colors.primary }]}>See All</Text>
                  </Pressable>
                </View>
                <View style={styles.grid}>
                  {popularRestaurants.map((r) => (
                    <RestaurantGridCard
                      key={r.id}
                      restaurant={r}
                      cardWidth={cardWidth}
                      onPress={() => router.push(`/restaurant/${r.id}`)}
                    />
                  ))}
                </View>
              </>
            )}

            {nearestRestaurants.length > 0 && (
              <>
                <View style={[styles.sectionHeader, { marginTop: 24 }]}>
                  <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Nearest</Text>
                  <Pressable>
                    <Text style={[styles.seeAll, { color: colors.primary }]}>See All</Text>
                  </Pressable>
                </View>
                <View style={styles.grid}>
                  {nearestRestaurants.map((r) => (
                    <RestaurantGridCard
                      key={r.id}
                      restaurant={r}
                      cardWidth={cardWidth}
                      onPress={() => router.push(`/restaurant/${r.id}`)}
                    />
                  ))}
                </View>
              </>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 0,
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  avatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  locationPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  locationText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  bellBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  headline: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    lineHeight: 36,
    marginBottom: 16,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 14,
  },
  searchPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 11,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    padding: 0,
  },
  filterBtn: {
    width: 46,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
  },
  categoryScroll: {
    paddingBottom: 14,
    gap: 8,
    flexDirection: "row",
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderWidth: 1.5,
  },
  categoryChipText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  sectionTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  seeAll: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 4,
  },
  gridCard: {
    shadowColor: "#000",
    shadowOpacity: 0.07,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
    overflow: "hidden",
  },
  gridImageContainer: {
    height: 140,
    overflow: "hidden",
    position: "relative",
  },
  gridImage: { width: "100%", height: "100%" },
  closedOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  closedText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 16 },
  heartBtn: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(0,0,0,0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  ratingBubble: {
    position: "absolute",
    bottom: 8,
    left: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
  },
  ratingBubbleText: { color: "#FFF", fontSize: 11, fontFamily: "Inter_600SemiBold" },
  gridCardBody: { padding: 10 },
  gridCardName: { fontSize: 14, fontFamily: "Inter_600SemiBold", marginBottom: 2 },
  gridCardCategory: { fontSize: 12, fontFamily: "Inter_400Regular", marginBottom: 8 },
  gridCardFooter: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  gridCardMeta: { flexDirection: "row", alignItems: "center", gap: 3 },
  gridCardMetaText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  addCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  listCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    marginBottom: 10,
    gap: 12,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  listImageContainer: {
    width: 80,
    height: 80,
    overflow: "hidden",
  },
  listImage: { width: "100%", height: "100%" },
  closedOverlaySmall: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  closedTextSmall: { color: "#fff", fontFamily: "Inter_600SemiBold", fontSize: 12 },
  listCardInfo: { flex: 1 },
  listCardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 2 },
  listCardName: { fontSize: 15, fontFamily: "Inter_600SemiBold", flex: 1, marginRight: 8 },
  ratingRowSmall: { flexDirection: "row", alignItems: "center", gap: 3 },
  ratingSmallText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  listCardCategory: { fontSize: 12, fontFamily: "Inter_400Regular", marginBottom: 6 },
  listCardMeta: { flexDirection: "row", alignItems: "center", gap: 4 },
  listCardMetaText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  metaDot: { width: 3, height: 3, borderRadius: 2 },
  deliveryFeeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    alignItems: "center",
  },
  deliveryFeeText: { fontSize: 12, fontFamily: "Inter_700Bold" },
  emptyState: { alignItems: "center", paddingTop: 60, gap: 10 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  emptySubtext: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
});
