import React, { useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    TouchableOpacity,
    Animated,
    Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

// Colores para gradientes por tipo de alerta
const GRADIENT_COLORS = {
    success: ['#00D9A5', '#00B88A'] as const,
    error: ['#FF6B6B', '#FF5252'] as const,
    warning: ['#FFB84D', '#FFA000'] as const,
    info: ['#6C63FF', '#5A52D5'] as const,
};

// Colores generales
const COLORS = {
    white: '#FFFFFF',
    text: '#2D3436',
    textSecondary: '#636E72',
    background: 'rgba(0, 0, 0, 0.6)',
};

// Mapeo de tipos de alerta a iconos de Ionicons
const ICON_NAMES = {
    success: 'checkmark-circle' as const,
    error: 'close-circle' as const,
    warning: 'warning' as const,
    info: 'information-circle' as const,
};

interface CustomAlertProps {
    visible: boolean;
    title: string;
    message: string;
    type?: 'success' | 'error' | 'warning' | 'info';
    onClose: () => void;
    onConfirm?: () => void;
    showCancel?: boolean;
    confirmText?: string;
    cancelText?: string;
}

export const CustomAlert = ({
    visible,
    title,
    message,
    type = 'info',
    onClose,
    onConfirm,
    showCancel = false,
    confirmText = 'Aceptar',
    cancelText = 'Cancelar',
}: CustomAlertProps) => {
    const scaleValue = useRef(new Animated.Value(0)).current;
    const opacityValue = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (visible) {
            Animated.parallel([
                Animated.spring(scaleValue, {
                    toValue: 1,
                    useNativeDriver: true,
                    damping: 12,
                    stiffness: 100,
                }),
                Animated.timing(opacityValue, {
                    toValue: 1,
                    duration: 200,
                    useNativeDriver: true,
                }),
            ]).start();
        } else {
            Animated.timing(opacityValue, {
                toValue: 0,
                duration: 150,
                useNativeDriver: true,
            }).start();
            scaleValue.setValue(0);
        }
    }, [visible]);

    if (!visible) return null;

    const gradientColors = GRADIENT_COLORS[type];
    const iconName = ICON_NAMES[type];

    return (
        <Modal transparent visible={visible} animationType="none">
            <View style={styles.overlay}>
                <Animated.View
                    style={[
                        styles.alertContainer,
                        {
                            opacity: opacityValue,
                            transform: [{ scale: scaleValue }],
                        },
                    ]}
                >
                    <View style={styles.contentContainer}>
                        <LinearGradient
                            colors={gradientColors}
                            style={styles.iconContainer}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                        >
                            <Ionicons name={iconName} size={36} color={COLORS.white} />
                        </LinearGradient>

                        <Text style={styles.title}>{title}</Text>
                        <Text style={styles.message}>{message}</Text>

                        <View style={styles.buttonContainer}>
                            {showCancel && (
                                <TouchableOpacity
                                    style={[styles.button, styles.cancelButton]}
                                    onPress={onClose}
                                    activeOpacity={0.8}
                                >
                                    <Text style={styles.cancelButtonText}>{cancelText}</Text>
                                </TouchableOpacity>
                            )}

                            <TouchableOpacity
                                style={[styles.button, !showCancel && { flex: 1 }]}
                                onPress={onConfirm || onClose}
                                activeOpacity={0.9}
                            >
                                <LinearGradient
                                    colors={gradientColors}
                                    style={styles.gradientButton}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 0 }}
                                >
                                    <Text style={styles.confirmButtonText}>{confirmText}</Text>
                                </LinearGradient>
                            </TouchableOpacity>
                        </View>
                    </View>
                </Animated.View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: COLORS.background,
        justifyContent: 'center',
        alignItems: 'center',
    },
    alertContainer: {
        width: width * 0.85,
        maxWidth: 340,
        backgroundColor: COLORS.white,
        borderRadius: 28,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 15 },
        shadowOpacity: 0.25,
        shadowRadius: 30,
        elevation: 10,
    },
    contentContainer: {
        padding: 24,
        alignItems: 'center',
    },
    iconContainer: {
        width: 72,
        height: 72,
        borderRadius: 36,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.2,
        shadowRadius: 12,
        elevation: 6,
    },
    title: {
        fontSize: 22,
        fontWeight: '800',
        color: COLORS.text,
        marginBottom: 10,
        textAlign: 'center',
        letterSpacing: 0.5,
    },
    message: {
        fontSize: 16,
        color: COLORS.textSecondary,
        textAlign: 'center',
        marginBottom: 28,
        lineHeight: 24,
        paddingHorizontal: 10,
    },
    buttonContainer: {
        flexDirection: 'row',
        width: '100%',
        gap: 12,
    },
    button: {
        flex: 1,
        borderRadius: 16,
        overflow: 'hidden',
    },
    gradientButton: {
        paddingVertical: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
    cancelButton: {
        backgroundColor: '#F0F2F5',
        paddingVertical: 16,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E1E4E8',
    },
    cancelButtonText: {
        fontSize: 16,
        fontWeight: '700',
        color: COLORS.textSecondary,
    },
    confirmButtonText: {
        fontSize: 16,
        fontWeight: '700',
        color: COLORS.white,
        textShadowColor: 'rgba(0,0,0,0.1)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 2,
    },
});
