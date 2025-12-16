import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    RefreshControl,
    ActivityIndicator,
    Dimensions,
    SafeAreaView,
    StatusBar,
    TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { orderService, adminService, adminRestaurantService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import COLORS from '../../theme/colors';

const { width } = Dimensions.get('window');

interface Stats {
    totalOrders: number;
    totalRevenue: number;
    totalUsers: number;
    totalRestaurants: number;
    ordersByStatus: Record<string, number>;
    recentOrders: any[];
    todayOrders: number;
    todayRevenue: number;
}

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: keyof typeof Ionicons.glyphMap }> = {
    pending: { label: 'Pendiente', color: '#F59E0B', icon: 'time-outline' },
    confirmed: { label: 'Confirmado', color: '#3B82F6', icon: 'checkmark-circle-outline' },
    preparing: { label: 'Preparando', color: '#8B5CF6', icon: 'flame-outline' },
    ready: { label: 'Listo', color: '#10B981', icon: 'bag-check-outline' },
    on_delivery: { label: 'En camino', color: '#06B6D4', icon: 'bicycle-outline' },
    delivered: { label: 'Entregado', color: '#22C55E', icon: 'home-outline' },
    cancelled: { label: 'Cancelado', color: '#EF4444', icon: 'close-circle-outline' },
};

const AdminDashboardScreen = ({ navigation }: any) => {
    const { user } = useAuth();
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [stats, setStats] = useState<Stats>({
        totalOrders: 0,
        totalRevenue: 0,
        totalUsers: 0,
        totalRestaurants: 0,
        ordersByStatus: {},
        recentOrders: [],
        todayOrders: 0,
        todayRevenue: 0,
    });

    const loadStats = async () => {
        try {
            // Fetch orders
            const ordersRes = await orderService.getAll();
            const orders = ordersRes.success ? (ordersRes.data || []) : [];

            // Fetch users
            const usersRes = await adminService.getUsers();
            const users = usersRes.success ? (usersRes.data || []) : [];

            // Fetch restaurants
            const restaurantsRes = await adminRestaurantService.getRestaurants();
            const restaurants = restaurantsRes.success ? (restaurantsRes.data || []) : [];

            // Calculate stats
            const totalRevenue = orders.reduce((sum: number, o: any) => sum + (o.total || 0), 0);

            const ordersByStatus: Record<string, number> = {};
            orders.forEach((o: any) => {
                ordersByStatus[o.status] = (ordersByStatus[o.status] || 0) + 1;
            });

            // Today's stats
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const todayOrders = orders.filter((o: any) => new Date(o.createdAt) >= today);
            const todayRevenue = todayOrders.reduce((sum: number, o: any) => sum + (o.total || 0), 0);

            // Recent 5 orders enriched with user data
            const usersMap: Record<string, any> = {};
            users.forEach((u: any) => {
                usersMap[u._id || u.id] = u;
            });

            const recentOrders = [...orders]
                .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                .slice(0, 5)
                .map((o: any) => {
                    const customerId = o.customerId?._id || o.customerId;
                    const customer = usersMap[customerId] || o.customer || {};
                    return { ...o, customer };
                });

            setStats({
                totalOrders: orders.length,
                totalRevenue,
                totalUsers: users.length,
                totalRestaurants: restaurants.length,
                ordersByStatus,
                recentOrders,
                todayOrders: todayOrders.length,
                todayRevenue,
            });
        } catch (error) {
            console.error('Error loading stats:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        loadStats();
        // Auto refresh every 30 seconds
        const interval = setInterval(loadStats, 30000);
        return () => clearInterval(interval);
    }, []);

    const onRefresh = () => {
        setRefreshing(true);
        loadStats();
    };

    const formatTime = (dateString: string) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);

        if (diffMins < 1) return 'Ahora';
        if (diffMins < 60) return `Hace ${diffMins}m`;
        if (diffMins < 1440) return `Hace ${Math.floor(diffMins / 60)}h`;
        return date.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={COLORS.primary} />
                    <Text style={styles.loadingText}>Cargando estadísticas...</Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

            <ScrollView
                contentContainerStyle={styles.scrollContent}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} />
                }
            >
                {/* Header */}
                <View style={styles.header}>
                    <View>
                        <Text style={styles.greeting}>¡Hola, {user?.name || 'Admin'}!</Text>
                        <Text style={styles.subtitle}>Panel de Administración</Text>
                    </View>
                    <TouchableOpacity onPress={onRefresh} style={styles.refreshButton}>
                        <Ionicons name="refresh-outline" size={22} color={COLORS.primary} />
                    </TouchableOpacity>
                </View>

                {/* Today's Summary */}
                <View style={styles.todayCard}>
                    <View style={styles.todayHeader}>
                        <Ionicons name="today-outline" size={20} color="#fff" />
                        <Text style={styles.todayTitle}>Hoy</Text>
                    </View>
                    <View style={styles.todayStats}>
                        <View style={styles.todayStat}>
                            <Text style={styles.todayValue}>{stats.todayOrders}</Text>
                            <Text style={styles.todayLabel}>Pedidos</Text>
                        </View>
                        <View style={styles.todayDivider} />
                        <View style={styles.todayStat}>
                            <Text style={styles.todayValue}>${stats.todayRevenue.toFixed(0)}</Text>
                            <Text style={styles.todayLabel}>Ingresos</Text>
                        </View>
                    </View>
                </View>

                {/* Main Stats Grid */}
                <View style={styles.statsGrid}>
                    <View style={[styles.statCard, { backgroundColor: '#EEF2FF' }]}>
                        <View style={[styles.statIcon, { backgroundColor: '#4F46E5' }]}>
                            <Ionicons name="receipt-outline" size={22} color="#fff" />
                        </View>
                        <Text style={[styles.statValue, { color: '#4F46E5' }]}>{stats.totalOrders}</Text>
                        <Text style={styles.statLabel}>Total Órdenes</Text>
                    </View>

                    <View style={[styles.statCard, { backgroundColor: '#ECFDF5' }]}>
                        <View style={[styles.statIcon, { backgroundColor: '#059669' }]}>
                            <Ionicons name="cash-outline" size={22} color="#fff" />
                        </View>
                        <Text style={[styles.statValue, { color: '#059669' }]}>${stats.totalRevenue.toFixed(0)}</Text>
                        <Text style={styles.statLabel}>Ingresos</Text>
                    </View>

                    <View style={[styles.statCard, { backgroundColor: '#FEF3C7' }]}>
                        <View style={[styles.statIcon, { backgroundColor: '#D97706' }]}>
                            <Ionicons name="people-outline" size={22} color="#fff" />
                        </View>
                        <Text style={[styles.statValue, { color: '#D97706' }]}>{stats.totalUsers}</Text>
                        <Text style={styles.statLabel}>Usuarios</Text>
                    </View>

                    <View style={[styles.statCard, { backgroundColor: '#FCE7F3' }]}>
                        <View style={[styles.statIcon, { backgroundColor: '#DB2777' }]}>
                            <Ionicons name="restaurant-outline" size={22} color="#fff" />
                        </View>
                        <Text style={[styles.statValue, { color: '#DB2777' }]}>{stats.totalRestaurants}</Text>
                        <Text style={styles.statLabel}>Restaurantes</Text>
                    </View>
                </View>

                {/* Orders by Status */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Ionicons name="pie-chart-outline" size={20} color={COLORS.text} />
                        <Text style={styles.sectionTitle}>Órdenes por Estado</Text>
                    </View>
                    <View style={styles.statusGrid}>
                        {Object.entries(STATUS_CONFIG).map(([key, config]) => {
                            const count = stats.ordersByStatus[key] || 0;
                            return (
                                <View key={key} style={styles.statusItem}>
                                    <View style={[styles.statusBadge, { backgroundColor: config.color }]}>
                                        <Ionicons name={config.icon} size={18} color="#fff" />
                                        <Text style={styles.statusCount}>{count}</Text>
                                    </View>
                                    <Text style={styles.statusLabel}>{config.label}</Text>
                                </View>
                            );
                        })}
                    </View>
                </View>

                {/* Recent Orders */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Ionicons name="time-outline" size={20} color={COLORS.text} />
                        <Text style={styles.sectionTitle}>Órdenes Recientes</Text>
                        <TouchableOpacity
                            onPress={() => navigation?.navigate?.('AdminOrders')}
                            style={styles.viewAllButton}
                        >
                            <Text style={styles.viewAllText}>Ver todas</Text>
                            <Ionicons name="chevron-forward" size={16} color={COLORS.primary} />
                        </TouchableOpacity>
                    </View>

                    {stats.recentOrders.length === 0 ? (
                        <View style={styles.emptyContainer}>
                            <Ionicons name="receipt-outline" size={48} color={COLORS.textLight} />
                            <Text style={styles.emptyText}>No hay órdenes recientes</Text>
                        </View>
                    ) : (
                        stats.recentOrders.map((order, index) => {
                            const status = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending;
                            const customer = order.customer || {};
                            return (
                                <TouchableOpacity
                                    key={order._id || order.id || index}
                                    style={styles.orderItem}
                                    onPress={() => navigation?.navigate?.('OrderDetail', { orderId: order._id || order.id })}
                                >
                                    <View style={styles.orderLeft}>
                                        <View style={[styles.orderAvatar, { backgroundColor: status.color + '20' }]}>
                                            <Ionicons name={status.icon} size={18} color={status.color} />
                                        </View>
                                        <View style={styles.orderInfo}>
                                            <Text style={styles.orderNumber}>
                                                #{(order.orderNumber || order._id || '').slice(-6)}
                                            </Text>
                                            <Text style={styles.orderCustomer}>
                                                {customer.name || 'Cliente'} · {formatTime(order.createdAt)}
                                            </Text>
                                        </View>
                                    </View>
                                    <View style={styles.orderRight}>
                                        <Text style={styles.orderTotal}>${(order.total || 0).toFixed(0)}</Text>
                                        <View style={[styles.orderStatusBadge, { backgroundColor: status.color }]}>
                                            <Text style={styles.orderStatusText}>{status.label}</Text>
                                        </View>
                                    </View>
                                </TouchableOpacity>
                            );
                        })
                    )}
                </View>

                {/* Quick Stats */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Ionicons name="analytics-outline" size={20} color={COLORS.text} />
                        <Text style={styles.sectionTitle}>Resumen</Text>
                    </View>
                    <View style={styles.quickStats}>
                        <View style={styles.quickStatItem}>
                            <View style={[styles.quickStatIcon, { backgroundColor: '#DBEAFE' }]}>
                                <Ionicons name="trending-up-outline" size={20} color="#2563EB" />
                            </View>
                            <Text style={styles.quickStatValue}>
                                ${stats.totalOrders > 0 ? (stats.totalRevenue / stats.totalOrders).toFixed(0) : '0'}
                            </Text>
                            <Text style={styles.quickStatLabel}>Ticket Promedio</Text>
                        </View>
                        <View style={styles.quickStatItem}>
                            <View style={[styles.quickStatIcon, { backgroundColor: '#D1FAE5' }]}>
                                <Ionicons name="checkmark-done-outline" size={20} color="#059669" />
                            </View>
                            <Text style={styles.quickStatValue}>{stats.ordersByStatus.delivered || 0}</Text>
                            <Text style={styles.quickStatLabel}>Entregados</Text>
                        </View>
                        <View style={styles.quickStatItem}>
                            <View style={[styles.quickStatIcon, { backgroundColor: '#FEF3C7' }]}>
                                <Ionicons name="hourglass-outline" size={20} color="#D97706" />
                            </View>
                            <Text style={styles.quickStatValue}>
                                {(stats.ordersByStatus.pending || 0) + (stats.ordersByStatus.confirmed || 0) + (stats.ordersByStatus.preparing || 0)}
                            </Text>
                            <Text style={styles.quickStatLabel}>En Proceso</Text>
                        </View>
                    </View>
                </View>

                {/* Quick Actions */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Ionicons name="flash-outline" size={20} color={COLORS.text} />
                        <Text style={styles.sectionTitle}>Acciones Rápidas</Text>
                    </View>
                    <View style={styles.actionsGrid}>
                        <TouchableOpacity
                            style={styles.actionButton}
                            onPress={() => navigation?.navigate?.('AdminOrders')}
                        >
                            <Ionicons name="receipt-outline" size={24} color={COLORS.primary} />
                            <Text style={styles.actionText}>Ver Órdenes</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={styles.actionButton}
                            onPress={() => navigation?.navigate?.('AdminUsers')}
                        >
                            <Ionicons name="people-outline" size={24} color={COLORS.primary} />
                            <Text style={styles.actionText}>Usuarios</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={styles.actionButton}
                            onPress={() => navigation?.navigate?.('AdminRestaurants')}
                        >
                            <Ionicons name="restaurant-outline" size={24} color={COLORS.primary} />
                            <Text style={styles.actionText}>Restaurantes</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    loadingText: { marginTop: 12, fontSize: 16, color: COLORS.textSecondary },
    scrollContent: { padding: 20, paddingBottom: 100 },

    // Header
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    greeting: { fontSize: 26, fontWeight: '700', color: COLORS.text },
    subtitle: { fontSize: 14, color: COLORS.textSecondary, marginTop: 2 },
    refreshButton: { padding: 12, backgroundColor: COLORS.white, borderRadius: 14 },

    // Today Card
    todayCard: {
        backgroundColor: COLORS.primary,
        borderRadius: 20,
        padding: 20,
        marginBottom: 20,
    },
    todayHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
    todayTitle: { fontSize: 16, fontWeight: '600', color: '#fff' },
    todayStats: { flexDirection: 'row', alignItems: 'center' },
    todayStat: { flex: 1, alignItems: 'center' },
    todayValue: { fontSize: 28, fontWeight: '700', color: '#fff' },
    todayLabel: { fontSize: 13, color: '#fff', opacity: 0.8, marginTop: 4 },
    todayDivider: { width: 1, height: 40, backgroundColor: '#fff', opacity: 0.3 },

    // Stats Grid
    statsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 20 },
    statCard: {
        width: (width - 52) / 2,
        padding: 16,
        borderRadius: 16,
        marginBottom: 12,
        alignItems: 'center',
    },
    statIcon: { width: 44, height: 44, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
    statValue: { fontSize: 22, fontWeight: '700' },
    statLabel: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '500', marginTop: 4 },

    // Section
    section: {
        backgroundColor: COLORS.white,
        borderRadius: 20,
        padding: 20,
        marginBottom: 16,
        shadowColor: COLORS.shadow,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
        elevation: 3,
    },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
    sectionTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text, flex: 1 },
    viewAllButton: { flexDirection: 'row', alignItems: 'center' },
    viewAllText: { fontSize: 14, color: COLORS.primary, fontWeight: '600' },

    // Status Grid
    statusGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
    statusItem: { alignItems: 'center', minWidth: 70 },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 12,
        gap: 6,
        marginBottom: 6,
    },
    statusCount: { color: '#fff', fontSize: 14, fontWeight: '700' },
    statusLabel: { fontSize: 10, color: COLORS.textSecondary, textAlign: 'center' },

    // Empty
    emptyContainer: { alignItems: 'center', paddingVertical: 30 },
    emptyText: { fontSize: 14, color: COLORS.textLight, marginTop: 10 },

    // Order Item
    orderItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: COLORS.background,
        borderRadius: 14,
        padding: 14,
        marginBottom: 10,
    },
    orderLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
    orderAvatar: { width: 42, height: 42, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
    orderInfo: { marginLeft: 12, flex: 1 },
    orderNumber: { fontSize: 14, fontWeight: '700', color: COLORS.text },
    orderCustomer: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
    orderRight: { alignItems: 'flex-end' },
    orderTotal: { fontSize: 16, fontWeight: '700', color: COLORS.primary },
    orderStatusBadge: { marginTop: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
    orderStatusText: { color: '#fff', fontSize: 10, fontWeight: '600' },

    // Quick Stats
    quickStats: { flexDirection: 'row', justifyContent: 'space-around' },
    quickStatItem: { alignItems: 'center', flex: 1 },
    quickStatIcon: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
    quickStatValue: { fontSize: 20, fontWeight: '700', color: COLORS.text },
    quickStatLabel: { fontSize: 11, color: COLORS.textSecondary, textAlign: 'center', marginTop: 4 },

    // Actions
    actionsGrid: { flexDirection: 'row', gap: 12 },
    actionButton: {
        flex: 1,
        alignItems: 'center',
        padding: 16,
        backgroundColor: COLORS.primary + '10',
        borderRadius: 14,
    },
    actionText: { fontSize: 12, fontWeight: '600', color: COLORS.primary, marginTop: 8 },
});

export default AdminDashboardScreen;
