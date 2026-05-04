import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppContext, type MenuItem } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

function MenuItemRow({ item }: { item: MenuItem }) {
  const colors = useColors();
  return (
    <View style={[styles.menuRow, { borderBottomColor: colors.border }]}>
      <View style={styles.menuInfo}>
        <Text style={[styles.menuName, { color: colors.foreground }]}>{item.name}</Text>
        <Text style={[styles.menuDesc, { color: colors.mutedForeground }]} numberOfLines={1}>{item.description}</Text>
      </View>
      <Text style={[styles.menuPrice, { color: colors.primary }]}>${item.price.toFixed(2)}</Text>
    </View>
  );
}

export default function RestaurantMenuScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { restaurants } = useAppContext();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const restaurant = restaurants[4];
  const categories = [...new Set(restaurant.menu.map((i) => i.category))];
  const [activeCategory, setActiveCategory] = useState(categories[0]);
  const filteredMenu = restaurant.menu.filter((i) => i.category === activeCategory);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 16, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Menu</Text>
        <Text style={[styles.headerSubtitle, { color: colors.mutedForeground }]}>
          {restaurant.menu.length} items
        </Text>
      </View>

      <View style={[styles.categoryBar, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <FlatList
          horizontal
          data={categories}
          keyExtractor={(item) => item}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryList}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => setActiveCategory(item)}
              style={[
                styles.categoryChip,
                {
                  backgroundColor: activeCategory === item ? colors.primary : colors.muted,
                  borderRadius: 20,
                },
              ]}
            >
              <Text style={[styles.categoryChipText, { color: activeCategory === item ? colors.primaryForeground : colors.mutedForeground }]}>
                {item}
              </Text>
            </Pressable>
          )}
        />
      </View>

      <FlatList
        data={filteredMenu}
        keyExtractor={(item) => item.id}
        scrollEnabled={!!filteredMenu.length}
        renderItem={({ item }) => <MenuItemRow item={item} />}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + 80 + (Platform.OS === "web" ? 34 : 0) },
        ]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Feather name="list" size={48} color={colors.border} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No items</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 24, fontFamily: "Inter_700Bold" },
  headerSubtitle: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  categoryBar: { borderBottomWidth: 1 },
  categoryList: { paddingHorizontal: 20, paddingVertical: 10, gap: 8, flexDirection: "row" },
  categoryChip: { paddingHorizontal: 14, paddingVertical: 7 },
  categoryChipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  listContent: { paddingHorizontal: 20 },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  menuInfo: { flex: 1 },
  menuName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  menuDesc: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  menuPrice: { fontSize: 16, fontFamily: "Inter_700Bold" },
  emptyState: { alignItems: "center", paddingTop: 80, gap: 8 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
});
