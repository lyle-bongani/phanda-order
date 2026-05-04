import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { useColors } from "@/hooks/useColors";

interface Props {
  restaurantId: string;
  restaurantName: string;
  deliveryAddress: string;
  height?: number;
}

export default function DeliveryMap({ restaurantName, deliveryAddress, height = 200 }: Props) {
  const colors = useColors();

  return (
    <View style={[styles.container, { height, backgroundColor: colors.secondary, borderRadius: 12 }]}>
      <View style={[styles.mapBg, { backgroundColor: colors.muted }]}>
        <View style={styles.gridRow}>
          {[...Array(6)].map((_, i) => (
            <View key={i} style={[styles.gridLine, { backgroundColor: colors.border }]} />
          ))}
        </View>
        <View style={styles.gridRows}>
          {[...Array(5)].map((_, i) => (
            <View key={i} style={[styles.gridLineH, { backgroundColor: colors.border }]} />
          ))}
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.routeLine}>
          <View style={[styles.markerContainer]}>
            <View style={[styles.markerOuter, { backgroundColor: "#F5A623" + "30" }]}>
              <View style={[styles.markerInner, { backgroundColor: "#F5A623" }]}>
                <Ionicons name="restaurant" size={11} color="#FFF" />
              </View>
            </View>
            <View style={styles.markerLabel}>
              <Text style={[styles.markerTitle, { color: colors.foreground }]} numberOfLines={1}>
                {restaurantName}
              </Text>
              <Text style={[styles.markerSubtitle, { color: colors.mutedForeground }]}>Pickup</Text>
            </View>
          </View>

          <View style={styles.pathContainer}>
            {[...Array(7)].map((_, i) => (
              <View key={i} style={[styles.pathDot, { backgroundColor: colors.primary }]} />
            ))}
          </View>

          <View style={[styles.markerContainer, styles.markerRight]}>
            <View style={[styles.markerOuter, { backgroundColor: colors.primary + "30" }]}>
              <View style={[styles.markerInner, { backgroundColor: colors.primary }]}>
                <Ionicons name="home" size={11} color="#FFF" />
              </View>
            </View>
            <View style={styles.markerLabel}>
              <Text style={[styles.markerTitle, { color: colors.foreground }]} numberOfLines={1}>
                Your location
              </Text>
              <Text style={[styles.markerSubtitle, { color: colors.mutedForeground }]} numberOfLines={1}>
                {deliveryAddress}
              </Text>
            </View>
          </View>
        </View>
      </View>

      <View style={[styles.mapLabel, { backgroundColor: colors.primary + "18" }]}>
        <Ionicons name="map-outline" size={11} color={colors.primary} />
        <Text style={[styles.mapLabelText, { color: colors.primary }]}>Bulawayo CBD</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: "hidden",
    position: "relative",
  },
  mapBg: {
    ...StyleSheet.absoluteFillObject,
  },
  gridRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  gridLine: {
    width: 1,
    height: "100%",
    opacity: 0.7,
  },
  gridRows: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "space-around",
  },
  gridLineH: {
    height: 1,
    width: "100%",
    opacity: 0.7,
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  routeLine: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
  },
  markerContainer: {
    alignItems: "center",
    gap: 4,
    maxWidth: 90,
  },
  markerRight: {
    alignItems: "center",
  },
  markerOuter: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  markerInner: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  markerLabel: {
    alignItems: "center",
  },
  markerTitle: {
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    textAlign: "center",
  },
  markerSubtitle: {
    fontSize: 9,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  pathContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingHorizontal: 6,
    paddingBottom: 16,
  },
  pathDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    opacity: 0.6,
  },
  mapLabel: {
    position: "absolute",
    bottom: 8,
    right: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 20,
  },
  mapLabelText: {
    fontSize: 10,
    fontFamily: "Inter_500Medium",
  },
});
