import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppContext, type MenuItem } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

const CATEGORIES = ["Chicken", "Burgers", "Pizza", "Sides", "Drinks", "Desserts", "Seafood", "Wraps", "Breakfast", "Other"];

function MenuItemRow({
  item,
  onEdit,
  onDelete,
  onToggle,
}: {
  item: MenuItem;
  onEdit: (item: MenuItem) => void;
  onDelete: (item: MenuItem) => void;
  onToggle: (item: MenuItem) => void;
}) {
  const colors = useColors();
  const isAvailable = item.available !== false;

  return (
    <View style={[styles.menuRow, { borderBottomColor: colors.border, opacity: isAvailable ? 1 : 0.55 }]}>
      <View style={styles.menuInfo}>
        <View style={styles.menuNameRow}>
          <Text style={[styles.menuName, { color: colors.foreground }]}>{item.name}</Text>
          {!isAvailable && (
            <View style={[styles.soldOutBadge, { backgroundColor: colors.destructive + "18" }]}>
              <Text style={[styles.soldOutText, { color: colors.destructive }]}>Sold out</Text>
            </View>
          )}
        </View>
        <Text style={[styles.menuDesc, { color: colors.mutedForeground }]} numberOfLines={1}>{item.description}</Text>
        <Text style={[styles.menuCategory, { color: colors.primary }]}>{item.category}</Text>
      </View>
      <View style={styles.menuActions}>
        <Text style={[styles.menuPrice, { color: colors.primary }]}>${item.price.toFixed(2)}</Text>
        <View style={styles.actionBtns}>
          <Switch
            value={isAvailable}
            onValueChange={() => onToggle(item)}
            trackColor={{ false: colors.border, true: colors.primary + "80" }}
            thumbColor={isAvailable ? colors.primary : colors.mutedForeground}
            style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}
          />
          <Pressable
            onPress={() => onEdit(item)}
            hitSlop={8}
            style={[styles.iconBtn, { backgroundColor: colors.secondary }]}
          >
            <Feather name="edit-2" size={14} color={colors.primary} />
          </Pressable>
          <Pressable
            onPress={() => onDelete(item)}
            hitSlop={8}
            style={[styles.iconBtn, { backgroundColor: colors.destructive + "15" }]}
          >
            <Feather name="trash-2" size={14} color={colors.destructive} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function ItemFormModal({
  visible,
  item,
  restaurantId,
  onClose,
}: {
  visible: boolean;
  item: MenuItem | null;
  restaurantId: string;
  onClose: () => void;
}) {
  const colors = useColors();
  const { addMenuItem, updateMenuItem } = useAppContext();
  const isEdit = !!item;

  const [name, setName] = useState(item?.name ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [price, setPrice] = useState(item ? String(item.price) : "");
  const [category, setCategory] = useState(item?.category ?? CATEGORIES[0]);

  React.useEffect(() => {
    if (visible) {
      setName(item?.name ?? "");
      setDescription(item?.description ?? "");
      setPrice(item ? String(item.price) : "");
      setCategory(item?.category ?? CATEGORIES[0]);
    }
  }, [visible, item]);

  const handleSave = () => {
    if (!name.trim()) { Alert.alert("Name required"); return; }
    const parsedPrice = parseFloat(price);
    if (isNaN(parsedPrice) || parsedPrice <= 0) { Alert.alert("Enter a valid price"); return; }

    if (isEdit && item) {
      updateMenuItem(restaurantId, { ...item, name: name.trim(), description: description.trim(), price: parsedPrice, category });
    } else {
      addMenuItem(restaurantId, { name: name.trim(), description: description.trim(), price: parsedPrice, category, available: true });
    }
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
        <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
          <Text style={[styles.modalTitle, { color: colors.foreground }]}>{isEdit ? "Edit item" : "Add item"}</Text>
          <Pressable onPress={onClose} style={[styles.modalClose, { backgroundColor: colors.muted }]}>
            <Feather name="x" size={18} color={colors.foreground} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Item name *</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="e.g. Chicken Burger"
            placeholderTextColor={colors.mutedForeground}
            style={[styles.textInput, { backgroundColor: colors.muted, borderColor: colors.border, color: colors.foreground }]}
          />

          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Description</Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Short description..."
            placeholderTextColor={colors.mutedForeground}
            multiline
            numberOfLines={3}
            style={[styles.textInput, styles.multilineInput, { backgroundColor: colors.muted, borderColor: colors.border, color: colors.foreground }]}
          />

          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Price (USD) *</Text>
          <TextInput
            value={price}
            onChangeText={setPrice}
            placeholder="0.00"
            placeholderTextColor={colors.mutedForeground}
            keyboardType="decimal-pad"
            style={[styles.textInput, { backgroundColor: colors.muted, borderColor: colors.border, color: colors.foreground }]}
          />

          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
            {CATEGORIES.map((cat) => (
              <Pressable
                key={cat}
                onPress={() => setCategory(cat)}
                style={[
                  styles.categoryChip,
                  { backgroundColor: category === cat ? colors.primary : colors.muted, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.categoryChipText, { color: category === cat ? colors.primaryForeground : colors.mutedForeground }]}>
                  {cat}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          <Pressable
            onPress={handleSave}
            style={[styles.saveBtn, { backgroundColor: colors.primary, borderRadius: colors.radius }]}
          >
            <Text style={[styles.saveBtnText, { color: colors.primaryForeground }]}>
              {isEdit ? "Save changes" : "Add item"}
            </Text>
          </Pressable>
        </ScrollView>
      </View>
    </Modal>
  );
}

export default function RestaurantMenuScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { restaurants, removeMenuItem, toggleMenuItemAvailability, userProfile } = useAppContext();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const restaurantId = userProfile.restaurantId ?? "r1";
  const restaurant = restaurants.find((r) => r.id === restaurantId) ?? restaurants[0];

  const categories = [...new Set(restaurant.menu.map((i) => i.category))];
  const [activeCategory, setActiveCategory] = useState<string | "all">("all");
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  const filteredMenu = activeCategory === "all"
    ? restaurant.menu
    : restaurant.menu.filter((i) => i.category === activeCategory);

  const handleDelete = (item: MenuItem) => {
    Alert.alert(
      "Remove item",
      `Remove "${item.name}" from the menu?`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Remove", style: "destructive", onPress: () => removeMenuItem(restaurant.id, item.id) },
      ]
    );
  };

  const handleEdit = (item: MenuItem) => {
    setEditingItem(item);
    setShowEditModal(true);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 16, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>Menu</Text>
          <Text style={[styles.headerSubtitle, { color: colors.mutedForeground }]}>
            {restaurant.name} · {restaurant.menu.length} items
          </Text>
        </View>
        <Pressable
          onPress={() => setShowAddModal(true)}
          style={[styles.addBtn, { backgroundColor: colors.primary, borderRadius: 10 }]}
        >
          <Feather name="plus" size={18} color="#FFF" />
          <Text style={styles.addBtnText}>Add item</Text>
        </Pressable>
      </View>

      <View style={[styles.categoryBar, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <FlatList
          horizontal
          data={["all", ...categories]}
          keyExtractor={(item) => item}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryList}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => setActiveCategory(item)}
              style={[
                styles.categoryChipTab,
                {
                  backgroundColor: activeCategory === item ? colors.primary : colors.muted,
                  borderRadius: 20,
                },
              ]}
            >
              <Text style={[styles.categoryChipText, { color: activeCategory === item ? colors.primaryForeground : colors.mutedForeground }]}>
                {item === "all" ? "All" : item}
              </Text>
            </Pressable>
          )}
        />
      </View>

      <FlatList
        data={filteredMenu}
        keyExtractor={(item) => item.id}
        scrollEnabled={!!filteredMenu.length}
        renderItem={({ item }) => (
          <MenuItemRow
            item={item}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onToggle={(i) => toggleMenuItemAvailability(restaurant.id, i.id)}
          />
        )}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + 80 + (Platform.OS === "web" ? 34 : 0) },
        ]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Feather name="list" size={48} color={colors.border} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No items</Text>
            <Pressable
              onPress={() => setShowAddModal(true)}
              style={[styles.emptyAddBtn, { backgroundColor: colors.primary, borderRadius: 10 }]}
            >
              <Text style={[styles.addBtnText, { fontSize: 14 }]}>Add your first item</Text>
            </Pressable>
          </View>
        }
      />

      <ItemFormModal
        visible={showAddModal}
        item={null}
        restaurantId={restaurant.id}
        onClose={() => setShowAddModal(false)}
      />
      <ItemFormModal
        visible={showEditModal}
        item={editingItem}
        restaurantId={restaurant.id}
        onClose={() => { setShowEditModal(false); setEditingItem(null); }}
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
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  headerTitle: { fontSize: 24, fontFamily: "Inter_700Bold" },
  headerSubtitle: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  addBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 9 },
  addBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#FFF" },
  categoryBar: { borderBottomWidth: 1 },
  categoryList: { paddingHorizontal: 20, paddingVertical: 10, gap: 8, flexDirection: "row" },
  categoryChipTab: { paddingHorizontal: 14, paddingVertical: 7 },
  categoryChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, marginRight: 8, borderWidth: 1 },
  categoryChipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  listContent: { paddingHorizontal: 20 },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  menuInfo: { flex: 1 },
  menuNameRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  menuName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  soldOutBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  soldOutText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  menuDesc: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  menuCategory: { fontSize: 11, fontFamily: "Inter_500Medium", marginTop: 3 },
  menuActions: { alignItems: "flex-end", gap: 6 },
  menuPrice: { fontSize: 16, fontFamily: "Inter_700Bold" },
  actionBtns: { flexDirection: "row", alignItems: "center", gap: 6 },
  iconBtn: { width: 30, height: 30, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  emptyState: { alignItems: "center", paddingTop: 80, gap: 12 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  emptyAddBtn: { paddingHorizontal: 20, paddingVertical: 10, marginTop: 4 },
  modalContainer: { flex: 1 },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  modalTitle: { fontSize: 20, fontFamily: "Inter_700Bold" },
  modalClose: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  modalBody: { padding: 20, gap: 8 },
  fieldLabel: { fontSize: 13, fontFamily: "Inter_500Medium", marginTop: 8, marginBottom: 4 },
  textInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  multilineInput: { height: 88, textAlignVertical: "top", paddingTop: 10 },
  categoryScroll: { marginBottom: 8 },
  saveBtn: { paddingVertical: 16, alignItems: "center", marginTop: 16 },
  saveBtnText: { fontSize: 16, fontFamily: "Inter_700Bold" },
});
