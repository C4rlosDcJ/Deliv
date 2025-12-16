import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Modal,
  ScrollView,
  Alert,
  RefreshControl,
  Dimensions,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { orderService, adminService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import COLORS from '../../theme/colors';

const { width } = Dimensions.get('window');

const STATUS_COLORS: Record<string, string> = {
  pending: '#F59E0B',
  confirmed: '#3B82F6',
  preparing: '#8B5CF6',
  ready: '#10B981',
  on_delivery: '#06B6D4',
  delivered: '#22C55E',
  cancelled: '#EF4444',
};

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pendiente',
  confirmed: 'Confirmado',
  preparing: 'Preparando',
  ready: 'Listo',
  on_delivery: 'En Camino',
  delivered: 'Entregado',
  cancelled: 'Cancelado',
};

const STATUS_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  pending: 'time-outline',
  confirmed: 'checkmark-circle-outline',
  preparing: 'flame-outline',
  ready: 'bag-check-outline',
  on_delivery: 'bicycle-outline',
  delivered: 'home-outline',
  cancelled: 'close-circle-outline',
};

const PAYMENT_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  cash: 'cash-outline',
  card: 'card-outline',
  transfer: 'swap-horizontal-outline',
};

const PAYMENT_LABELS: Record<string, string> = {
  cash: 'Efectivo',
  card: 'Tarjeta',
  transfer: 'Transferencia',
};

const ALLOWED_STATUSES = ['confirmed', 'preparing', 'ready', 'cancelled'];

const AdminOrdersScreen = () => {
  const { user } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState<any>(null);
  const [updating, setUpdating] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string | null>(null);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    preparing: 0,
    ready: 0,
    todayRevenue: 0,
  });

  const fetchOrders = useCallback(async () => {
    try {
      // Only fetch users if admin (restaurant_owner doesn't have access to /admin/users)
      const usersMap: Record<string, any> = {};
      if (user?.role === 'admin') {
        const usersRes = await adminService.getUsers();
        if (usersRes.success && usersRes.data) {
          usersRes.data.forEach((u: any) => {
            usersMap[u._id || u.id] = u;
          });
          setAllUsers(usersRes.data);
        }
      }

      const res = await orderService.getAll();
      if (res.success) {
        let allOrders = res.data || [];

        // Enrich orders with customer data if we have users
        allOrders = allOrders.map((o: any) => {
          const customerId = o.customerId?._id || o.customerId;
          const customerData = usersMap[customerId];
          return {
            ...o,
            customer: o.customer || customerData || { name: 'Cliente', email: '', phone: '' },
          };
        });

        // Filter by restaurant if user is a restaurant owner
        if (user?.role === 'restaurant_owner') {
          // The backend already filters by restaurant for restaurant_owner
          // Just keep all orders returned
        } else if (user?.restaurantId) {
          allOrders = allOrders.filter((o: any) =>
            o.restaurantId === user.restaurantId ||
            o.restaurant?._id === user.restaurantId
          );
        }

        // Sort by date descending
        allOrders.sort((a: any, b: any) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );

        // Calculate stats
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const todayOrders = allOrders.filter((o: any) =>
          new Date(o.createdAt) >= today
        );

        setStats({
          total: allOrders.length,
          pending: allOrders.filter((o: any) => o.status === 'pending').length,
          preparing: allOrders.filter((o: any) => o.status === 'preparing').length,
          ready: allOrders.filter((o: any) => o.status === 'ready').length,
          todayRevenue: todayOrders.reduce((sum: number, o: any) => sum + (o.total || 0), 0),
        });

        setOrders(allOrders);
      } else {
        setOrders([]);
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
      setOrders([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.restaurantId]);

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 30000);
    return () => clearInterval(interval);
  }, [fetchOrders]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchOrders();
  };

  const handleUpdateStatus = async (newStatus: string) => {
    if (!selected) return;

    setUpdating(true);
    const res = await orderService.updateStatus(selected._id || selected.id, newStatus);
    setUpdating(false);

    if (res.success) {
      Alert.alert('Éxito', `Estado actualizado a "${STATUS_LABELS[newStatus]}"`);
      setSelected(null);
      fetchOrders();
    } else {
      Alert.alert('Error', res.error || 'No se pudo actualizar el estado');
    }
  };

  const filteredOrders = filterStatus
    ? orders.filter((o) => o.status === filterStatus)
    : orders;

  const formatDate = (date: string) => {
    const d = new Date(date);
    return d.toLocaleDateString('es-MX', {
      day: 'numeric',
      month: 'short',
    });
  };

  const formatTime = (date: string) => {
    const d = new Date(date);
    return d.toLocaleTimeString('es-MX', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getTimeSinceOrder = (date: string) => {
    const now = new Date();
    const orderTime = new Date(date);
    const diffMs = now.getTime() - orderTime.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'Hace un momento';
    if (diffMins < 60) return `Hace ${diffMins} min`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `Hace ${diffHours}h`;
    return formatDate(date);
  };

  if (!user || (user.role !== 'admin' && user.role !== 'restaurant_admin' && user.role !== 'restaurant_owner')) {
    return (
      <View style={styles.center}>
        <Ionicons name="lock-closed-outline" size={64} color={COLORS.textLight} />
        <Text style={styles.title}>Acceso Restringido</Text>
        <Text style={styles.subtitle}>Solo administradores pueden acceder</Text>
      </View>
    );
  }

  const renderOrderItem = ({ item }: any) => {
    const isUrgent = item.status === 'pending' || item.status === 'confirmed';
    const itemCount = (item.items || []).reduce((sum: number, i: any) => sum + (i.quantity || 1), 0);

    return (
      <TouchableOpacity
        style={[styles.orderCard, isUrgent && styles.orderCardUrgent]}
        onPress={() => setSelected(item)}
        activeOpacity={0.7}
      >
        {/* Header */}
        <View style={styles.orderHeader}>
          <View style={styles.orderNumberContainer}>
            <Text style={styles.orderNumber}>
              {item.orderNumber || `#${(item._id || item.id || '').slice(-6)}`}
            </Text>
            <Text style={styles.orderTime}>{getTimeSinceOrder(item.createdAt)}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[item.status] || '#ccc' }]}>
            <Ionicons name={STATUS_ICONS[item.status] || 'ellipse-outline'} size={14} color="#fff" />
            <Text style={styles.statusText}>{STATUS_LABELS[item.status] || item.status}</Text>
          </View>
        </View>

        {/* Customer Info */}
        <View style={styles.customerSection}>
          <View style={styles.customerAvatar}>
            <Ionicons name="person-outline" size={20} color={COLORS.primary} />
          </View>
          <View style={styles.customerInfo}>
            <Text style={styles.customerName}>{item.customer?.name || 'Cliente'}</Text>
            <Text style={styles.customerPhone}>{item.customer?.phone || item.deliveryAddress?.phoneContact || 'Sin teléfono'}</Text>
          </View>
        </View>

        {/* Items Preview */}
        <View style={styles.itemsPreview}>
          <View style={styles.itemsRow}>
            <Ionicons name="cart-outline" size={16} color={COLORS.textSecondary} />
            <Text style={styles.itemsCount}>{itemCount} {itemCount === 1 ? 'item' : 'items'}</Text>
          </View>
          <Text style={styles.itemsList} numberOfLines={1}>
            {(item.items || []).map((i: any) => `${i.quantity}x ${i.name || i.dishName}`).join(', ')}
          </Text>
        </View>

        {/* Footer */}
        <View style={styles.orderFooter}>
          <View style={styles.paymentInfo}>
            <Ionicons name={PAYMENT_ICONS[item.paymentMethod] || 'cash-outline'} size={16} color={COLORS.textSecondary} />
            <Text style={styles.paymentMethod}>{PAYMENT_LABELS[item.paymentMethod] || 'Efectivo'}</Text>
          </View>
          <Text style={styles.orderTotal}>${(item.total || 0).toFixed(2)}</Text>
        </View>

        {/* Address Preview */}
        <View style={styles.addressPreview}>
          <Ionicons name="location-outline" size={14} color={COLORS.textSecondary} />
          <Text style={styles.addressText} numberOfLines={1}>
            {item.deliveryAddress?.street || item.deliveryAddress?.label || 'Dirección no disponible'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Órdenes</Text>
          <Text style={styles.headerSubtitle}>Gestiona tus pedidos</Text>
        </View>
        <TouchableOpacity onPress={onRefresh} style={styles.refreshButton}>
          <Ionicons name="refresh-outline" size={22} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {/* Stats Cards */}
      <View style={styles.statsContainer}>
        <View style={[styles.statCard, { backgroundColor: '#FEF3C7' }]}>
          <Ionicons name="time-outline" size={20} color="#D97706" />
          <Text style={[styles.statValue, { color: '#D97706' }]}>{stats.pending}</Text>
          <Text style={styles.statLabel}>Pendientes</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: '#E0E7FF' }]}>
          <Ionicons name="flame-outline" size={20} color="#4F46E5" />
          <Text style={[styles.statValue, { color: '#4F46E5' }]}>{stats.preparing}</Text>
          <Text style={styles.statLabel}>Preparando</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: '#D1FAE5' }]}>
          <Ionicons name="bag-check-outline" size={20} color="#059669" />
          <Text style={[styles.statValue, { color: '#059669' }]}>{stats.ready}</Text>
          <Text style={styles.statLabel}>Listos</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: '#FCE7F3' }]}>
          <Ionicons name="wallet-outline" size={20} color="#DB2777" />
          <Text style={[styles.statValue, { color: '#DB2777' }]}>${stats.todayRevenue.toFixed(0)}</Text>
          <Text style={styles.statLabel}>Hoy</Text>
        </View>
      </View>

      {/* Filter Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterContainer}>
        <TouchableOpacity
          style={[styles.filterChip, !filterStatus && styles.filterChipActive]}
          onPress={() => setFilterStatus(null)}
        >
          <Text style={[styles.filterText, !filterStatus && styles.filterTextActive]}>
            Todos ({orders.length})
          </Text>
        </TouchableOpacity>
        {['pending', 'confirmed', 'preparing', 'ready', 'on_delivery', 'delivered'].map((status) => {
          const count = orders.filter((o) => o.status === status).length;
          if (count === 0) return null;
          return (
            <TouchableOpacity
              key={status}
              style={[styles.filterChip, filterStatus === status && styles.filterChipActive]}
              onPress={() => setFilterStatus(status)}
            >
              <Ionicons
                name={STATUS_ICONS[status]}
                size={14}
                color={filterStatus === status ? '#fff' : COLORS.textSecondary}
              />
              <Text style={[styles.filterText, filterStatus === status && styles.filterTextActive]}>
                {STATUS_LABELS[status]} ({count})
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Orders List */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Cargando órdenes...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredOrders}
          keyExtractor={(item) => item._id || item.id}
          renderItem={renderOrderItem}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="receipt-outline" size={64} color={COLORS.textLight} />
              <Text style={styles.emptyTitle}>No hay órdenes</Text>
              <Text style={styles.emptySubtitle}>
                {filterStatus ? 'No hay órdenes con este estado' : 'Las nuevas órdenes aparecerán aquí'}
              </Text>
            </View>
          }
        />
      )}

      {/* Order Detail Modal */}
      <Modal visible={!!selected} animationType="slide" onRequestClose={() => setSelected(null)}>
        <SafeAreaView style={styles.modalContainer}>
          <ScrollView contentContainerStyle={styles.modalContent}>
            {selected && (
              <>
                {/* Modal Header */}
                <View style={styles.modalHeader}>
                  <TouchableOpacity onPress={() => setSelected(null)} style={styles.closeButton}>
                    <Ionicons name="arrow-back" size={24} color={COLORS.text} />
                    <Text style={styles.closeButtonText}>Volver</Text>
                  </TouchableOpacity>
                  <View style={[styles.statusBadgeLarge, { backgroundColor: STATUS_COLORS[selected.status] }]}>
                    <Ionicons name={STATUS_ICONS[selected.status]} size={18} color="#fff" />
                    <Text style={styles.statusTextLarge}>{STATUS_LABELS[selected.status]}</Text>
                  </View>
                </View>

                {/* Order Info */}
                <View style={styles.orderInfoCard}>
                  <Text style={styles.modalOrderNumber}>
                    {selected.orderNumber || `#${(selected._id || '').slice(-6)}`}
                  </Text>
                  <View style={styles.orderDateRow}>
                    <Ionicons name="calendar-outline" size={16} color={COLORS.textSecondary} />
                    <Text style={styles.modalOrderDate}>{formatDate(selected.createdAt)}</Text>
                    <Ionicons name="time-outline" size={16} color={COLORS.textSecondary} style={{ marginLeft: 12 }} />
                    <Text style={styles.modalOrderDate}>{formatTime(selected.createdAt)}</Text>
                  </View>
                </View>

                {/* Customer Section */}
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <Ionicons name="person-outline" size={20} color={COLORS.text} />
                    <Text style={styles.sectionTitle}>Cliente</Text>
                  </View>
                  <View style={styles.customerCard}>
                    <View style={styles.customerAvatarLarge}>
                      <Ionicons name="person" size={28} color={COLORS.primary} />
                    </View>
                    <View style={styles.customerDetails}>
                      <Text style={styles.customerNameLarge}>{selected.customer?.name || 'Cliente'}</Text>
                      <View style={styles.contactRow}>
                        <Ionicons name="mail-outline" size={14} color={COLORS.textSecondary} />
                        <Text style={styles.customerContact}>{selected.customer?.email || 'Sin email'}</Text>
                      </View>
                      <View style={styles.contactRow}>
                        <Ionicons name="call-outline" size={14} color={COLORS.textSecondary} />
                        <Text style={styles.customerContact}>{selected.customer?.phone || selected.deliveryAddress?.phoneContact || 'Sin teléfono'}</Text>
                      </View>
                    </View>
                  </View>
                </View>

                {/* Delivery Address */}
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <Ionicons name="location-outline" size={20} color={COLORS.text} />
                    <Text style={styles.sectionTitle}>Dirección de Entrega</Text>
                  </View>
                  <View style={styles.addressCard}>
                    <Text style={styles.addressLabel}>{selected.deliveryAddress?.label || 'Dirección'}</Text>
                    <Text style={styles.addressFull}>
                      {selected.deliveryAddress?.street}
                      {selected.deliveryAddress?.exteriorNumber ? ` #${selected.deliveryAddress.exteriorNumber}` : ''}
                    </Text>
                    {selected.deliveryAddress?.neighborhood && (
                      <Text style={styles.addressNeighborhood}>Col. {selected.deliveryAddress.neighborhood}</Text>
                    )}
                    {selected.deliveryAddress?.references && (
                      <View style={styles.referencesRow}>
                        <Ionicons name="information-circle-outline" size={14} color={COLORS.textSecondary} />
                        <Text style={styles.addressReferences}>{selected.deliveryAddress.references}</Text>
                      </View>
                    )}
                  </View>
                </View>

                {/* Items */}
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <Ionicons name="cart-outline" size={20} color={COLORS.text} />
                    <Text style={styles.sectionTitle}>Productos ({selected.items?.length || 0})</Text>
                  </View>
                  {(selected.items || []).map((item: any, idx: number) => (
                    <View key={idx} style={styles.itemCard}>
                      <View style={styles.itemQuantityBadge}>
                        <Text style={styles.itemQuantityText}>{item.quantity}x</Text>
                      </View>
                      <View style={styles.itemDetails}>
                        <Text style={styles.itemName}>{item.name || item.dishName}</Text>
                        {item.specialInstructions && (
                          <Text style={styles.itemNote}>{item.specialInstructions}</Text>
                        )}
                      </View>
                      <Text style={styles.itemPrice}>${(item.subtotal || item.price * item.quantity).toFixed(2)}</Text>
                    </View>
                  ))}
                </View>

                {/* Payment Summary */}
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <Ionicons name="wallet-outline" size={20} color={COLORS.text} />
                    <Text style={styles.sectionTitle}>Resumen de Pago</Text>
                  </View>
                  <View style={styles.paymentCard}>
                    <View style={styles.paymentRow}>
                      <Text style={styles.paymentLabel}>Subtotal</Text>
                      <Text style={styles.paymentValue}>${(selected.subtotal || 0).toFixed(2)}</Text>
                    </View>
                    <View style={styles.paymentRow}>
                      <Text style={styles.paymentLabel}>Envío</Text>
                      <Text style={styles.paymentValue}>${(selected.deliveryFee || 0).toFixed(2)}</Text>
                    </View>
                    {selected.discount > 0 && (
                      <View style={styles.paymentRow}>
                        <Text style={styles.paymentLabel}>Descuento</Text>
                        <Text style={[styles.paymentValue, { color: '#10B981' }]}>-${selected.discount.toFixed(2)}</Text>
                      </View>
                    )}
                    <View style={styles.paymentRow}>
                      <Text style={styles.paymentLabel}>IVA (16%)</Text>
                      <Text style={styles.paymentValue}>${(selected.tax || 0).toFixed(2)}</Text>
                    </View>
                    {selected.tip > 0 && (
                      <View style={styles.paymentRow}>
                        <Text style={styles.paymentLabel}>Propina</Text>
                        <Text style={styles.paymentValue}>${selected.tip.toFixed(2)}</Text>
                      </View>
                    )}
                    <View style={styles.paymentDivider} />
                    <View style={styles.paymentRow}>
                      <Text style={styles.paymentTotalLabel}>Total</Text>
                      <Text style={styles.paymentTotalValue}>${(selected.total || 0).toFixed(2)}</Text>
                    </View>
                    <View style={styles.paymentMethodRow}>
                      <Text style={styles.paymentMethodLabel}>Método de Pago:</Text>
                      <View style={styles.paymentMethodValue}>
                        <Ionicons name={PAYMENT_ICONS[selected.paymentMethod] || 'cash-outline'} size={16} color={COLORS.text} />
                        <Text style={styles.paymentMethodText}>{PAYMENT_LABELS[selected.paymentMethod] || 'Efectivo'}</Text>
                      </View>
                    </View>
                  </View>
                </View>

                {/* Customer Notes */}
                {selected.customerNotes && (
                  <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                      <Ionicons name="document-text-outline" size={20} color={COLORS.text} />
                      <Text style={styles.sectionTitle}>Notas del Cliente</Text>
                    </View>
                    <View style={styles.notesCard}>
                      <Text style={styles.notesText}>{selected.customerNotes}</Text>
                    </View>
                  </View>
                )}

                {/* Status History Timeline */}
                {selected.statusHistory && selected.statusHistory.length > 0 && (
                  <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                      <Ionicons name="git-branch-outline" size={20} color={COLORS.text} />
                      <Text style={styles.sectionTitle}>Historial</Text>
                    </View>
                    <View style={styles.timelineContainer}>
                      {selected.statusHistory.map((history: any, idx: number) => (
                        <View key={idx} style={styles.timelineItem}>
                          <View style={[styles.timelineDot, { backgroundColor: STATUS_COLORS[history.status] }]}>
                            <Ionicons name={STATUS_ICONS[history.status]} size={12} color="#fff" />
                          </View>
                          {idx < selected.statusHistory.length - 1 && <View style={styles.timelineLine} />}
                          <View style={styles.timelineContent}>
                            <Text style={styles.timelineStatus}>{STATUS_LABELS[history.status]}</Text>
                            <Text style={styles.timelineTime}>
                              {new Date(history.timestamp).toLocaleString('es-MX')}
                            </Text>
                            {history.note && <Text style={styles.timelineNote}>{history.note}</Text>}
                          </View>
                        </View>
                      ))}
                    </View>
                  </View>
                )}

                {/* Action Buttons */}
                {selected.status !== 'delivered' && selected.status !== 'cancelled' && (
                  <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                      <Ionicons name="flash-outline" size={20} color={COLORS.text} />
                      <Text style={styles.sectionTitle}>Actualizar Estado</Text>
                    </View>
                    <View style={styles.actionButtonsGrid}>
                      {ALLOWED_STATUSES.map((status) => (
                        <TouchableOpacity
                          key={status}
                          style={[
                            styles.actionButton,
                            { borderColor: STATUS_COLORS[status] },
                            selected.status === status && { backgroundColor: STATUS_COLORS[status] },
                          ]}
                          onPress={() => handleUpdateStatus(status)}
                          disabled={updating}
                        >
                          <Ionicons
                            name={STATUS_ICONS[status]}
                            size={20}
                            color={selected.status === status ? '#fff' : STATUS_COLORS[status]}
                          />
                          <Text
                            style={[
                              styles.actionButtonText,
                              { color: selected.status === status ? '#fff' : STATUS_COLORS[status] },
                            ]}
                          >
                            {STATUS_LABELS[status]}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                    {updating && (
                      <ActivityIndicator style={{ marginTop: 16 }} size="small" color={COLORS.primary} />
                    )}
                  </View>
                )}
              </>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 16,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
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
    padding: 12,
    borderRadius: 16,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    marginTop: 4,
  },
  statLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
    fontWeight: '500',
  },

  // Filters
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

  // Loading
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

  // List
  listContent: {
    padding: 16,
    paddingBottom: 100,
  },

  // Order Card
  orderCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  orderCardUrgent: {
    borderLeftWidth: 4,
    borderLeftColor: '#F59E0B',
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  orderNumberContainer: {},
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
  customerSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  customerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  customerInfo: {
    flex: 1,
  },
  customerName: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  customerPhone: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  itemsPreview: {
    marginBottom: 12,
  },
  itemsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  itemsCount: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  itemsList: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  paymentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  paymentMethod: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  orderTotal: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.primary,
  },
  addressPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    padding: 10,
    borderRadius: 12,
    marginTop: 4,
    gap: 8,
  },
  addressText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    flex: 1,
  },

  // Empty State
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },

  // Modal
  modalContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  modalContent: {
    padding: 20,
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  closeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  statusBadgeLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  statusTextLarge: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  orderInfoCard: {
    backgroundColor: COLORS.white,
    padding: 20,
    borderRadius: 20,
    marginBottom: 16,
    alignItems: 'center',
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  modalOrderNumber: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
  },
  orderDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  modalOrderDate: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },

  // Sections
  section: {
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },

  // Customer Card
  customerCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  customerAvatarLarge: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: COLORS.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  customerDetails: {
    flex: 1,
  },
  customerNameLarge: {
    fontSize: 17,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 6,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  customerContact: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },

  // Address Card
  addressCard: {
    backgroundColor: COLORS.white,
    padding: 16,
    borderRadius: 16,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  addressLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  addressFull: {
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.text,
    marginBottom: 4,
  },
  addressNeighborhood: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  referencesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  addressReferences: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
  },

  // Item Card
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: 14,
    borderRadius: 14,
    marginBottom: 8,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  itemQuantityBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  itemQuantityText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  itemDetails: {
    flex: 1,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.text,
  },
  itemNote: {
    fontSize: 12,
    color: COLORS.textLight,
    marginTop: 2,
    fontStyle: 'italic',
  },
  itemPrice: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },

  // Payment Card
  paymentCard: {
    backgroundColor: COLORS.white,
    padding: 16,
    borderRadius: 16,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  paymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  paymentLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  paymentValue: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.text,
  },
  paymentDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 12,
  },
  paymentTotalLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  paymentTotalValue: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.primary,
  },
  paymentMethodRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  paymentMethodLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  paymentMethodValue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  paymentMethodText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },

  // Notes Card
  notesCard: {
    backgroundColor: '#FEF3C7',
    padding: 16,
    borderRadius: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#F59E0B',
  },
  notesText: {
    fontSize: 14,
    color: '#92400E',
    fontStyle: 'italic',
  },

  // Timeline
  timelineContainer: {
    backgroundColor: COLORS.white,
    padding: 16,
    borderRadius: 16,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  timelineItem: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  timelineDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  timelineLine: {
    position: 'absolute',
    left: 11,
    top: 28,
    width: 2,
    height: 32,
    backgroundColor: COLORS.border,
  },
  timelineContent: {
    flex: 1,
  },
  timelineStatus: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  timelineTime: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  timelineNote: {
    fontSize: 12,
    color: COLORS.textLight,
    marginTop: 4,
    fontStyle: 'italic',
  },

  // Action Buttons
  actionButtonsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 2,
    gap: 8,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
});

export default AdminOrdersScreen;
