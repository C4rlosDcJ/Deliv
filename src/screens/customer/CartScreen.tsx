import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    SafeAreaView,
    StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '../../context/CartContext';
import { useAlert } from '../../context/AlertContext';
import { useAuth } from '../../context/AuthContext';
import { orderService } from '../../services/api';

const COLORS = {
    primary: '#6C63FF',
    primaryLight: '#8B84FF',
    secondary: '#FF6B9D',
    accent: '#FFB84D',
    background: '#F8F9FE',
    white: '#FFFFFF',
    text: '#2D3436',
    textSecondary: '#636E72',
    textLight: '#A8B0B8',
    border: '#E8ECF0',
    success: '#00D9A5',
    error: '#FF6B6B',
    shadow: '#6C63FF',
};

export const CartScreen = ({ navigation }: { navigation: any }) => {
    const { cartItems, total, updateQuantity, removeFromCart, clearCart } = useCart();
    const { showAlert } = useAlert();
    const { user } = useAuth();
    const [checkoutLoading, setCheckoutLoading] = useState(false);

    const handleCheckout = async () => {
        if (cartItems.length === 0) {
            showAlert({
                title: 'Carrito Vacío',
                message: 'Agrega productos antes de continuar',
                type: 'warning'
            });
            return;
        }

        if (!user) {
            showAlert({
                title: 'Autenticación Requerida',
                message: 'Debes iniciar sesión para realizar un pedido',
                type: 'warning'
            });
            return;
        }

        showAlert({
            title: 'Confirmar Pedido',
            message: `¿Deseas realizar el pedido por $${total.toFixed(2)}?`,
            type: 'info',
            showCancel: true,
            confirmText: 'Confirmar',
            cancelText: 'Cancelar',
            onConfirm: async () => {
                // Preparar datos del pedido
                setCheckoutLoading(true);
                const orderData = {
                    customerId: user?.id || user?._id || null,
                    items: cartItems.map(item => ({
                        dishId: item.id,
                        name: item.name,
                        quantity: item.quantity,
                        price: item.price,
                        subtotal: parseFloat((item.price * item.quantity).toFixed(2)),
                        restaurantId: item.restaurantId || item.restaurantId,
                        options: item.options || {}
                    })),
                    subtotal: parseFloat(cartItems.reduce((s, it) => s + (it.price * it.quantity), 0).toFixed(2)),
                    deliveryFee: 0,
                    discount: 0,
                    tax: 0,
                    tip: 0,
                    total: parseFloat(total.toFixed(2)),
                    deliveryAddress: 'Dirección por defecto', // TODO: Implementar selección de dirección
                    paymentMethod: 'cash',
                    paymentStatus: 'pending',
                    status: 'pending',
                    createdAt: new Date().toISOString(),
                };

                // Llamar al API para crear el pedido
                const result = await orderService.create(orderData);

                if (result.success) {
                    showAlert({
                        title: '¡Pedido Exitoso!',
                        message: 'Tu comida llegará pronto.',
                        type: 'success',
                        onConfirm: () => {
                            clearCart();
                            navigation.navigate('Orders');
                        }
                    });
                } else {
                    showAlert({
                        title: 'Error al Crear Pedido',
                        message: result.error || 'No se pudo procesar tu pedido. Intenta de nuevo.',
                        type: 'error'
                    });
                }
                setCheckoutLoading(false);
            }
        });
    };

    const confirmRemove = (itemId: string, options: any) => {
        showAlert({
            title: 'Eliminar item',
            message: '¿Deseas eliminar este producto del carrito?',
            type: 'warning',
            showCancel: true,
            confirmText: 'Eliminar',
            cancelText: 'Cancelar',
            onConfirm: () => removeFromCart(itemId, options)
        });
    };

    if (cartItems.length === 0) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.emptyContainer}>
                    <View style={styles.emptyCircle}>
                        <Ionicons name="cart" size={50} color={COLORS.textLight} />
                    </View>
                    <Text style={styles.emptyTitle}>Tu carrito está vacío</Text>
                    <Text style={styles.emptyText}>
                        ¡Agrega algunas delicias para comenzar!
                    </Text>
                    <TouchableOpacity
                        style={styles.exploreButton}
                        onPress={() => navigation.navigate('Home')}
                    >
                        <Text style={styles.exploreButtonText}>Explorar Menú</Text>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

            <View style={styles.header}>
                <Text style={styles.headerTitle}>Tu Carrito</Text>
                <TouchableOpacity onPress={clearCart}>
                    <Text style={styles.clearText}>Limpiar</Text>
                </TouchableOpacity>
            </View>

            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {cartItems.map((item, index) => (
                    <View key={`${item.id}-${index}`} style={styles.cartItem}>
                        <View style={[styles.imageContainer, { backgroundColor: (item.color || COLORS.primary) + '20' }]}>
                            <Ionicons name="restaurant" size={28} color={item.color || COLORS.primary} />
                        </View>

                        <View style={styles.itemInfo}>
                            <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>
                            <Text style={styles.itemPrice}>${item.price.toFixed(2)}</Text>
                            <Text style={styles.itemSubtotal}>Subtotal: ${(item.price * item.quantity).toFixed(2)}</Text>
                            {item.options?.size && (
                                <Text style={styles.itemOptions}>Tamaño: {item.options.size}</Text>
                            )}
                        </View>

                        <View style={styles.quantityContainer}>
                            <TouchableOpacity
                                style={styles.qtyButton}
                                onPress={() => updateQuantity(item.id, item.quantity - 1, item.options)}
                            >
                                <Text style={styles.qtyButtonText}>-</Text>
                            </TouchableOpacity>

                            <Text style={styles.qtyText}>{item.quantity}</Text>

                            <TouchableOpacity
                                style={styles.qtyButton}
                                onPress={() => updateQuantity(item.id, item.quantity + 1, item.options)}
                            >
                                <Text style={styles.qtyButtonText}>+</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.removeButton}
                                onPress={() => confirmRemove(item.id, item.options)}
                            >
                                <Ionicons name="trash" size={18} color="#FF6B6B" />
                            </TouchableOpacity>
                        </View>
                    </View>
                ))}
            </ScrollView>

            <View style={styles.footer}>
                <View style={styles.totalRow}>
                    <Text style={styles.totalLabel}>Total</Text>
                    <Text style={styles.totalAmount}>${total.toFixed(2)}</Text>
                </View>

                <TouchableOpacity
                    style={[styles.checkoutButton, (!user || cartItems.length === 0) && styles.checkoutButtonDisabled]}
                    onPress={handleCheckout}
                    disabled={!user || cartItems.length === 0 || checkoutLoading}
                >
                    <Text style={styles.checkoutButtonText}>{checkoutLoading ? 'Procesando...' : (!user ? 'Inicia sesión para continuar' : 'Realizar Pedido')}</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 20,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: '700',
        color: COLORS.text,
    },
    clearText: {
        color: COLORS.error,
        fontSize: 14,
        fontWeight: '600',
    },
    scrollContent: {
        paddingHorizontal: 20,
        paddingBottom: 100,
    },
    cartItem: {
        flexDirection: 'row',
        backgroundColor: COLORS.white,
        borderRadius: 16,
        padding: 12,
        marginBottom: 16,
        alignItems: 'center',
        shadowColor: COLORS.shadow,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    imageContainer: {
        width: 60,
        height: 60,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    itemEmoji: {
        fontSize: 30,
    },
    itemInfo: {
        flex: 1,
    },
    itemName: {
        fontSize: 16,
        fontWeight: '700',
        color: COLORS.text,
        marginBottom: 4,
    },
    itemPrice: {
        fontSize: 15,
        fontWeight: '600',
        color: COLORS.primary,
    },
    itemOptions: {
        fontSize: 12,
        color: COLORS.textLight,
        marginTop: 2,
    },
    quantityContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.background,
        borderRadius: 8,
        padding: 4,
    },
    qtyButton: {
        width: 28,
        height: 28,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: COLORS.white,
        borderRadius: 6,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 1,
    },
    qtyButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: COLORS.text,
    },
    qtyText: {
        marginHorizontal: 12,
        fontSize: 14,
        fontWeight: '600',
        color: COLORS.text,
    },
    itemSubtotal: {
        fontSize: 13,
        color: COLORS.textSecondary,
        marginTop: 4,
    },
    removeButton: {
        marginLeft: 8,
        padding: 6,
    },
    removeButtonText: {
        fontSize: 16,
    },
    footer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: COLORS.white,
        padding: 20,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 20,
    },
    totalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    totalLabel: {
        fontSize: 16,
        color: COLORS.textSecondary,
        fontWeight: '600',
    },
    totalAmount: {
        fontSize: 24,
        fontWeight: '700',
        color: COLORS.text,
    },
    checkoutButton: {
        backgroundColor: COLORS.primary,
        paddingVertical: 16,
        borderRadius: 16,
        alignItems: 'center',
        shadowColor: COLORS.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
    checkoutButtonDisabled: {
        backgroundColor: '#BDBDBD',
    },
    checkoutButtonText: {
        color: COLORS.white,
        fontSize: 18,
        fontWeight: '700',
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 40,
    },
    emptyCircle: {
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: COLORS.white,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
        shadowColor: COLORS.shadow,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.1,
        shadowRadius: 16,
        elevation: 5,
    },
    emptyEmoji: {
        fontSize: 60,
    },
    emptyTitle: {
        fontSize: 24,
        fontWeight: '700',
        color: COLORS.text,
        marginBottom: 12,
        textAlign: 'center',
    },
    emptyText: {
        fontSize: 16,
        color: COLORS.textSecondary,
        textAlign: 'center',
        marginBottom: 32,
        lineHeight: 24,
    },
    exploreButton: {
        backgroundColor: COLORS.primary,
        paddingHorizontal: 32,
        paddingVertical: 16,
        borderRadius: 16,
        shadowColor: COLORS.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
    exploreButtonText: {
        color: COLORS.white,
        fontSize: 16,
        fontWeight: '700',
    },
});