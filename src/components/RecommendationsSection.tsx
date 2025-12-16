import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl
} from 'react-native';
import { mlService } from '../services/api';

interface RecommendationsSectionProps {
  userId: string;
  onDishPress: (dish: any) => void;
}

export const RecommendationsSection: React.FC<RecommendationsSectionProps> = ({ userId, onDishPress }) => {
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadRecommendations = async () => {
    try {
      setLoading(true);
      const result = await mlService.getPersonalizedRecommendations(8);

      if (result.success) {
        setRecommendations(result.data.recommendations || []);
      } else {
        console.log('No se pudieron cargar recomendaciones:', result.error);
      }
    } catch (error) {
      console.error('Error cargando recomendaciones:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadRecommendations();
  };

  useEffect(() => {
    loadRecommendations();
  }, [userId]);

  if (loading && recommendations.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>🍽️ Para ti</Text>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#FF6B6B" />
          <Text style={styles.loadingText}>Buscando recomendaciones...</Text>
        </View>
      </View>
    );
  }

  if (recommendations.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>🍽️ Recomendados para ti</Text>
        <TouchableOpacity onPress={onRefresh}>
          <Text style={styles.refreshText}>Actualizar</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        style={styles.scrollView}
      >
        {recommendations.map((item, index) => (
          <TouchableOpacity
            key={index}
            style={styles.recommendationCard}
            onPress={() => onDishPress(item.dish)}
          >
            {/* En lugar de Image, usamos emoji/icono */}
            <View style={styles.dishImagePlaceholder}>
              <Text style={styles.dishEmoji}>{item.dish?.image || '🍽️'}</Text>
            </View>

            <View style={styles.dishInfo}>
              <Text style={styles.dishName} numberOfLines={1}>
                {item.dish?.name}
              </Text>
              <Text style={styles.restaurantName} numberOfLines={1}>
                {item.restaurant?.name}
              </Text>
              <Text style={styles.reason} numberOfLines={1}>
                {item.reason}
              </Text>

              <View style={styles.priceContainer}>
                <Text style={styles.price}>
                  ${item.dish?.price}
                </Text>
                <View style={styles.ratingContainer}>
                  <Text style={styles.rating}>⭐ {item.dish?.rating || 'Nuevo'}</Text>
                </View>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 10,
    paddingHorizontal: 15,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  refreshText: {
    color: '#FF6B6B',
    fontWeight: '600',
  },
  scrollView: {
    paddingVertical: 5,
  },
  recommendationCard: {
    width: 160,
    backgroundColor: 'white',
    borderRadius: 12,
    marginRight: 12,
    padding: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  dishImagePlaceholder: {
    width: '100%',
    height: 100,
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: '#FF6B6B20',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dishEmoji: {
    fontSize: 50,
  },
  dishInfo: {
    flex: 1,
  },
  dishName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 2,
  },
  restaurantName: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
  },
  reason: {
    fontSize: 10,
    color: '#FF6B6B',
    fontStyle: 'italic',
    marginBottom: 6,
  },
  priceContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  price: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
  },
  ratingContainer: {
    backgroundColor: '#FFF9C4',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  rating: {
    fontSize: 10,
    color: '#F57C00',
  },
  loadingContainer: {
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
  },
});

export default RecommendationsSection;