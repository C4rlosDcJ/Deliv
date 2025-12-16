import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Dimensions,
  SafeAreaView,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
  FlatList,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useAlert } from '../../context/AlertContext';
import { categoryService, dishService } from '../../services/api';
import { RecommendationsSection } from '../../components/RecommendationsSection';
import COLORS from '../../theme/colors';

const { width } = Dimensions.get('window');

const CATEGORY_COLORS = ['#6C63FF', '#FF6B9D', '#FFB84D', '#00D9A5', '#5DADE2', '#F39C12'];

const getColorByIndex = (index) => {
  return CATEGORY_COLORS[index % CATEGORY_COLORS.length];
};

const DishCard3D = ({ item, onPress, onAddToCart, index }) => {
  const [isPressed, setIsPressed] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const { showAlert } = useAlert();

  const cardColor = item.color && item.color.startsWith('#')
    ? item.color
    : getColorByIndex(index);

  const handleAddToCart = async () => {
    setIsAdding(true);
    try {
      await onAddToCart(item);
      showAlert({
        title: 'Agregado',
        message: `${item.name} agregado al carrito`,
        type: 'success'
      });
    } catch (error) {
      showAlert({
        title: 'Error',
        message: 'No se pudo agregar al carrito',
        type: 'error'
      });
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <TouchableOpacity
      style={[styles.dishCard, isPressed && styles.dishCardPressed]}
      onPress={onPress}
      onPressIn={() => setIsPressed(true)}
      onPressOut={() => setIsPressed(false)}
      activeOpacity={0.9}
    >
      {(item.isNew || item.isFeatured) && (
        <View style={styles.newBadge}>
          <Text style={styles.newBadgeText}>
            {item.isNew ? 'NUEVO' : item.isFeatured ? 'DESTACADO' : ''}
          </Text>
        </View>
      )}

      {!item.isAvailable && (
        <View style={styles.unavailableOverlay}>
          <Text style={styles.unavailableText}>No disponible</Text>
        </View>
      )}

      <View style={[styles.dishImageContainer, { backgroundColor: cardColor + '15' }]}>
        {item.images && item.images.length > 0 && typeof item.images[0] === 'string' && item.images[0].startsWith('http') ? (
          <Image
            source={{ uri: item.images[0] }}
            style={styles.dishImage}
            resizeMode="cover"
          />
        ) : item.image && typeof item.image === 'string' && item.image.startsWith('http') ? (
          <Image
            source={{ uri: item.image }}
            style={styles.dishImage}
            resizeMode="cover"
          />
        ) : (
          <View style={[styles.emojiCircle, { backgroundColor: cardColor + '25' }]}>
            <Ionicons name="restaurant" size={40} color={cardColor} />
          </View>
        )}
        <View style={[styles.decorativeDot, { backgroundColor: cardColor }]} />
      </View>

      <View style={styles.dishInfo}>
        <Text style={styles.dishName} numberOfLines={2}>
          {item.name}
        </Text>

        {item.description && (
          <Text style={styles.dishDescription} numberOfLines={1}>
            {item.description}
          </Text>
        )}

        {item.restaurant && (
          <View style={styles.restaurantInfo}>
            <Ionicons name="restaurant-outline" size={12} color={COLORS.textSecondary} />
            <Text style={styles.restaurantName} numberOfLines={1}>
              {item.restaurant.name}
            </Text>
          </View>
        )}

        <View style={styles.ratingRow}>
          <View style={styles.ratingBadge}>
            <Ionicons name="star" size={12} color={COLORS.warning} />
            <Text style={styles.ratingText}>{item.rating?.toFixed(1) || '4.5'}</Text>
          </View>
          <Text style={styles.reviewCount}>
            ({item.totalReviews || 0})
          </Text>
          {item.preparationTime && (
            <View style={styles.timeBadge}>
              <Ionicons name="time-outline" size={10} color={COLORS.textSecondary} />
              <Text style={styles.timeText}>{item.preparationTime}</Text>
            </View>
          )}
        </View>

        <View style={styles.priceRow}>
          <View style={styles.priceContainer}>
            {item.originalPrice && item.originalPrice > item.price && (
              <Text style={styles.originalPrice}>${item.originalPrice.toFixed(2)}</Text>
            )}
            <Text style={styles.priceText}>${item.price?.toFixed(2) || '0.00'}</Text>
          </View>
          <TouchableOpacity
            style={[styles.addButton, { backgroundColor: cardColor }, !item.isAvailable && styles.addButtonDisabled]}
            onPress={handleAddToCart}
            disabled={isAdding || !item.isAvailable}
          >
            {isAdding ? (
              <ActivityIndicator size="small" color={COLORS.white} />
            ) : (
              <Ionicons name="add" size={20} color={COLORS.white} />
            )}
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
};

export const HomeScreen = ({ navigation }) => {
  const { user, logout } = useAuth();
  const { addToCart } = useCart();
  const { showAlert } = useAlert();

  const [categories, setCategories] = useState([]);
  const [dishes, setDishes] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [searchText, setSearchText] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [totalDishes, setTotalDishes] = useState(0);

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    setIsLoading(true);
    try {
      const categoriesResult = await categoryService.getAll();

      if (categoriesResult.success && categoriesResult.data.categories) {
        setCategories(categoriesResult.data.categories);
        if (categoriesResult.data.categories.length > 0) {
          const firstId = categoriesResult.data.categories[0]._id ||
            categoriesResult.data.categories[0].id;
          setSelectedCategory(firstId);
        }
      }

      await loadDishes(null, '', 1, false);
    } catch (error) {
      console.error('Error al cargar datos:', error);
      showAlert({
        title: 'Error',
        message: 'No se pudieron cargar los datos',
        type: 'error'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const loadDishes = async (categoryId = null, search = '', pageNum = 1, append = false) => {
    try {
      const params = { page: pageNum, limit: 20 };
      if (categoryId) params.categoryId = categoryId;
      if (search) params.search = search;

      const result = await dishService.getAll(params);

      if (result.success && result.data) {
        const newDishes = result.data.dishes || [];
        if (append) {
          setDishes(prev => [...prev, ...newDishes]);
        } else {
          setDishes(newDishes);
        }
        setHasMore(result.data.hasMore || false);
        setTotalDishes(result.data.total || 0);
      } else {
        if (!append) {
          setDishes([]);
        }
        setHasMore(false);
      }
    } catch (error) {
      console.error('Error al cargar platillos:', error);
      if (!append) {
        setDishes([]);
      }
      setHasMore(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadInitialData();
    setRefreshing(false);
  };

  const handleCategoryChange = (categoryId) => {
    setSelectedCategory(categoryId);
    setSearchText('');
    setPage(1);
    setHasMore(true);
    loadDishes(categoryId, '', 1, false);
  };

  const handleSearch = (text) => {
    setSearchText(text);
    setPage(1);
    setHasMore(true);
    if (text.length > 2) {
      loadDishes(null, text, 1, false);
    } else if (text.length === 0) {
      loadDishes(selectedCategory, '', 1, false);
    }
  };

  const loadMoreDishes = useCallback(() => {
    if (!loadingMore && hasMore && !isLoading) {
      setLoadingMore(true);
      const nextPage = page + 1;
      setPage(nextPage);
      loadDishes(selectedCategory, searchText, nextPage, true).finally(() => {
        setLoadingMore(false);
      });
    }
  }, [page, hasMore, loadingMore, isLoading, selectedCategory, searchText]);

  const handleAddToCart = async (dish) => {
    try {
      addToCart(dish);
      return { success: true };
    } catch (error) {
      console.error('Error al agregar al carrito:', error);
      return { success: false };
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <View style={styles.loadingCircle}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
          <Text style={styles.loadingText}>Cargando deliciosas opciones...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerDecoration1} />
          <View style={styles.headerDecoration2} />

          <View style={styles.headerTop}>
            <View style={styles.greetingSection}>
              <Text style={styles.greetingLabel}>¡Hola!</Text>
              <Text style={styles.greetingName}>{user?.name || 'Usuario'}</Text>
            </View>
          </View>

          <Text style={styles.headerSubtitle}>¿Qué se te antoja hoy?</Text>

          {/* Search Bar */}
          <View style={styles.searchContainer}>
            <View style={styles.searchIconWrapper}>
              <Ionicons name="search" size={18} color={COLORS.textSecondary} />
            </View>
            <TextInput
              style={styles.searchInput}
              placeholder="Busca tu platillo favorito..."
              placeholderTextColor={COLORS.textLight}
              value={searchText}
              onChangeText={handleSearch}
            />
          </View>
        </View>

        {/* Categorías */}
        {categories.length > 0 && (
          <View style={styles.categoriesSection}>
            <Text style={styles.sectionTitle}>Categorías</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoriesContent}
            >
              {categories.map((category, idx) => {
                const categoryColor = category.color && category.color.startsWith('#')
                  ? category.color
                  : getColorByIndex(idx);
                const isSelected = selectedCategory === (category.id || category._id);

                return (
                  <TouchableOpacity
                    key={category.id || category._id}
                    style={styles.categoryButton}
                    onPress={() => handleCategoryChange(category.id || category._id)}
                  >
                    <View
                      style={[
                        styles.categoryIcon,
                        {
                          backgroundColor: isSelected ? categoryColor : categoryColor + '20',
                          borderWidth: isSelected ? 3 : 0,
                          borderColor: categoryColor
                        }
                      ]}
                    >
                      <Ionicons name="restaurant" size={28} color={categoryColor} />
                    </View>
                    <Text style={[
                      styles.categoryName,
                      isSelected && { color: categoryColor, fontWeight: '700' }
                    ]}>
                      {category.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* Platillos */}
        <View style={styles.dishesSection}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>
                {searchText ? 'Resultados de búsqueda' : 'Recomendados para ti'}
              </Text>
              <Text style={styles.dishCount}>
                {totalDishes > 0 ? `${dishes.length} de ${totalDishes} platillos` : 'Cargando...'}
              </Text>
            </View>
          </View>

          {dishes.length === 0 && !isLoading ? (
            <View style={styles.emptyContainer}>
              <View style={styles.emptyCircle}>
                <Text style={styles.emptyEmoji}>
                  <Ionicons name={searchText ? 'search' : 'restaurant'} size={40} color={COLORS.textLight} />
                </Text>
              </View>
              <Text style={styles.emptyTitle}>
                {searchText ? 'No encontramos resultados' : 'No hay platillos'}
              </Text>
              <Text style={styles.emptyText}>
                {searchText
                  ? 'Intenta con otro término de búsqueda'
                  : 'Pronto tendremos platillos deliciosos'}
              </Text>
            </View>
          ) : (
            <FlatList
              data={dishes}
              numColumns={2}
              keyExtractor={(item, index) => `${item.id || item._id || index}`}
              renderItem={({ item, index }) => (
                <DishCard3D
                  item={item}
                  index={index}
                  onPress={() => navigation.navigate('MenuDetail', { item })}
                  onAddToCart={handleAddToCart}
                />
              )}
              scrollEnabled={false}
              contentContainerStyle={styles.dishesGrid}
              onEndReached={loadMoreDishes}
              onEndReachedThreshold={0.5}
              ListFooterComponent={() => (
                loadingMore ? (
                  <View style={styles.loadingMoreContainer}>
                    <ActivityIndicator size="small" color={COLORS.primary} />
                    <Text style={styles.loadingMoreText}>Cargando más platillos...</Text>
                  </View>
                ) : null
              )}
            />
          )}
        </View>

        {/* Banner Promocional */}
        <View style={styles.promoBanner}>
          <View style={styles.promoContent}>
            <View style={styles.promoIconCircle}>
              <Ionicons name="gift" size={24} color={COLORS.accent} />
            </View>
            <View style={styles.promoTextContainer}>
              <Text style={styles.promoTitle}>Oferta Especial</Text>
              <Text style={styles.promoSubtitle}>20% OFF en tu primer pedido</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.promoButton}>
            <Text style={styles.promoButtonText}>Usar →</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Bottom navigation moved to app root (persistent tabs) */}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingBottom: 90,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
  loadingText: {
    marginTop: 20,
    fontSize: 16,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },

  // Header
  header: {
    backgroundColor: COLORS.white,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    position: 'relative',
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 6,
  },
  headerDecoration1: {
    position: 'absolute',
    top: -30,
    right: -30,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.primary + '08',
  },
  headerDecoration2: {
    position: 'absolute',
    bottom: -20,
    left: -40,
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.secondary + '08',
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    zIndex: 1,
  },
  greetingSection: {
    flex: 1,
  },
  greetingLabel: {
    fontSize: 15,
    color: COLORS.textSecondary,
    fontWeight: '500',
    marginBottom: 4,
  },
  greetingName: {
    fontSize: 26,
    fontWeight: '700',
    color: COLORS.text,
  },
  profileButton: {
    borderRadius: 14,
  },
  profileCircle: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  profileIcon: {
    fontSize: 26,
  },
  headerSubtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    marginBottom: 20,
    fontWeight: '500',
    zIndex: 1,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 56,
    borderWidth: 2,
    borderColor: COLORS.border,
    zIndex: 1,
  },
  searchIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  searchIcon: {
    fontSize: 18,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: COLORS.text,
    fontWeight: '500',
  },

  // Promo Banner
  promoBanner: {
    marginHorizontal: 20,
    marginTop: 24,
    backgroundColor: COLORS.accent + '20',
    borderRadius: 20,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 2,
    borderColor: COLORS.accent + '40',
  },
  promoContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  promoIconCircle: {
    width: 50,
    height: 50,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  promoIcon: {
    fontSize: 24,
  },
  promoTextContainer: {
    flex: 1,
  },
  promoTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 2,
  },
  promoSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  promoButton: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  promoButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.white,
  },

  // Categorías
  categoriesSection: {
    marginTop: 32,
    paddingLeft: 20,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 16,
  },
  categoriesContent: {
    paddingRight: 20,
    gap: 12,
  },
  categoryButton: {
    alignItems: 'center',
    minWidth: 80,
  },
  categoryIcon: {
    width: 68,
    height: 68,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  categoryEmoji: {
    fontSize: 32,
  },
  categoryName: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    textAlign: 'center',
  },

  // Platillos
  dishesSection: {
    marginTop: 32,
    paddingHorizontal: 20,
  },
  sectionHeader: {
    marginBottom: 16,
  },
  dishCount: {
    fontSize: 14,
    color: COLORS.textLight,
    fontWeight: '500',
    marginTop: 4,
  },
  dishesGrid: {
    justifyContent: 'space-between',
  },
  loadingMoreContainer: {
    width: '100%',
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingMoreText: {
    marginTop: 8,
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  dishCard: {
    width: (width - 56) / 2,
    backgroundColor: COLORS.white,
    borderRadius: 20,
    marginBottom: 16,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
    overflow: 'hidden',
  },
  dishCardPressed: {
    transform: [{ scale: 0.97 }],
  },
  newBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: COLORS.accent,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    zIndex: 10,
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  newBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.white,
  },
  dishImageContainer: {
    height: 140,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  dishImage: {
    width: '100%',
    height: '100%',
  },
  emojiCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dishEmoji: {
    fontSize: 52,
  },
  unavailableOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 5,
    borderRadius: 20,
  },
  unavailableText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 12,
  },
  dishDescription: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  restaurantInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 4,
  },
  restaurantName: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  timeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    gap: 4,
    marginLeft: 6,
  },
  timeText: {
    fontSize: 10,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  originalPrice: {
    fontSize: 12,
    color: COLORS.textLight,
    textDecorationLine: 'line-through',
  },
  addButtonDisabled: {
    opacity: 0.5,
  },
  decorativeDot: {
    position: 'absolute',
    top: 15,
    right: 15,
    width: 12,
    height: 12,
    borderRadius: 6,
    opacity: 0.5,
  },
  dishInfo: {
    padding: 14,
  },
  dishName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 10,
    height: 38,
    lineHeight: 19,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    marginRight: 8,
  },
  ratingStar: {
    fontSize: 13,
    marginRight: 4,
  },
  ratingText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  reviewCount: {
    fontSize: 13,
    color: COLORS.textLight,
    fontWeight: '500',
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceText: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.primary,
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  addButtonText: {
    color: COLORS.white,
    fontSize: 22,
    fontWeight: '700',
  },

  // Empty state
  emptyContainer: {
    paddingVertical: 60,
    alignItems: 'center',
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
  emptyEmoji: {
    fontSize: 48,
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
    paddingHorizontal: 40,
  },

  // Bottom Navigation
  bottomSpacer: {
    height: 20,
  },
  bottomNav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 75,
    backgroundColor: COLORS.white,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 10,
  },
  navItem: {
    justifyContent: 'center',
    alignItems: 'center',
    flex: 1,
  },
  navIconActive: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  navIconInactive: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  navIconText: {
    fontSize: 24,
  },
  navLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.textLight,
  },
  navLabelActive: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
});
