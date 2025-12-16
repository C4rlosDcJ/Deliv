import React, { useEffect, useState, useCallback } from 'react';
import {
    View,
    FlatList,
    StyleSheet,
    Text,
    RefreshControl,
    Alert,
    TouchableOpacity,
    SafeAreaView,
    StatusBar,
    ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import COLORS from '../../theme/colors';
import { deliveryService } from '../../services/api';
import { useNavigation } from '@react-navigation/native';

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: keyof typeof Ionicons.glyphMap }> = {
    ready: { label: 'Listo', color: '#10B981', icon: 'bag-check-outline' },
    on_delivery: { label: 'En camino', color: '#06B6D4', icon: 'bicycle-outline' },
};

export const DeliveryAvailableOrdersScreen = () => {
    const [orders, setOrders] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const navigation = useNavigation();

    const fetchOrders = useCallback(async () => {
        try {
            const result = await deliveryService.getAvailableOrders();
            if (result.success) {
                const ordersData = result.data || [];
                // Sort by date desc
                ordersData.sort((a: any, b: any) =>
                    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
                );
                setOrders(ordersData);
            }
        } catch (error) {
            console.error('Error fetching orders:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchOrders();
        const interval = setInterval(fetchOrders, 15000);
        return () => clearInterval(interval);
    }, [fetchOrders]);

    const onRefresh = () => {
        setRefreshing(true);
        fetchOrders();
    };

    const handleAcceptOrder = (order: any) => {
        Alert.alert(
            'Aceptar Pedido',
            `¿Deseas entregar el pedido de ${order.restaurant?.name || 'Restaurante'}?`,
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Aceptar',
                    onPress: () => {
                        (navigation as any).navigate('DeliveryMap', { orderId: order._id || order.id });
                    },
                },
            ]
        );
    };

    const formatTime = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
    };

    const getTimeSince = (dateString: string) => {
        const now = new Date();
        const date = new Date(dateString);
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);

        if (diffMins < 1) return 'Ahora';
        if (diffMins < 60) return `Hace ${diffMins} min`;
        return `Hace ${Math.floor(diffMins / 60)}h`;
    };

    const getDistance = (order: any) => {
        // Placeholder - can be calculated based on coordinates
        return `${(Math.random() * 5 + 1).toFixed(1)} km`;
    };

    const renderOrder = ({ item }: { item: any }) => {
        const status = STATUS_CONFIG[item.status] || STATUS_CONFIG.ready;
        const itemCount = (item.items || []).reduce((sum: number, i: any) => sum + (i.quantity || 1), 0);

        return (
            <View style={styles.orderCard}>
                {/* Header */}
                <View style={styles.cardHeader}>
                    <View style={styles.orderInfo}>
                        <Text style={styles.orderNumber}>
                            {item.orderNumber || `#${(item._id || item.id || '').slice(-6)}`}
                        </Text>
                        <Text style={styles.orderTime}>{getTimeSince(item.createdAt)}</Text>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: status.color }]}>
                        <Ionicons name={status.icon} size={12} color="#fff" />
                        <Text style={styles.statusText}>{status.label}</Text>
                    </View>
                </View>

                {/* Restaurant */}
                <View style={styles.locationRow}>
                    <View style={styles.locationIcon}>
                        <Ionicons name="restaurant" size={18} color={COLORS.primary} />
                    </View>
                    <View style={styles.locationInfo}>
                        <Text style={styles.locationLabel}>Recoger en</Text>
                        <Text style={styles.locationName}>{item.restaurant?.name || 'Restaurante'}</Text>
                        <Text style={styles.locationAddress} numberOfLines={1}>
                            {item.restaurant?.address?.street || 'Dirección del restaurante'}
                        </Text>
                    </View>
                </View>

                {/* Customer Delivery Address */}
                <View style={styles.locationRow}>
                    <View style={[styles.locationIcon, { backgroundColor: '#DBEAFE' }]}>
                        <Ionicons name="location" size={18} color="#2563EB" />
                    </View>
                    <View style={styles.locationInfo}>
                        <Text style={styles.locationLabel}>Entregar en</Text>
                        <Text style={styles.locationName}>{item.deliveryAddress?.label || 'Cliente'}</Text>
                        <Text style={styles.locationAddress} numberOfLines={1}>
                            {item.deliveryAddress?.street || 'Dirección de entrega'}
                            {item.deliveryAddress?.exteriorNumber ? ` #${item.deliveryAddress.exteriorNumber}` : ''}
                        </Text>
                        {item.deliveryAddress?.neighborhood && (
                            <Text style={styles.locationNeighborhood}>
                                Col. {item.deliveryAddress.neighborhood}
                            </Text>
                        )}
                    </View>
                </View>

                {/* Order Details */}
                <View style={styles.detailsRow}>
                    <View style={styles.detailItem}>
                        <Ionicons name="cart-outline" size={16} color={COLORS.textSecondary} />
                        <Text style={styles.detailText}>{itemCount} productos</Text>
                    </View>
                    <View style={styles.detailItem}>
                        <Ionicons name="cash-outline" size={16} color={COLORS.textSecondary} />
                        <Text style={styles.detailText}>${(item.total || 0).toFixed(2)}</Text>
                    </View>
                    <View style={styles.detailItem}>
                        <Ionicons name="navigate-outline" size={16} color={COLORS.textSecondary} />
                        <Text style={styles.detailText}>{getDistance(item)}</Text>
                    </View>
                </View>

                {/* Earnings & Action */}
                <View style={styles.cardFooter}>
                    <View style={styles.earnings}>
                        <Text style={styles.earningsLabel}>Ganarás</Text>
                        <Text style={styles.earningsAmount}>
                            ${((item.deliveryFee || 0) * 0.8).toFixed(2)}
                        </Text>
                    </View>
                    <TouchableOpacity
                        style={styles.acceptButton}
                        onPress={() => handleAcceptOrder(item)}
                    >
                        <Ionicons name="bicycle" size={20} color="#fff" />
                        <Text style={styles.acceptButtonText}>Aceptar Pedido</Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={COLORS.primary} />
                    <Text style={styles.loadingText}>Buscando pedidos...</Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

            {/* Header */}
            <View style={styles.header}>
                <View>
                    <Text style={styles.headerTitle}>Pedidos Disponibles</Text>
                    <Text style={styles.headerSubtitle}>
                        {orders.length} {orders.length === 1 ? 'pedido' : 'pedidos'} esperando
                    </Text>
                </View>
                <TouchableOpacity onPress={onRefresh} style={styles.refreshButton}>
                    <Ionicons name="refresh-outline" size={22} color={COLORS.primary} />
                </TouchableOpacity>
            </View>

            {/* Stats */}
            <View style={styles.statsContainer}>
                <View style={[styles.statCard, { backgroundColor: '#D1FAE5' }]}>
                    <Ionicons name="bag-check-outline" size={20} color="#059669" />
                    <Text style={[styles.statValue, { color: '#059669' }]}>
                        {orders.filter((o) => o.status === 'ready').length}
                    </Text>
                    <Text style={styles.statLabel}>Listos</Text>
                </View>
                <View style={[styles.statCard, { backgroundColor: '#DBEAFE' }]}>
                    <Ionicons name="cash-outline" size={20} color="#2563EB" />
                    <Text style={[styles.statValue, { color: '#2563EB' }]}>
                        ${orders.reduce((sum, o) => sum + ((o.deliveryFee || 0) * 0.8), 0).toFixed(0)}
                    </Text>
                    <Text style={styles.statLabel}>Potencial</Text>
                </View>
                <View style={[styles.statCard, { backgroundColor: '#F3E8FF' }]}>
                    <Ionicons name="navigate-outline" size={20} color="#7C3AED" />
                    <Text style={[styles.statValue, { color: '#7C3AED' }]}>Cerca</Text>
                    <Text style={styles.statLabel}>Tu zona</Text>
                </View>
            </View>

            <FlatList
                data={orders}
                keyExtractor={(item) => item._id || item.id || String(Math.random())}
                renderItem={renderOrder}
                contentContainerStyle={styles.list}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        colors={[COLORS.primary]}
                    />
                }
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <View style={styles.emptyCircle}>
                            <Ionicons name="bicycle-outline" size={48} color={COLORS.textLight} />
                        </View>
                        <Text style={styles.emptyTitle}>Sin pedidos disponibles</Text>
                        <Text style={styles.emptyText}>
                            No hay pedidos en este momento.{'\n'}Desliza para actualizar.
                        </Text>
                    </View>
                }
            />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 12,
        fontSize: 14,
        color: COLORS.textSecondary,
    },

    // Header
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 16,
        backgroundColor: COLORS.white,
        borderBottomLeftRadius: 24,
        borderBottomRightRadius: 24,
        shadowColor: COLORS.shadow,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
        elevation: 4,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: '700',
        color: COLORS.text,
    },
    headerSubtitle: {
        fontSize: 14,
        color: COLORS.textSecondary,
        marginTop: 2,
    },
    refreshButton: {
        padding: 12,
        backgroundColor: COLORS.background,
        borderRadius: 14,
    },

    // Stats
    statsContainer: {
        flexDirection: 'row',
        paddingHorizontal: 16,
        paddingVertical: 16,
        gap: 10,
    },
    statCard: {
        flex: 1,
        padding: 14,
        borderRadius: 16,
        alignItems: 'center',
    },
    statValue: {
        fontSize: 18,
        fontWeight: '700',
        marginTop: 4,
    },
    statLabel: {
        fontSize: 11,
        color: COLORS.textSecondary,
        marginTop: 2,
        fontWeight: '500',
    },

    // List
    list: {
        padding: 16,
        paddingBottom: 100,
    },

    // Order Card
    orderCard: {
        backgroundColor: COLORS.white,
        borderRadius: 20,
        padding: 18,
        marginBottom: 14,
        shadowColor: COLORS.shadow,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
        elevation: 3,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 16,
    },
    orderInfo: {},
    orderNumber: {
        fontSize: 16,
        fontWeight: '700',
        color: COLORS.text,
    },
    orderTime: {
        fontSize: 12,
        color: COLORS.textLight,
        marginTop: 2,
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 20,
        gap: 4,
    },
    statusText: {
        color: '#fff',
        fontSize: 11,
        fontWeight: '600',
    },

    // Location Rows
    locationRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 14,
        gap: 12,
    },
    locationIcon: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: COLORS.primary + '15',
        justifyContent: 'center',
        alignItems: 'center',
    },
    locationInfo: {
        flex: 1,
    },
    locationLabel: {
        fontSize: 11,
        color: COLORS.textLight,
        textTransform: 'uppercase',
        fontWeight: '600',
    },
    locationName: {
        fontSize: 15,
        fontWeight: '600',
        color: COLORS.text,
        marginTop: 2,
    },
    locationAddress: {
        fontSize: 13,
        color: COLORS.textSecondary,
        marginTop: 2,
    },
    locationNeighborhood: {
        fontSize: 12,
        color: COLORS.textLight,
        marginTop: 2,
    },

    // Details Row
    detailsRow: {
        flexDirection: 'row',
        backgroundColor: COLORS.background,
        padding: 12,
        borderRadius: 12,
        marginBottom: 16,
        gap: 20,
    },
    detailItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    detailText: {
        fontSize: 13,
        color: COLORS.textSecondary,
        fontWeight: '500',
    },

    // Footer
    cardFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: COLORS.border,
    },
    earnings: {},
    earningsLabel: {
        fontSize: 12,
        color: COLORS.textLight,
    },
    earningsAmount: {
        fontSize: 22,
        fontWeight: '700',
        color: '#10B981',
    },
    acceptButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.primary,
        paddingHorizontal: 20,
        paddingVertical: 14,
        borderRadius: 14,
        gap: 8,
        shadowColor: COLORS.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
    acceptButtonText: {
        color: '#fff',
        fontSize: 15,
        fontWeight: '700',
    },

    // Empty State
    emptyContainer: {
        alignItems: 'center',
        paddingTop: 60,
    },
    emptyCircle: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: COLORS.white,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
        shadowColor: COLORS.shadow,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
        elevation: 3,
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: COLORS.text,
        marginBottom: 8,
    },
    emptyText: {
        fontSize: 14,
        color: COLORS.textSecondary,
        textAlign: 'center',
        lineHeight: 20,
    },
});
