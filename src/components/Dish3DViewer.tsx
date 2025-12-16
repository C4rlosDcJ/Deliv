import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Animated,
  PanResponder,
  Dimensions,
  TouchableOpacity,
  Text,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

const COLORS = {
  primary: '#FF6B35',
  background: '#F5F5F5',
  text: '#1A1A1A',
  white: '#FFFFFF',
};

const Dish3DViewer = ({
  item,
  onClose,
}) => {
  const [rotation, setRotation] = useState({ x: 0, y: 0 });
  const [scale, setScale] = useState(1);
  const [isAutoRotating, setIsAutoRotating] = useState(true);

  const rotationY = useRef(new Animated.Value(0)).current;
  const scaleValue = useRef(new Animated.Value(1)).current;

  // Auto-rotación
  useEffect(() => {
    let interval;
    if (isAutoRotating) {
      interval = setInterval(() => {
        setRotation((prev) => ({
          ...prev,
          y: (prev.y + 2) % 360,
        }));
      }, 30);
    }
    return () => clearInterval(interval);
  }, [isAutoRotating]);

  // Pan Responder para gestos
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        setIsAutoRotating(false);
      },
      onPanResponderMove: (evt, gestureState) => {
        // Rotación horizontal
        setRotation((prev) => ({
          ...prev,
          y: (prev.y + gestureState.dx * 0.5) % 360,
          x: (prev.x - gestureState.dy * 0.5) % 360,
        }));
      },
      onPanResponderRelease: () => {
        setIsAutoRotating(true);
      },
    })
  ).current;

  // Zoom con gestos (simulado)
  const handleZoomIn = () => {
    setScale((prev) => Math.min(prev + 0.2, 2));
    Animated.spring(scaleValue, {
      toValue: Math.min(scale + 0.2, 2),
      useNativeDriver: false,
    }).start();
  };

  const handleZoomOut = () => {
    setScale((prev) => Math.max(prev - 0.2, 1));
    Animated.spring(scaleValue, {
      toValue: Math.max(scale - 0.2, 1),
      useNativeDriver: false,
    }).start();
  };

  const resetView = () => {
    setRotation({ x: 0, y: 0 });
    setScale(1);
    setIsAutoRotating(true);
    Animated.spring(scaleValue, {
      toValue: 1,
      useNativeDriver: false,
    }).start();
  };

  // Calcular transformación 3D
  const transform3D = {
    transform: [
      { perspective: 1000 },
      {
        rotateX: `${rotation.x}deg`,
      },
      {
        rotateY: `${rotation.y}deg`,
      },
      {
        scale: scale,
      },
    ],
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
          <Text style={styles.closeIcon}>✕</Text>
        </TouchableOpacity>
        <Text style={styles.title}>{item.name}</Text>
        <View style={styles.placeholder} />
      </View>

      {/* Área 3D */}
      <View
        style={styles.viewerContainer}
        {...panResponder.panHandlers}
      >
        <LinearGradient
          colors={[item.color + '20', item.color + '10']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradientBg}
        >
          {/* Luces ambientales simuladas */}
          <View style={styles.lightTop} />
          <View style={styles.lightBottom} />

          {/* Objeto 3D (Emoji con transformaciones) */}
          <Animated.View
            style={[
              styles.dish3DObject,
              transform3D,
              { transform: [{ scale: scaleValue }] },
            ]}
          >
            <Text style={styles.dish3DEmoji}>{item.image}</Text>
          </Animated.View>

          {/* Sombra bajo el objeto */}
          <View style={styles.shadow} />

          {/* Indicador de interacción */}
          <Text style={styles.interactionHint}>
            {isAutoRotating ? '👆 Toca para rotar' : '🔄 Rotando...'}
          </Text>
        </LinearGradient>
      </View>

      {/* Controles */}
      <View style={styles.controls}>
        {/* Fila 1: Zoom */}
        <View style={styles.controlRow}>
          <TouchableOpacity
            style={[styles.controlButton, styles.controlButtonMinor]}
            onPress={handleZoomOut}
          >
            <Text style={styles.controlIcon}>−</Text>
          </TouchableOpacity>

          <View style={styles.zoomIndicator}>
            <Text style={styles.zoomText}>{(scale * 100).toFixed(0)}%</Text>
          </View>

          <TouchableOpacity
            style={[styles.controlButton, styles.controlButtonMinor]}
            onPress={handleZoomIn}
          >
            <Text style={styles.controlIcon}>+</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.controlButton, styles.controlButtonReset]}
            onPress={resetView}
          >
            <Text style={styles.controlIcon}>↺</Text>
          </TouchableOpacity>
        </View>

        {/* Fila 2: Rotación automática */}
        <TouchableOpacity
          style={[
            styles.controlRow,
            styles.autoRotateButton,
            isAutoRotating && styles.autoRotateActive,
          ]}
          onPress={() => setIsAutoRotating(!isAutoRotating)}
        >
          <Text style={styles.controlIcon}>⟲</Text>
          <Text style={styles.autoRotateText}>
            {isAutoRotating ? 'Rotación Automática' : 'Activar Rotación'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Información del producto */}
      <View style={styles.infoSection}>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Precio:</Text>
          <Text style={styles.infoValue}>${item.price}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Calificación:</Text>
          <Text style={styles.infoValue}>⭐ {item.rating}</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E8E8E8',
  },
  closeButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: '#F0F0F0',
  },
  closeIcon: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    flex: 1,
    textAlign: 'center',
  },
  placeholder: {
    width: 40,
  },
  viewerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 20,
  },
  gradientBg: {
    width: width - 40,
    height: width - 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  lightTop: {
    position: 'absolute',
    top: -30,
    left: -30,
    width: 150,
    height: 150,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 75,
  },
  lightBottom: {
    position: 'absolute',
    bottom: -40,
    right: -40,
    width: 120,
    height: 120,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    borderRadius: 60,
  },
  dish3DObject: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  dish3DEmoji: {
    fontSize: 120,
    textAlign: 'center',
  },
  shadow: {
    position: 'absolute',
    bottom: 20,
    width: 120,
    height: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.15)',
    borderRadius: 10,
    blur: 10,
  },
  interactionHint: {
    position: 'absolute',
    bottom: 12,
    fontSize: 12,
    color: '#666',
    fontWeight: '600',
  },
  controls: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 12,
  },
  controlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  controlButton: {
    width: 44,
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderWidth: 2,
    borderColor: '#E8E8E8',
  },
  controlButtonMinor: {
    borderColor: COLORS.primary,
  },
  controlButtonReset: {
    flex: 1,
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  controlIcon: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.primary,
  },
  zoomIndicator: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: COLORS.background,
    borderRadius: 8,
  },
  zoomText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  autoRotateButton: {
    backgroundColor: COLORS.background,
    borderRadius: 10,
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#E8E8E8',
  },
  autoRotateActive: {
    backgroundColor: COLORS.primary + '20',
    borderColor: COLORS.primary,
  },
  autoRotateText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginLeft: 12,
  },
  infoSection: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E8E8E8',
    backgroundColor: COLORS.background,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 4,
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
  },
});

export default Dish3DViewer;