import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
  Alert,
  Animated,
  StatusBar,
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

const PAYMENT_CONFIG: Record<string, { label: string; icon: keyof typeof Ionicons.glyphMap }> = {
  cash: { label: 'Efectivo', icon: 'cash-outline' },
  card: { label: 'Tarjeta', icon: 'card-outline' },
  transfer: { label: 'Transferencia', icon: 'swap-horizontal-outline' },
};

export const OrderDetailScreen = ({ route, navigation }: any) => {
  const { orderId } = route.params || {};
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updating, setUpdating] = useState(false);
  const { user } = useAuth();
  const prevStatusRef = useRef<string | null>(null);

  const loadOrder = async () => {
    if (!order) setLoading(true);
    const res = await orderService.getById(orderId);
    if (res.success) {
      const newOrder = res.data;
      if (prevStatusRef.current && newOrder.status !== prevStatusRef.current) {
        Alert.alert('Estado actualizado', `El pedido cambió a: ${STATUS_CONFIG[newOrder.status]?.label || newOrder.status}`);
      }
      prevStatusRef.current = newOrder.status;
      setOrder(newOrder);
    } else {
      Alert.alert('Error', res.error || 'No se pudo cargar el pedido');
    }
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    loadOrder();
  }, [orderId]);

  useEffect(() => {
    const intervalId = setInterval(loadOrder, 10000);
    return () => clearInterval(intervalId);
  }, [orderId]);

  const onRefresh = () => {
    setRefreshing(true);
    loadOrder();
  };

  const isAdmin = user?.role === 'admin';
  const isOwner = user?.role === 'restaurant_owner';
  const canChangeStatus = isAdmin || isOwner;

  const changeStatus = (newStatus: string) => {
    Alert.alert('Cambiar estado', `¿Deseas actualizar el estado a '${STATUS_CONFIG[newStatus]?.label}'?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Aceptar',
        onPress: async () => {
          setUpdating(true);
          const res = await orderService.updateStatus(orderId, newStatus);
          setUpdating(false);
          if (res.success) {
            loadOrder();
          } else {
            Alert.alert('Error', res.error || 'No se pudo actualizar');
          }
        },
      },
    ]);
  };

  const handleConfirmReceived = async () => {
    Alert.alert('Confirmar Recepción', '¿Recibiste tu pedido correctamente?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Confirmar',
        onPress: async () => {
          setUpdating(true);
          const result = await orderService.confirmReceived(orderId);
          setUpdating(false);
          if (result.success) {
            Alert.alert('¡Pedido Entregado!', 'Gracias por confirmar.');
            loadOrder();
          } else {
            Alert.alert('Error', result.error || 'No se pudo confirmar');
          }
        },
      },
    ]);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-MX', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Cargando pedido...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!order) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.emptyContainer}>
          <Ionicons name="receipt-outline" size={64} color={COLORS.textLight} />
          <Text style={styles.emptyTitle}>Pedido no encontrado</Text>
        </View>
      </SafeAreaView>
    );
  }

  const status = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending;
  const payment = PAYMENT_CONFIG[order.paymentMethod] || PAYMENT_CONFIG.cash;
  const customer = order.customer || order.customerId || {};
  const customerName = customer.name || 'Cliente';
  const customerPhone = customer.phone || '';
  const customerEmail = customer.email || '';
  const deliveryAddress = order.deliveryAddress || {};
  const itemCount = (order.items || []).reduce((sum: number, i: any) => sum + (i.quantity || 1), 0);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>Pedido #{(order.orderNumber || order._id || '').slice(-6)}</Text>
          <Text style={styles.headerDate}>{formatDate(order.createdAt)}</Text>
        </View>
        <TouchableOpacity onPress={onRefresh} style={styles.refreshButton}>
          <Ionicons name="refresh-outline" size={22} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} />}
      >
        {/* Status Card */}
        <View style={[styles.statusCard, { borderLeftColor: status.color }]}>
          <View style={[styles.statusIcon, { backgroundColor: status.color }]}>
            <Ionicons name={status.icon} size={24} color="#fff" />
          </View>
          <View style={styles.statusInfo}>
            <Text style={styles.statusLabel}>Estado del pedido</Text>
            <Text style={[styles.statusValue, { color: status.color }]}>{status.label}</Text>
          </View>
        </View>

        {/* Customer Confirmation Banner */}
        {user?.role === 'customer' && order.status === 'delivering_confirmation' && (
          <View style={styles.confirmationBanner}>
            <View style={styles.confirmationHeader}>
              <Ionicons name="alert-circle" size={24} color="#92400E" />
              <Text style={styles.confirmationTitle}>Confirma tu pedido</Text>
            </View>
            <Text style={styles.confirmationText}>
              El repartidor confirmó la entrega. Por favor confirma que recibiste tu pedido.
            </Text>
            <TouchableOpacity
              style={styles.confirmButton}
              onPress={handleConfirmReceived}
              disabled={updating}
            >
              {updating ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Ionicons name="checkmark-circle" size={20} color="#fff" />
                  <Text style={styles.confirmButtonText}>Confirmar Recepción</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Restaurant Info */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="restaurant-outline" size={18} color={COLORS.text} />
            <Text style={styles.sectionTitle}>Restaurante</Text>
          </View>
          <Text style={styles.restaurantName}>{order.restaurant?.name || 'Restaurante'}</Text>
          {order.restaurant?.phone && (
            <View style={styles.infoRow}>
              <Ionicons name="call-outline" size={14} color={COLORS.textSecondary} />
              <Text style={styles.infoText}>{order.restaurant.phone}</Text>
            </View>
          )}
        </View>

        {/* Customer Info */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="person-outline" size={18} color={COLORS.text} />
            <Text style={styles.sectionTitle}>Cliente</Text>
          </View>
          <Text style={styles.customerName}>{customerName}</Text>
          {customerPhone && (
            <View style={styles.infoRow}>
              <Ionicons name="call-outline" size={14} color={COLORS.textSecondary} />
              <Text style={styles.infoText}>{customerPhone}</Text>
            </View>
          )}
          {customerEmail && (
            <View style={styles.infoRow}>
              <Ionicons name="mail-outline" size={14} color={COLORS.textSecondary} />
              <Text style={styles.infoText}>{customerEmail}</Text>
            </View>
          )}
        </View>

        {/* Delivery Address */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="location-outline" size={18} color={COLORS.text} />
            <Text style={styles.sectionTitle}>Dirección de Entrega</Text>
          </View>
          <Text style={styles.addressMain}>
            {deliveryAddress.street || 'Sin dirección'}
            {deliveryAddress.exteriorNumber ? ` #${deliveryAddress.exteriorNumber}` : ''}
          </Text>
          {deliveryAddress.neighborhood && (
            <Text style={styles.addressDetail}>Col. {deliveryAddress.neighborhood}</Text>
          )}
          <Text style={styles.addressDetail}>
            {deliveryAddress.city}{deliveryAddress.state ? `, ${deliveryAddress.state}` : ''}
            {deliveryAddress.zipCode ? ` · ${deliveryAddress.zipCode}` : ''}
          </Text>
          {deliveryAddress.references && (
            <View style={styles.referencesBox}>
              <Ionicons name="information-circle-outline" size={14} color={COLORS.textSecondary} />
              <Text style={styles.referencesText}>{deliveryAddress.references}</Text>
            </View>
          )}
        </View>

        {/* Order Items */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="cart-outline" size={18} color={COLORS.text} />
            <Text style={styles.sectionTitle}>Productos ({itemCount})</Text>
          </View>
          {(order.items || []).map((item: any, idx: number) => (
            <View key={idx} style={styles.itemRow}>
              <View style={styles.itemQtyBadge}>
                <Text style={styles.itemQtyText}>{item.quantity}x</Text>
              </View>
              <View style={styles.itemInfo}>
                <Text style={styles.itemName}>{item.name || item.dish?.name || 'Producto'}</Text>
                {item.notes && <Text style={styles.itemNotes}>{item.notes}</Text>}
              </View>
              <Text style={styles.itemPrice}>${(item.price * item.quantity || 0).toFixed(2)}</Text>
            </View>
          ))}
        </View>

        {/* Payment Summary */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="wallet-outline" size={18} color={COLORS.text} />
            <Text style={styles.sectionTitle}>Resumen de Pago</Text>
          </View>
          <View style={styles.paymentRow}>
            <Text style={styles.paymentLabel}>Subtotal</Text>
            <Text style={styles.paymentValue}>${((order.total || 0) - (order.deliveryFee || 0)).toFixed(2)}</Text>
          </View>
          <View style={styles.paymentRow}>
            <Text style={styles.paymentLabel}>Envío</Text>
            <Text style={styles.paymentValue}>${(order.deliveryFee || 0).toFixed(2)}</Text>
          </View>
          <View style={styles.paymentDivider} />
          <View style={styles.paymentRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>${(order.total || 0).toFixed(2)}</Text>
          </View>
          <View style={styles.paymentMethod}>
            <Ionicons name={payment.icon} size={18} color={COLORS.textSecondary} />
            <Text style={styles.paymentMethodText}>{payment.label}</Text>
          </View>
        </View>

        {/* Customer Notes */}
        {order.customerNotes && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="chatbox-outline" size={18} color={COLORS.text} />
              <Text style={styles.sectionTitle}>Notas del Cliente</Text>
            </View>
            <Text style={styles.notesText}>{order.customerNotes}</Text>
          </View>
        )}

        {/* Status History */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="time-outline" size={18} color={COLORS.text} />
            <Text style={styles.sectionTitle}>Historial</Text>
          </View>
          {(order.statusHistory && order.statusHistory.length > 0
            ? order.statusHistory
            : [{ status: order.status, timestamp: order.createdAt }]
          ).map((h: any, i: number) => {
            const historyStatus = STATUS_CONFIG[h.status] || STATUS_CONFIG.pending;
            return (
              <View key={i} style={styles.historyItem}>
                <View style={[styles.historyIcon, { backgroundColor: historyStatus.color + '20' }]}>
                  <Ionicons name={historyStatus.icon} size={16} color={historyStatus.color} />
                </View>
                <View style={styles.historyInfo}>
                  <Text style={styles.historyStatus}>{historyStatus.label}</Text>
                  <Text style={styles.historyTime}>{formatDate(h.timestamp)}</Text>
                </View>
              </View>
            );
          })}
        </View>

        {/* Admin/Owner Status Change */}
        {canChangeStatus && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="settings-outline" size={18} color={COLORS.text} />
              <Text style={styles.sectionTitle}>Cambiar Estado</Text>
            </View>
            <View style={styles.statusButtons}>
              {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                <TouchableOpacity
                  key={key}
                  style={[
                    styles.statusBtn,
                    order.status === key && { backgroundColor: config.color },
                  ]}
                  onPress={() => changeStatus(key)}
                  disabled={updating || order.status === key}
                >
                  <Ionicons
                    name={config.icon}
                    size={14}
                    color={order.status === key ? '#fff' : COLORS.textSecondary}
                  />
                  <Text style={[
                    styles.statusBtnText,
                    order.status === key && { color: '#fff' }
                  ]}>
                    {config.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Track Order Button */}
        {['preparing', 'ready', 'on_delivery'].includes(order.status) && (
          <TouchableOpacity
            style={styles.trackButton}
            onPress={() => navigation.navigate('OrderTracking', { orderId: order._id || order.id })}
          >
            <Ionicons name="location" size={20} color="#fff" />
            <Text style={styles.trackButtonText}>Rastrear Pedido</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, fontSize: 14, color: COLORS.textSecondary },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text, marginTop: 12 },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: { padding: 8 },
  headerInfo: { flex: 1, marginLeft: 8 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  headerDate: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  refreshButton: { padding: 8, backgroundColor: COLORS.background, borderRadius: 10 },

  scrollContent: { padding: 16, paddingBottom: 40 },

  // Status Card
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderLeftWidth: 4,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  statusIcon: { width: 48, height: 48, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  statusInfo: { marginLeft: 14 },
  statusLabel: { fontSize: 12, color: COLORS.textSecondary },
  statusValue: { fontSize: 18, fontWeight: '700', marginTop: 2 },

  // Confirmation Banner
  confirmationBanner: {
    backgroundColor: '#FEF3C7',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#FCD34D',
  },
  confirmationHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  confirmationTitle: { fontSize: 16, fontWeight: '700', color: '#92400E' },
  confirmationText: { fontSize: 14, color: '#92400E', marginBottom: 14, lineHeight: 20 },
  confirmButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10B981',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  confirmButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },

  // Section
  section: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },

  // Restaurant & Customer
  restaurantName: { fontSize: 16, fontWeight: '600', color: COLORS.text, marginBottom: 8 },
  customerName: { fontSize: 16, fontWeight: '600', color: COLORS.text, marginBottom: 8 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  infoText: { fontSize: 14, color: COLORS.textSecondary },

  // Address
  addressMain: { fontSize: 15, fontWeight: '600', color: COLORS.text, marginBottom: 4 },
  addressDetail: { fontSize: 14, color: COLORS.textSecondary, marginTop: 2 },
  referencesBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginTop: 10,
    padding: 10,
    backgroundColor: COLORS.background,
    borderRadius: 10,
  },
  referencesText: { flex: 1, fontSize: 13, color: COLORS.textSecondary, fontStyle: 'italic' },

  // Items
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  itemQtyBadge: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: COLORS.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemQtyText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  itemInfo: { flex: 1, marginLeft: 12 },
  itemName: { fontSize: 14, fontWeight: '500', color: COLORS.text },
  itemNotes: { fontSize: 12, color: COLORS.textLight, marginTop: 2 },
  itemPrice: { fontSize: 14, fontWeight: '600', color: COLORS.text },

  // Payment
  paymentRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  paymentLabel: { fontSize: 14, color: COLORS.textSecondary },
  paymentValue: { fontSize: 14, color: COLORS.text },
  paymentDivider: { height: 1, backgroundColor: COLORS.border, marginVertical: 10 },
  totalLabel: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  totalValue: { fontSize: 20, fontWeight: '700', color: COLORS.primary },
  paymentMethod: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  paymentMethodText: { fontSize: 14, color: COLORS.textSecondary },

  // Notes
  notesText: { fontSize: 14, color: COLORS.textSecondary, fontStyle: 'italic', lineHeight: 20 },

  // History
  historyItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  historyIcon: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  historyInfo: { marginLeft: 12 },
  historyStatus: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  historyTime: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },

  // Status Buttons
  statusButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  statusBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#F3F4F6',
    borderRadius: 10,
    gap: 4,
  },
  statusBtnText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },

  // Track Button
  trackButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#06B6D4',
    paddingVertical: 16,
    borderRadius: 14,
    gap: 10,
    marginTop: 10,
    shadowColor: '#06B6D4',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  trackButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});

export default OrderDetailScreen;
