import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator
} from 'react-native';
import { mlService } from '../services/api';

interface SimilarDishesSectionProps {
  dishId: string;
  currentDish?: any;
  onDishPress: (dish: any) => void;
}

export const SimilarDishesSection: React.FC<SimilarDishesSectionProps> = ({ 
  dishId, 
  currentDish, 
  onDishPress 
}) => {
  const [similarDishes, setSimilarDishes] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (dishId) {
      loadSimilarDishes();
    }
  }, [dishId]);

  const loadSimilarDishes = async () => {
    try {
      setLoading(true);
      const result = await mlService.getSimilarDishes(dishId);

      if (result.success) {
        setSimilarDishes(result.data.similarDishes || []);
      }
    } catch (error) {
      console.error('Error cargando platillos similares:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>🍴 Platillos similares</Text>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color="#FF6B6B" />
          <Text style={styles.loadingText}>Buscando similares...</Text>
        </View>
      </View>
    );
  }

  if (similarDishes.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🍴 También te podría gustar</Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {similarDishes.map((item, index) => (
          <TouchableOpacity
            key={index}
            style={styles.similarCard}
            onPress={() => onDishPress(item.dish)}
          >
            {/* Usar emoji en lugar de Image */}
            <View style={styles.similarImagePlaceholder}>
              <Text style={styles.similarEmoji}>{item.dish?.image || '🍽️'}</Text>
            </View>

            <View style={styles.similarInfo}>
              <Text style={styles.similarName} numberOfLines={2}>
                {item.dish?.name}
              </Text>
              <Text style={styles.similarRestaurant} numberOfLines={1}>
                {item.restaurant?.name}
              </Text>

              <View style={styles.similarFooter}>
                <Text style={styles.similarPrice}>${item.dish?.price}</Text>
                <Text style={styles.similarScore}>
                  {Math.round(item.similarityScore * 100)}% similar
                </Text>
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
    marginVertical: 15,
    paddingHorizontal: 15,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  similarCard: {
    width: 140,
    backgroundColor: 'white',
    borderRadius: 10,
    marginRight: 10,
    padding: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  similarImagePlaceholder: {
    width: '100%',
    height: 80,
    borderRadius: 6,
    marginBottom: 6,
    backgroundColor: '#4CAF5020',
    justifyContent: 'center',
    alignItems: 'center',
  },
  similarEmoji: {
    fontSize: 40,
  },
  similarInfo: {
    flex: 1,
  },
  similarName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  similarRestaurant: {
    fontSize: 10,
    color: '#666',
    marginBottom: 4,
  },
  similarFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  similarPrice: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#333',
  },
  similarScore: {
    fontSize: 9,
    color: '#4CAF50',
    backgroundColor: '#E8F5E8',
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 4,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  loadingText: {
    marginLeft: 8,
    color: '#666',
    fontSize: 12,
  },
});

export default SimilarDishesSection;