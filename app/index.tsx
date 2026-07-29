import { Redirect } from "expo-router";
import { ActivityIndicator, View } from "react-native";

import { useAppContext } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

export default function IndexScreen() {
  const { role, isLoading, hasSeenOnboarding } = useAppContext();
  const colors = useColors();

  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (!hasSeenOnboarding) return <Redirect href="/onboarding" />;
  if (!role) return <Redirect href="/role-select" />;
  if (role === "customer") return <Redirect href="/(tabs)" />;
  if (role === "rider") return <Redirect href="/rider" />;
  return <Redirect href="/restaurant-portal" />;
}
