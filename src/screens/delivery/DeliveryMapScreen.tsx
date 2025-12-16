import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Text, Alert, TouchableOpacity } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import * as Location from 'expo-location';
import { MapTracking } from '../../components/MapTracking';
import COLORS from '../../theme/colors';
import { orderService, deliveryService } from '../../services/api';

export const DeliveryMapScreen = () => {
    const route = useRoute();
    const navigation = useNavigation();
    const { orderId } = route.params;

    const [driverLocation, setDriverLocation] = useState(null);
    const [order, setOrder] = useState(null);
    const [status, setStatus] = useState('picking_up'); // picking_up, delivering

    useEffect(() => {
        // Aceptar el pedido automáticamente al entrar
        const acceptOrder = async () => {
            const result = await deliveryService.acceptOrder(orderId);
            if (!result.success) {
                Alert.alert('Error', result.error);
                navigation.goBack();
            }
        };
        acceptOrder();
    }, [orderId]);

    useEffect(() => {
        (async () => {
            let { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Permiso denegado', 'Se requiere acceso a la ubicación');
                return;
            }

            const subscription = await Location.watchPositionAsync(
                {
                    accuracy: Location.Accuracy.High,
                    timeInterval: 5000,
                    distanceInterval: 10,
                },
                (location) => {
                    setDriverLocation(location.coords);
                    // Enviar ubicación al backend
                    deliveryService.updateLocation(location.coords);
                }
            );

            return () => {
                if (subscription) {
                    subscription.remove();
                }
            };
        })();
    }, []);

    useEffect(() => {
        const fetchOrder = async () => {
            const result = await orderService.getById(orderId);
            if (result.success) {
                setOrder(result.data);
            }
        };
        fetchOrder();
    }, [orderId]);

    const handleStatusUpdate = async () => {
        if (status === 'picking_up') {
            setStatus('delivering');
            Alert.alert('Estado actualizado', 'Pedido recogido. Dirígete al cliente.');
        } else {
            // Confirmar entrega
            const result = await deliveryService.confirmDelivery(orderId);
            if (result.success) {
                Alert.alert('¡Entrega Confirmada!', 'Esperando confirmación del cliente.', [
                    { text: 'OK', onPress: () => navigation.goBack() }
                ]);
            } else {
                Alert.alert('Error', result.error);
            }
        }
    };

    const restaurantCoords = order?.restaurant?.coordinates
        ? { latitude: order.restaurant.coordinates[1], longitude: order.restaurant.coordinates[0] }
        : { latitude: 19.4326, longitude: -99.1332 };

    const customerCoords = order?.address?.coordinates
        ? { latitude: order.address.coordinates[1], longitude: order.address.coordinates[0] }
        : { latitude: 19.4360, longitude: -99.1370 };

    return (
        <View style={styles.container}>
            <MapTracking
                origin={restaurantCoords}
                destination={customerCoords}
                driverLocation={driverLocation}
            />

            <View style={styles.bottomCard}>
                <Text style={styles.statusTitle}>
                    {status === 'picking_up' ? 'Recogiendo Pedido' : 'Entregando Pedido'}
                </Text>
                <Text style={styles.address}>
                    {status === 'picking_up'
                        ? order?.restaurant?.address || 'Dirección del Restaurante'
                        : order?.address?.street || 'Dirección del Cliente'}
                </Text>

                <TouchableOpacity style={styles.actionButton} onPress={handleStatusUpdate}>
                    <Text style={styles.actionButtonText}>
                        {status === 'picking_up' ? 'Confirmar Recogida' : 'Confirmar Entrega'}
                    </Text>
                </TouchableOpacity>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    bottomCard: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: COLORS.white,
        padding: 20,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.1,
        shadowRadius: 5,
        elevation: 10,
    },
    statusTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: COLORS.text,
        marginBottom: 5,
    },
    address: {
        fontSize: 14,
        color: '#666',
        marginBottom: 20,
    },
    actionButton: {
        backgroundColor: COLORS.primary,
        padding: 15,
        borderRadius: 10,
        alignItems: 'center',
    },
    actionButtonText: {
        color: COLORS.white,
        fontWeight: 'bold',
        fontSize: 16,
    },
});
