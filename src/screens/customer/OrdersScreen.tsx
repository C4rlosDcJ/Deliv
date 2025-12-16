import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { orderService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import COLORS from '../../theme/colors';

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: keyof typeof Ionicons.glyphMap }> = {
  pending: { label: 'Pendiente', color: '#F59E0B', icon: 'time-outline' },
  confirmed: { label: 'Confirmado', color: '#3B82F6', icon: 'checkmark-circle-outline' },
  preparing: { label: 'Preparando', color: '#8B5CF6', icon: 'flame-outline' },
  ready: { label: 'Listo', color: '#10B981', icon: 'bag-check-outline' },
  on_delivery: { label: 'En camino', color: '#06B6D4', icon: 'bicycle-outline' },
  delivering_confirmation: { label: 'Por confirmar', color: '#F59E0B', icon: 'alert-circle-outline' },
  delivered: { label: 'Entregado', color: '#22C55E', icon: 'home-outline' },
  cancelled: { label: 'Cancelado', color: '#EF4444', icon: 'close-circle-outline' },
};

export const OrdersScreen = ({ navigation }: any) => {
  const { user } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [stats, setStats] = useState({ active: 0, completed: 0, total: 0 });

  const loadOrders = async () => {
    try {
      const result = await orderService.getAll();
      if (result.success) {
        let allOrders = result.data || [];

        // Filter by customer
        if (user) {
          allOrders = allOrders.filter((o: any) =>
            o.customerId === user.id || o.customerId === user._id ||
            o.customerId?._id === user.id || o.customerId?._id === user._id
          );
        }

        // Sort by date desc
        allOrders.sort((a: any, b: any) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );

        // Calculate stats
        const active = allOrders.filter((o: any) =>
          ['pending', 'confirmed', 'preparing', 'ready', 'on_delivery', 'delivering_confirmation'].includes(o.status)
        ).length;
        const completed = allOrders.filter((o: any) => o.status === 'delivered').length;

        setStats({ active, completed, total: allOrders.length });
        setOrders(allOrders);
      }
    } catch (error) {
      console.error('Error loading orders:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  useEffect(() => {
    let pollId: any = null;
    const onFocus = () => {
      loadOrders();
      pollId = setInterval(loadOrders, 10000);
    };
    const onBlur = () => {
      if (pollId) clearInterval(pollId);
    };

    const unsubscribeFocus = navigation.addListener('focus', onFocus);
    const unsubscribeBlur = navigation.addListener('blur', onBlur);

    return () => {
      unsubscribeFocus();
      unsubscribeBlur();
      if (pollId) clearInterval(pollId);
    };
  }, [navigation]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadOrders();
  }, []);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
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
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `Hace ${diffHours}h`;
    return formatDate(dateString);
  };

  const filteredOrders = statusFilter
    ? orders.filter((o) => o.status === statusFilter)
    : orders;

  const getItemsPreview = (items: any[]) => {
    if (!items || items.length === 0) return 'Sin productos';
    const names = items.slice(0, 2).map((i) => i.name || i.dish?.name || 'Producto');
    if (items.length > 2) {
      return `${names.join(', ')} +${items.length - 2} más`;
    }
    return names.join(', ');
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Cargando pedidos...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Mis Pedidos</Text>
        <TouchableOpacity onPress={onRefresh} style={styles.refreshButton}>
          <Ionicons name="refresh-outline" size={22} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {/* Stats */}
      <View style={styles.statsContainer}>
        <View style={[styles.statCard, { backgroundColor: '#DBEAFE' }]}>
          <Ionicons name="time-outline" size={22} color="#2563EB" />
          <Text style={[styles.statValue, { color: '#2563EB' }]}>{stats.active}</Text>
          <Text style={styles.statLabel}>Activos</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: '#D1FAE5' }]}>
          <Ionicons name="checkmark-circle-outline" size={22} color="#059669" />
          <Text style={[styles.statValue, { color: '#059669' }]}>{stats.completed}</Text>
          <Text style={styles.statLabel}>Entregados</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: '#F3E8FF' }]}>
          <Ionicons name="receipt-outline" size={22} color="#7C3AED" />
          <Text style={[styles.statValue, { color: '#7C3AED' }]}>{stats.total}</Text>
          <Text style={styles.statLabel}>Total</Text>
        </View>
      </View>

      {/* Filters */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterContainer}>
        <TouchableOpacity
          style={[styles.filterChip, !statusFilter && styles.filterChipActive]}
          onPress={() => setStatusFilter(null)}
        >
          <Text style={[styles.filterText, !statusFilter && styles.filterTextActive]}>Todos</Text>
        </TouchableOpacity>
        {Object.entries(STATUS_CONFIG).map(([key, config]) => {
          const count = orders.filter((o) => o.status === key).length;
          if (count === 0) return null;
          return (
            <TouchableOpacity
              key={key}
              style={[styles.filterChip, statusFilter === key && styles.filterChipActive]}
              onPress={() => setStatusFilter(key)}
            >
              <Ionicons
                name={config.icon}
                size={14}
                color={statusFilter === key ? '#fff' : COLORS.textSecondary}
              />
              <Text style={[styles.filterText, statusFilter === key && styles.filterTextActive]}>
                {config.label} ({count})
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} />
        }
      >
        {orders.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyCircle}>
              <Ionicons name="receipt-outline" size={48} color={COLORS.textLight} />
            </View>
            <Text style={styles.emptyTitle}>No tienes pedidos aún</Text>
            <Text style={styles.emptyText}>
              ¡Explora el menú y pide algo delicioso!
            </Text>
            <TouchableOpacity style={styles.exploreButton} onPress={() => navigation.navigate('Home')}>
              <Ionicons name="restaurant-outline" size={18} color="#fff" />
              <Text style={styles.exploreButtonText}>Ir al Menú</Text>
            </TouchableOpacity>
          </View>
        ) : filteredOrders.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="filter-outline" size={48} color={COLORS.textLight} />
            <Text style={styles.emptyTitle}>Sin resultados</Text>
            <Text style={styles.emptyText}>No hay pedidos con este estado</Text>
            <TouchableOpacity style={styles.exploreButton} onPress={() => setStatusFilter(null)}>
              <Text style={styles.exploreButtonText}>Ver todos</Text>
            </TouchableOpacity>
          </View>
        ) : (
          filteredOrders.map((order) => {
            const status = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending;
            const isActive = ['pending', 'confirmed', 'preparing', 'ready', 'on_delivery', 'delivering_confirmation'].includes(order.status);
            const itemCount = (order.items || []).reduce((sum: number, i: any) => sum + (i.quantity || 1), 0);

            return (
              <TouchableOpacity
                key={order._id || order.id}
                style={[styles.orderCard, isActive && styles.orderCardActive]}
                activeOpacity={0.7}
                onPress={() => navigation.navigate('OrderDetail', { orderId: order._id || order.id })}
              >
                {/* Header */}
                <View style={styles.cardHeader}>
                  <View style={styles.orderInfo}>
                    <Text style={styles.orderNumber}>
                      {order.orderNumber || `#${(order._id || order.id || '').slice(-6)}`}
                    </Text>
                    <Text style={styles.orderTime}>{getTimeSince(order.createdAt)}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: status.color }]}>
                    <Ionicons name={status.icon} size={12} color="#fff" />
                    <Text style={styles.statusText}>{status.label}</Text>
                  </View>
                </View>

                {/* Restaurant */}
                <View style={styles.restaurantRow}>
                  <Ionicons name="restaurant-outline" size={16} color={COLORS.textSecondary} />
                  <Text style={styles.restaurantName} numberOfLines={1}>
                    {order.restaurant?.name || 'Restaurante'}
                  </Text>
                </View>

                {/* Items */}
                <View style={styles.itemsRow}>
                  <Ionicons name="cart-outline" size={16} color={COLORS.textSecondary} />
                  <Text style={styles.itemsText} numberOfLines={1}>
                    {itemCount} {itemCount === 1 ? 'producto' : 'productos'} · {getItemsPreview(order.items)}
                  </Text>
                </View>

                {/* Footer */}
                <View style={styles.cardFooter}>
                  <View style={styles.totalContainer}>
                    <Text style={styles.totalLabel}>Total</Text>
                    <Text style={styles.totalAmount}>${(order.total || 0).toFixed(2)}</Text>
                  </View>

                  <View style={styles.actionsContainer}>
                    {['preparing', 'ready', 'on_delivery'].includes(order.status) && (
                      <TouchableOpacity
                        style={styles.trackButton}
                        onPress={() => navigation.navigate('OrderTracking', { orderId: order._id || order.id })}
                      >
                        <Ionicons name="location-outline" size={16} color="#fff" />
                        <Text style={styles.trackButtonText}>Rastrear</Text>
                      </TouchableOpacity>
                    )}
                    {order.status === 'delivering_confirmation' && (
                      <TouchableOpacity
                        style={styles.confirmButton}
                        onPress={() => navigation.navigate('OrderDetail', { orderId: order._id || order.id })}
                      >
                        <Ionicons name="checkmark-outline" size={16} color="#fff" />
                        <Text style={styles.confirmButtonText}>Confirmar</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity style={styles.detailButton}>
                      <Ionicons name="chevron-forward" size={20} color={COLORS.primary} />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Alert Banner */}
                {order.status === 'delivering_confirmation' && (
                  <View style={styles.alertBanner}>
                    <Ionicons name="alert-circle" size={18} color="#92400E" />
                    <Text style={styles.alertText}>
                      El repartidor confirmó la entrega. Por favor confirma que recibiste tu pedido.
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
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
    fontSize: 26,
    fontWeight: '700',
    color: COLORS.text,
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
    fontSize: 22,
    fontWeight: '700',
    marginTop: 4,
  },
  statLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
    fontWeight: '500',
  },

  // Filter
  filterContainer: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    maxHeight: 55,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: COLORS.white,
    borderRadius: 20,
    marginRight: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
  },
  filterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  filterTextActive: {
    color: '#fff',
  },

  // Scroll
  scrollContent: {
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
  orderCardActive: {
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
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
  restaurantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  restaurantName: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    flex: 1,
  },
  itemsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  itemsText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    flex: 1,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  totalContainer: {},
  totalLabel: {
    fontSize: 12,
    color: COLORS.textLight,
  },
  totalAmount: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.primary,
  },
  actionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  trackButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#06B6D4',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 4,
  },
  trackButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  confirmButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#22C55E',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 4,
  },
  confirmButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  detailButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Alert Banner
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
    padding: 12,
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#F59E0B',
  },
  alertText: {
    fontSize: 12,
    color: '#92400E',
    flex: 1,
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
    marginBottom: 24,
    paddingHorizontal: 40,
  },
  exploreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  exploreButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});