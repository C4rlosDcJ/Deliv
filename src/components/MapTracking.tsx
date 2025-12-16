import React, { useEffect, useRef } from 'react';
import { StyleSheet, View, Dimensions } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import COLORS from '../theme/colors';

interface Coordinate {
    latitude: number;
    longitude: number;
}

interface MapTrackingProps {
    origin?: Coordinate; // Restaurant
    destination?: Coordinate; // Customer
    driverLocation?: Coordinate; // Driver
    showRoute?: boolean;
}

const { width, height } = Dimensions.get('window');
const ASPECT_RATIO = width / height;
const LATITUDE_DELTA = 0.0922;
const LONGITUDE_DELTA = LATITUDE_DELTA * ASPECT_RATIO;

export const MapTracking: React.FC<MapTrackingProps> = ({
    origin,
    destination,
    driverLocation,
    showRoute = true,
}) => {
    const mapRef = useRef<MapView>(null);

    useEffect(() => {
        if (mapRef.current && (origin || destination || driverLocation)) {
            const coords: Coordinate[] = [];
            if (origin) coords.push(origin);
            if (destination) coords.push(destination);
            if (driverLocation) coords.push(driverLocation);

            if (coords.length > 0) {
                mapRef.current.fitToCoordinates(coords, {
                    edgePadding: { top: 50, right: 50, bottom: 50, left: 50 },
                    animated: true,
                });
            }
        }
    }, [origin, destination, driverLocation]);

    return (
        <View style={styles.container}>
            <MapView
                ref={mapRef}
                style={styles.map}
                provider={PROVIDER_GOOGLE}
                initialRegion={{
                    latitude: driverLocation?.latitude || origin?.latitude || 37.78825,
                    longitude: driverLocation?.longitude || origin?.longitude || -122.4324,
                    latitudeDelta: LATITUDE_DELTA,
                    longitudeDelta: LONGITUDE_DELTA,
                }}
            >
                {origin && (
                    <Marker
                        coordinate={origin}
                        title="Restaurante"
                        pinColor={COLORS.primary}
                    />
                )}
                {destination && (
                    <Marker
                        coordinate={destination}
                        title="Cliente"
                        pinColor={COLORS.secondary}
                    />
                )}
                {driverLocation && (
                    <Marker
                        coordinate={driverLocation}
                        title="Repartidor"
                        pinColor={COLORS.accent}
                    >
                        {/* Custom Marker for Driver could go here */}
                    </Marker>
                )}

                {showRoute && origin && destination && (
                    <Polyline
                        coordinates={[origin, destination]}
                        strokeColor={COLORS.primary}
                        strokeWidth={3}
                    />
                )}
                {showRoute && driverLocation && destination && (
                    <Polyline
                        coordinates={[driverLocation, destination]}
                        strokeColor={COLORS.accent}
                        strokeWidth={3}
                        lineDashPattern={[5, 5]}
                    />
                )}
            </MapView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        ...StyleSheet.absoluteFillObject,
        height: '100%',
        width: '100%',
        justifyContent: 'flex-end',
        alignItems: 'center',
    },
    map: {
        ...StyleSheet.absoluteFillObject,
    },
});
