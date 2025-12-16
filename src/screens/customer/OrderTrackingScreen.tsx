import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, Alert, SafeAreaView, StatusBar, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRoute, useNavigation } from '@react-navigation/native';
import { MapTracking } from '../../components/MapTracking';
import COLORS from '../../theme/colors';
import { orderService, deliveryService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const STATUS_STEPS = [
    { key: 'confirmed', label: 'Confirmado', icon: 'document-text' },
    { key: 'preparing', label: 'Preparando', icon: 'flame' },
    { key: 'ready', label: 'Listo', icon: 'cube' },
    { key: 'on_delivery', label: 'En camino', icon: 'bicycle' },
    { key: 'delivered', label: 'Entregado', icon: 'home' },
];

export const OrderTrackingScreen = () => {
    const route = useRoute();
    const navigation = useNavigation();
    const { orderId } = route.params as any;
    const { user } = useAuth();
    const [driverLocation, setDriverLocation] = useState<any>(null);
    const [order, setOrder] = useState<any>(null);
    const [tracking, setTracking] = useState<any>(null);

    useEffect(() => {
        // Polling de ubicación cada 5 segundos
        const interval = setInterval(async () => {
            const result = await deliveryService.getOrderLocation(orderId);
            if (result.success) {
                setTracking(result.data);

                // Actualizar ubicación del repartidor
                const coords = result.data.deliveryPerson?.currentLocation?.coordinates;
                if (coords && coords.length === 2) {
                    setDriverLocation({
                        latitude: coords[1],
                        longitude: coords[0],
                    });
                }
            }
        }, 5000);

        return () => clearInterval(interval);
    }, [orderId]);

    useEffect(() => {
        const fetchOrder = async () => {
            const result = await orderService.getById(orderId);
            if (result.success) {
                setOrder(result.data);
            }
        };
        fetchOrder();
    }, [orderId]);

    const handleConfirmReceived = async () => {
        Alert.alert(
            'Confirmar Recepción',
            '¿Recibiste tu pedido correctamente?',
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Confirmar',
                    onPress: async () => {
                        const result = await orderService.confirmReceived(orderId);
                        if (result.success) {
                            Alert.alert('¡Pedido Entregado!', 'Gracias por tu pedido');
                            navigation.goBack();
                        } else {
                            Alert.alert('Error', result.error);
                        }
                    },
                },
            ]
        );
    };

    const restaurantCoords = order?.restaurant?.coordinates
        ? { latitude: order.restaurant.coordinates[1], longitude: order.restaurant.coordinates[0] }
        : tracking?.restaurant?.coordinates
            ? { latitude: tracking.restaurant.coordinates[1], longitude: tracking.restaurant.coordinates[0] }
            : { latitude: 19.4326, longitude: -99.1332 };

    const customerCoords = order?.address?.coordinates
        ? { latitude: order.address.coordinates[1], longitude: order.address.coordinates[0] }
        : tracking?.deliveryAddress?.coordinates
            ? { latitude: tracking.deliveryAddress.coordinates[1], longitude: tracking.deliveryAddress.coordinates[0] }
            : { latitude: 19.4360, longitude: -99.1370 };

    const getCurrentStepIndex = () => {
        if (!order) return 0;
        if (order.status === 'delivering_confirmation') return 3; // Treat as on_delivery/arrived
        const index = STATUS_STEPS.findIndex(s => s.key === order.status);
        return index >= 0 ? index : 0;
    };

    const currentStepIndex = getCurrentStepIndex();

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />

            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Text style={styles.backButtonText}>←</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Seguimiento</Text>
                <View style={{ width: 40 }} />
            </View>

            <View style={styles.mapContainer}>
                <MapTracking
                    origin={restaurantCoords}
                    destination={customerCoords}
                    driverLocation={driverLocation}
                />
            </View>

            <View style={styles.bottomSheet}>
                <View style={styles.handle} />

                <View style={styles.statusHeader}>
                    <Text style={styles.statusTitle}>
                        {order?.status === 'delivering_confirmation'
                            ? 'Llegando a tu ubicación'
                            : STATUS_STEPS[currentStepIndex]?.label || 'Procesando'}
                    </Text>
                    <Text style={styles.statusSubtitle}>
                        {order?.status === 'delivering_confirmation'
                            ? 'El repartidor está esperando tu confirmación'
                            : `Orden #${(order?.orderNumber || order?._id || '').slice(-6)}`}
                    </Text>
                </View>

                {/* Timeline */}
                <View style={styles.timeline}>
                    {STATUS_STEPS.map((step, index) => {
                        const isActive = index <= currentStepIndex;
                        const isCurrent = index === currentStepIndex;
                        return (
                            <View key={step.key} style={styles.stepContainer}>
                                <View style={[
                                    styles.stepCircle,
                                    isActive && styles.stepCircleActive,
                                    isCurrent && styles.stepCircleCurrent
                                ]}>
                                    <Text style={styles.stepIcon}>{step.icon}</Text>
                                </View>
                                {index < STATUS_STEPS.length - 1 && (
                                    <View style={[styles.stepLine, isActive && styles.stepLineActive]} />
                                )}
                            </View>
                        );
                    })}
                </View>

                {/* Driver Info */}
                {(tracking?.deliveryPerson || order?.status === 'on_delivery' || order?.status === 'delivering_confirmation') && (
                    <View style={styles.driverCard}>
                        <View style={styles.driverAvatar}>
                            <Ionicons name="bicycle" size={18} color="#FFFFFF" />
                        </View>
                        <View style={styles.driverInfo}>
                            <Text style={styles.driverName}>{tracking?.deliveryPerson?.name || 'Repartidor asignado'}</Text>
                            <Text style={styles.driverVehicle}>
                                {tracking?.deliveryPerson?.vehicleType
                                    ? `${tracking.deliveryPerson.vehicleType} • ${tracking.deliveryPerson.vehiclePlate}`
                                    : 'En camino'}
                            </Text>
                        </View>
                        <View style={styles.etaContainer}>
                            <Text style={styles.etaTime}>15-20</Text>
                            <Text style={styles.etaLabel}>min</Text>
                        </View>
                    </View>
                )}

                {/* Confirm Button */}
                {order?.status === 'delivering_confirmation' &&
                    user?.role === 'customer' &&
                    order?.customerId &&
                    (order.customerId === user.id || order.customerId === user._id) && (
                        <TouchableOpacity style={styles.confirmButton} onPress={handleConfirmReceived}>
                            <Text style={styles.confirmButtonText}>Confirmar que recibi mi pedido</Text>
                        </TouchableOpacity>
                    )}
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.white,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: COLORS.white,
        zIndex: 1,
    },
    backButton: {
        padding: 8,
    },
    backButtonText: {
        fontSize: 24,
        color: COLORS.text,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: COLORS.text,
    },
    mapContainer: {
        flex: 1,
    },
    bottomSheet: {
        backgroundColor: COLORS.white,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
        paddingBottom: 40,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 10,
        marginTop: -20, // Overlap map slightly
    },
    handle: {
        width: 40,
        height: 4,
        backgroundColor: '#E0E0E0',
        borderRadius: 2,
        alignSelf: 'center',
        marginBottom: 20,
    },
    statusHeader: {
        marginBottom: 24,
    },
    statusTitle: {
        fontSize: 24,
        fontWeight: '700',
        color: COLORS.text,
        marginBottom: 4,
    },
    statusSubtitle: {
        fontSize: 14,
        color: COLORS.textLight,
    },
    timeline: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 32,
        paddingHorizontal: 10,
    },
    stepContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    stepCircle: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#F0F2F5',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 2,
    },
    stepCircleActive: {
        backgroundColor: COLORS.primary + '20', // 20% opacity
    },
    stepCircleCurrent: {
        backgroundColor: COLORS.primary,
        transform: [{ scale: 1.1 }],
        shadowColor: COLORS.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
    stepIcon: {
        fontSize: 18,
    },
    stepLine: {
        flex: 1,
        height: 2,
        backgroundColor: '#F0F2F5',
        marginHorizontal: -4,
    },
    stepLineActive: {
        backgroundColor: COLORS.primary,
    },
    driverCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F8F9FA',
        padding: 16,
        borderRadius: 16,
        marginBottom: 20,
    },
    driverAvatar: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: COLORS.white,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    driverEmoji: {
        fontSize: 24,
    },
    driverInfo: {
        flex: 1,
    },
    driverName: {
        fontSize: 16,
        fontWeight: '700',
        color: COLORS.text,
        marginBottom: 2,
    },
    driverVehicle: {
        fontSize: 13,
        color: COLORS.textLight,
    },
    etaContainer: {
        alignItems: 'center',
        backgroundColor: COLORS.white,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
    },
    etaTime: {
        fontSize: 16,
        fontWeight: '700',
        color: COLORS.text,
    },
    etaLabel: {
        fontSize: 10,
        color: COLORS.textLight,
    },
    confirmButton: {
        backgroundColor: COLORS.success,
        paddingVertical: 16,
        borderRadius: 16,
        alignItems: 'center',
        shadowColor: COLORS.success,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
    confirmButtonText: {
        color: COLORS.white,
        fontSize: 16,
        fontWeight: '700',
    },
});
