import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import COLORS from '../theme/colors';
import { Ionicons } from '@expo/vector-icons';

interface DeliveryOrderCardProps {
    order: any;
    onAccept?: () => void;
    onViewDetails?: () => void;
    actionLabel?: string;
}

export const DeliveryOrderCard: React.FC<DeliveryOrderCardProps> = ({
    order,
    onAccept,
    onViewDetails,
    actionLabel = 'Aceptar Pedido',
}) => {
    return (
        <View style={styles.card}>
            <View style={styles.header}>
                <Text style={styles.orderId}>Pedido #{order.id.slice(-6)}</Text>
                <Text style={styles.price}>${order.total.toFixed(2)}</Text>
            </View>

            <View style={styles.infoRow}>
                <Ionicons name="restaurant" size={20} color={COLORS.primary} />
                <View style={styles.infoText}>
                    <Text style={styles.label}>Restaurante</Text>
                    <Text style={styles.value}>{order.restaurant?.name || 'Restaurante Desconocido'}</Text>
                    <Text style={styles.subValue}>{order.restaurant?.address || 'Dirección no disponible'}</Text>
                </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.infoRow}>
                <Ionicons name="location" size={20} color={COLORS.secondary} />
                <View style={styles.infoText}>
                    <Text style={styles.label}>Entrega</Text>
                    <Text style={styles.value}>{order.user?.name || 'Cliente'}</Text>
                    <Text style={styles.subValue}>{order.address?.street || 'Dirección de entrega'}</Text>
                </View>
            </View>

            <View style={styles.actions}>
                {onViewDetails && (
                    <TouchableOpacity style={styles.secondaryButton} onPress={onViewDetails}>
                        <Text style={styles.secondaryButtonText}>Ver Detalles</Text>
                    </TouchableOpacity>
                )}
                {onAccept && (
                    <TouchableOpacity style={styles.primaryButton} onPress={onAccept}>
                        <Text style={styles.primaryButtonText}>{actionLabel}</Text>
                    </TouchableOpacity>
                )}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: COLORS.white,
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    orderId: {
        fontSize: 16,
        fontWeight: 'bold',
        color: COLORS.text,
    },
    price: {
        fontSize: 16,
        fontWeight: 'bold',
        color: COLORS.primary,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginVertical: 8,
    },
    infoText: {
        marginLeft: 12,
        flex: 1,
    },
    label: {
        fontSize: 12,
        color: '#8E8E93',
        marginBottom: 2,
    },
    value: {
        fontSize: 14,
        fontWeight: '600',
        color: COLORS.text,
    },
    subValue: {
        fontSize: 12,
        color: '#666',
    },
    divider: {
        height: 1,
        backgroundColor: '#F0F0F0',
        marginVertical: 8,
    },
    actions: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        marginTop: 12,
        gap: 10,
    },
    primaryButton: {
        backgroundColor: COLORS.primary,
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 8,
    },
    primaryButtonText: {
        color: COLORS.white,
        fontWeight: 'bold',
        fontSize: 14,
    },
    secondaryButton: {
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: COLORS.primary,
    },
    secondaryButtonText: {
        color: COLORS.primary,
        fontWeight: 'bold',
        fontSize: 14,
    },
});
