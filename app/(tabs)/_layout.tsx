import { Tabs } from "expo-router";
import { Feather, Ionicons } from "@expo/vector-icons";
import React from "react";
import { Platform } from "react-native";

import { useAppContext } from "@/context/AppContext";

const BRAND_BLUE = "#1B3CC0";
const ACTIVE_TINT = "#FFFFFF";
const INACTIVE_TINT = "rgba(255,255,255,0.5)";

function ClassicTabLayout() {
  const isWeb = Platform.OS === "web";
  const { cartCount } = useAppContext();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarActiveTintColor: ACTIVE_TINT,
        tabBarInactiveTintColor: INACTIVE_TINT,
        tabBarStyle: {
          position: "absolute",
          backgroundColor: BRAND_BLUE,
          borderTopWidth: 0,
          borderRadius: 40,
          marginHorizontal: 24,
          marginBottom: isWeb ? 16 : 20,
          height: 64,
          elevation: 16,
          shadowColor: "#000",
          shadowOpacity: 0.25,
          shadowRadius: 20,
          shadowOffset: { width: 0, height: 6 },
        },
        tabBarItemStyle: {
          flex: 1,
          height: 64,
          justifyContent: "center",
          alignItems: "center",
          marginBottom: 0,
          paddingBottom: 0,
          top: 0,
        },
        tabBarIconStyle: {
          marginTop: 10,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Browse",
          tabBarIcon: ({ color }) => (
            <Ionicons name="restaurant" size={24} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="cart"
        options={{
          title: "Cart",
          tabBarBadge: cartCount > 0 ? cartCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: "#F5A623",
            fontSize: 10,
            minWidth: 18,
            height: 18,
            borderRadius: 9,
          },
          tabBarIcon: ({ color }) => (
            <Feather name="shopping-cart" size={24} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: "Orders",
          tabBarIcon: ({ color }) => (
            <Feather name="clock" size={24} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color }) => (
            <Feather name="user" size={24} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}

export default function CustomerTabLayout() {
  return <ClassicTabLayout />;
}
