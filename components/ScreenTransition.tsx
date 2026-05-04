import React, { useCallback } from "react";
import { StyleSheet } from "react-native";
import Reanimated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useFocusEffect } from "expo-router";

interface ScreenTransitionProps {
  children: React.ReactNode;
  type?: "slideRight" | "fade";
}

export function ScreenTransition({ children, type = "fade" }: ScreenTransitionProps) {
  const opacity = useSharedValue(0);
  const translateX = useSharedValue(type === "slideRight" ? 28 : 0);

  useFocusEffect(
    useCallback(() => {
      opacity.value = 0;
      translateX.value = type === "slideRight" ? 28 : 0;

      opacity.value = withTiming(1, { duration: 220 });
      if (type === "slideRight") {
        translateX.value = withSpring(0, {
          damping: 22,
          stiffness: 180,
          mass: 0.8,
        });
      }
    }, [type])
  );

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateX: translateX.value }],
  }));

  return (
    <Reanimated.View style={[styles.container, animatedStyle]}>
      {children}
    </Reanimated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
