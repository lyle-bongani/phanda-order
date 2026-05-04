import React from "react";
import { StyleSheet, View } from "react-native";
import MapView, { Marker, Polyline, PROVIDER_DEFAULT } from "react-native-maps";

const RESTAURANT_COORDS: Record<string, { latitude: number; longitude: number }> = {
  r1: { latitude: -20.1513, longitude: 28.5822 },
  r2: { latitude: -20.1488, longitude: 28.5849 },
  r3: { latitude: -20.1501, longitude: 28.5867 },
  r4: { latitude: -20.1524, longitude: 28.5839 },
  r5: { latitude: -20.1478, longitude: 28.5813 },
  r6: { latitude: -20.1495, longitude: 28.5855 },
};

const DELIVERY_OFFSETS: { latitude: number; longitude: number }[] = [
  { latitude: -20.1570, longitude: 28.5920 },
  { latitude: -20.1540, longitude: 28.5880 },
  { latitude: -20.1460, longitude: 28.5780 },
  { latitude: -20.1550, longitude: 28.5960 },
];

interface Props {
  restaurantId: string;
  restaurantName: string;
  deliveryAddress: string;
  height?: number;
}

export default function DeliveryMap({ restaurantId, restaurantName, deliveryAddress, height = 200 }: Props) {
  const restaurantCoord = RESTAURANT_COORDS[restaurantId] ?? { latitude: -20.1500, longitude: 28.5833 };
  const seed = deliveryAddress.length % DELIVERY_OFFSETS.length;
  const deliveryCoord = DELIVERY_OFFSETS[seed];

  const midLat = (restaurantCoord.latitude + deliveryCoord.latitude) / 2;
  const midLng = (restaurantCoord.longitude + deliveryCoord.longitude) / 2;
  const latDelta = Math.abs(restaurantCoord.latitude - deliveryCoord.latitude) * 2.4 + 0.01;
  const lngDelta = Math.abs(restaurantCoord.longitude - deliveryCoord.longitude) * 2.4 + 0.01;

  return (
    <View style={[styles.container, { height }]}>
      <MapView
        style={StyleSheet.absoluteFill}
        provider={PROVIDER_DEFAULT}
        initialRegion={{
          latitude: midLat,
          longitude: midLng,
          latitudeDelta: latDelta,
          longitudeDelta: lngDelta,
        }}
        scrollEnabled={false}
        zoomEnabled={false}
        pitchEnabled={false}
        rotateEnabled={false}
      >
        <Marker
          coordinate={restaurantCoord}
          title={restaurantName}
          description="Pickup"
          pinColor="#F5A623"
        />
        <Marker
          coordinate={deliveryCoord}
          title="Your location"
          description={deliveryAddress}
          pinColor="#C0392B"
        />
        <Polyline
          coordinates={[restaurantCoord, deliveryCoord]}
          strokeColor="#C0392B"
          strokeWidth={3}
          lineDashPattern={[8, 4]}
        />
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: "hidden",
    borderRadius: 12,
  },
});
