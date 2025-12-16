import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Image,
  ActivityIndicator,
  Linking,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '../../context/CartContext';
import { useAlert } from '../../context/AlertContext';
import { dishService, restaurantService } from '../../services/api';
import COLORS from '../../theme/colors';

export const MenuDetailScreen = ({ route, navigation }) => {
  const { item: initialItem } = route.params;
  const { addToCart } = useCart();
  const { showAlert } = useAlert();
  const [quantity, setQuantity] = useState(1);
  const [dish, setDish] = useState(initialItem);
  const [restaurant, setRestaurant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedCustomizations, setSelectedCustomizations] = useState({});

  useEffect(() => {
    loadDishDetails();
  }, [initialItem.id || initialItem._id]);

  const loadDishDetails = async () => {
    try {
      const dishId = initialItem.id || initialItem._id;
      const result = await dishService.getById(dishId);
      
      if (result.success && result.data) {
        setDish(result.data);
        
        // Cargar información del restaurante si está disponible
        if (result.data.restaurant) {
          setRestaurant(result.data.restaurant);
        } else if (result.data.restaurantId) {
          const restaurantResult = await restaurantService.getById(result.data.restaurantId);
          if (restaurantResult.success) {
            setRestaurant(restaurantResult.data);
          }
        }
      }
    } catch (error) {
      console.error('Error loading dish details:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCustomizationChange = (customizationId, optionId) => {
    setSelectedCustomizations(prev => ({
      ...prev,
      [customizationId]: optionId
    }));
  };

  const calculateTotal = () => {
    let total = (dish.price || 0) * quantity;
    
    // Agregar precio de customizaciones
    if (dish.customizations && Array.isArray(dish.customizations)) {
      dish.customizations.forEach(custom => {
        const selectedOption = custom.options?.find(opt => 
          opt.id === selectedCustomizations[custom.id] || 
          opt._id === selectedCustomizations[custom.id]
        );
        if (selectedOption && selectedOption.price) {
          total += selectedOption.price * quantity;
        }
      });
    }
    
    return total.toFixed(2);
  };

  const handleAddToCart = () => {
    if (!dish.isAvailable) {
      showAlert({
        title: 'No disponible',
        message: 'Este platillo no está disponible en este momento',
        type: 'error'
      });
      return;
    }

    addToCart(dish, quantity, selectedCustomizations);
    showAlert({
      title: '¡Agregado!',
      message: `${quantity}x ${dish.name}\nTotal: $${calculateTotal()}`,
      type: 'success',
      showCancel: true,
      confirmText: 'Ver carrito',
      cancelText: 'Seguir comprando',
      onConfirm: () => navigation.navigate('Cart')
    });
  };

  const handleCallRestaurant = () => {
    if (restaurant?.phone) {
      Linking.openURL(`tel:${restaurant.phone}`);
    }
  };

  const handleOpenWebsite = () => {
    if (restaurant?.website) {
      Linking.openURL(restaurant.website);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Cargando detalles...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const imageUri = dish.images && dish.images.length > 0 
    ? dish.images[0] 
    : dish.image || null;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header con imagen */}
        <View style={styles.headerImage}>
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.headerImageContent} resizeMode="cover" />
          ) : (
            <View style={styles.headerImagePlaceholder}>
              <Ionicons name="restaurant" size={80} color={COLORS.primary} />
            </View>
          )}
          
          <View style={styles.headerOverlay} />
          
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color={COLORS.text} />
          </TouchableOpacity>

          {dish.isPopular && (
            <View style={styles.popularBadge}>
              <Ionicons name="flame" size={16} color={COLORS.white} />
              <Text style={styles.popularBadgeText}>Popular</Text>
            </View>
          )}

          {!dish.isAvailable && (
            <View style={styles.unavailableBadge}>
              <Ionicons name="close-circle" size={20} color={COLORS.white} />
              <Text style={styles.unavailableBadgeText}>No disponible</Text>
            </View>
          )}
        </View>

        {/* Información del platillo */}
        <View style={styles.infoSection}>
          {/* Header con título y badges */}
          <View style={styles.headerInfo}>
            <View style={styles.titleRow}>
              <Text style={styles.dishTitle}>{dish.name}</Text>
              {dish.isNew && (
                <View style={styles.newBadge}>
                  <Ionicons name="sparkles" size={14} color={COLORS.white} />
                  <Text style={styles.newBadgeText}>NUEVO</Text>
                </View>
              )}
              {dish.isFeatured && (
                <View style={styles.featuredBadge}>
                  <Ionicons name="star" size={14} color={COLORS.white} />
                  <Text style={styles.featuredBadgeText}>DESTACADO</Text>
                </View>
              )}
            </View>

            <View style={styles.priceRow}>
              <View style={styles.priceTag}>
                {dish.originalPrice && dish.originalPrice > dish.price && (
                  <Text style={styles.originalPriceLabel}>
                    ${dish.originalPrice.toFixed(2)}
                  </Text>
                )}
                <Text style={styles.price}>${dish.price?.toFixed(2) || '0.00'}</Text>
                {dish.discount > 0 && (
                  <View style={styles.discountBadge}>
                    <Text style={styles.discountText}>-{dish.discount}%</Text>
                  </View>
                )}
              </View>

              <View style={styles.ratingBadge}>
                <Ionicons name="star" size={16} color={COLORS.warning} />
                <Text style={styles.ratingText}>{dish.rating?.toFixed(1) || '4.5'}</Text>
                <Text style={styles.reviewsText}>({dish.totalReviews || 0})</Text>
              </View>
            </View>
          </View>

          {/* Descripción */}
          {dish.description && (
            <View style={styles.descriptionCard}>
              <View style={styles.cardHeader}>
                <Ionicons name="document-text-outline" size={20} color={COLORS.primary} />
                <Text style={styles.cardTitle}>Descripción</Text>
              </View>
              <Text style={styles.descriptionText}>{dish.description}</Text>
            </View>
          )}

          {/* Información nutricional y detalles */}
          <View style={styles.detailsGrid}>
            {dish.calories && (
              <View style={styles.detailItem}>
                <Ionicons name="flame-outline" size={18} color={COLORS.error} />
                <Text style={styles.detailLabel}>Calorías</Text>
                <Text style={styles.detailValue}>{dish.calories}</Text>
              </View>
            )}
            {dish.preparationTime && (
              <View style={styles.detailItem}>
                <Ionicons name="time-outline" size={18} color={COLORS.primary} />
                <Text style={styles.detailLabel}>Tiempo</Text>
                <Text style={styles.detailValue}>{dish.preparationTime}</Text>
              </View>
            )}
            {dish.servingSize && (
              <View style={styles.detailItem}>
                <Ionicons name="people-outline" size={18} color={COLORS.success} />
                <Text style={styles.detailLabel}>Porciones</Text>
                <Text style={styles.detailValue}>{dish.servingSize}</Text>
              </View>
            )}
            {dish.stock !== undefined && dish.stock !== null && (
              <View style={styles.detailItem}>
                <Ionicons name="cube-outline" size={18} color={COLORS.warning} />
                <Text style={styles.detailLabel}>Stock</Text>
                <Text style={styles.detailValue}>{dish.stock}</Text>
              </View>
            )}
          </View>

          {/* Tags */}
          {dish.tags && dish.tags.length > 0 && (
            <View style={styles.tagsSection}>
              <Text style={styles.sectionTitle}>Etiquetas</Text>
              <View style={styles.tagsContainer}>
                {dish.tags.map((tag, index) => (
                  <View key={index} style={styles.tag}>
                    <Text style={styles.tagText}>{tag}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Alérgenos */}
          {dish.allergens && dish.allergens.length > 0 && (
            <View style={styles.allergensCard}>
              <View style={styles.cardHeader}>
                <Ionicons name="warning-outline" size={20} color={COLORS.error} />
                <Text style={styles.cardTitle}>Alérgenos</Text>
              </View>
              <View style={styles.allergensContainer}>
                {dish.allergens.map((allergen, index) => (
                  <View key={index} style={styles.allergenBadge}>
                    <Text style={styles.allergenText}>{allergen}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Customizaciones */}
          {dish.customizations && dish.customizations.length > 0 && (
            <View style={styles.customizationsSection}>
              <Text style={styles.sectionTitle}>Personaliza tu pedido</Text>
              {dish.customizations.map((custom) => (
                <View key={custom.id || custom._id} style={styles.customizationCard}>
                  <Text style={styles.customizationTitle}>
                    {custom.name} {custom.required && <Text style={styles.required}>*</Text>}
                  </Text>
                  {custom.options && custom.options.map((option) => {
                    const isSelected = selectedCustomizations[custom.id || custom._id] === (option.id || option._id);
                    return (
                      <TouchableOpacity
                        key={option.id || option._id}
                        style={[styles.optionItem, isSelected && styles.optionItemSelected]}
                        onPress={() => handleCustomizationChange(custom.id || custom._id, option.id || option._id)}
                      >
                        <View style={[styles.radioButton, isSelected && styles.radioButtonSelected]}>
                          {isSelected && <View style={styles.radioButtonInner} />}
                        </View>
                        <Text style={styles.optionName}>{option.name}</Text>
                        {option.price > 0 && (
                          <Text style={styles.optionPrice}>+${option.price.toFixed(2)}</Text>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ))}
            </View>
          )}

          {/* Información del restaurante */}
          {restaurant && (
            <View style={styles.restaurantCard}>
              <View style={styles.cardHeader}>
                <Ionicons name="restaurant" size={20} color={COLORS.primary} />
                <Text style={styles.cardTitle}>Restaurante</Text>
              </View>
              
              <View style={styles.restaurantHeader}>
                {restaurant.logo ? (
                  <Image source={{ uri: restaurant.logo }} style={styles.restaurantLogo} />
                ) : (
                  <View style={styles.restaurantLogoPlaceholder}>
                    <Ionicons name="restaurant" size={24} color={COLORS.primary} />
                  </View>
                )}
                <View style={styles.restaurantInfo}>
                  <Text style={styles.restaurantName}>{restaurant.name}</Text>
                  {restaurant.rating > 0 && (
                    <View style={styles.restaurantRating}>
                      <Ionicons name="star" size={14} color={COLORS.warning} />
                      <Text style={styles.restaurantRatingText}>
                        {restaurant.rating.toFixed(1)} ({restaurant.totalReviews || 0} reseñas)
                      </Text>
                    </View>
                  )}
                </View>
              </View>

              {restaurant.description && (
                <Text style={styles.restaurantDescription}>{restaurant.description}</Text>
              )}

              {restaurant.cuisineTypes && restaurant.cuisineTypes.length > 0 && (
                <View style={styles.cuisineTypes}>
                  {restaurant.cuisineTypes.map((type, index) => (
                    <View key={index} style={styles.cuisineTypeBadge}>
                      <Text style={styles.cuisineTypeText}>{type}</Text>
                    </View>
                  ))}
                </View>
              )}

              <View style={styles.restaurantDetails}>
                {restaurant.phone && (
                  <TouchableOpacity style={styles.restaurantDetailItem} onPress={handleCallRestaurant}>
                    <Ionicons name="call-outline" size={18} color={COLORS.primary} />
                    <Text style={styles.restaurantDetailText}>{restaurant.phone}</Text>
                  </TouchableOpacity>
                )}
                {restaurant.email && (
                  <View style={styles.restaurantDetailItem}>
                    <Ionicons name="mail-outline" size={18} color={COLORS.primary} />
                    <Text style={styles.restaurantDetailText}>{restaurant.email}</Text>
                  </View>
                )}
                {restaurant.address && (
                  <View style={styles.restaurantDetailItem}>
                    <Ionicons name="location-outline" size={18} color={COLORS.primary} />
                    <Text style={styles.restaurantDetailText} numberOfLines={2}>
                      {typeof restaurant.address === 'string' 
                        ? restaurant.address 
                        : `${restaurant.address.street || ''} ${restaurant.address.city || ''}`.trim()}
                    </Text>
                  </View>
                )}
                {restaurant.deliveryConfig && (
                  <View style={styles.deliveryInfo}>
                    <View style={styles.deliveryItem}>
                      <Ionicons name="bicycle-outline" size={16} color={COLORS.textSecondary} />
                      <Text style={styles.deliveryText}>
                        Envío: ${restaurant.deliveryConfig.deliveryFee || 0}
                      </Text>
                    </View>
                    {restaurant.deliveryConfig.estimatedDeliveryTime && (
                      <View style={styles.deliveryItem}>
                        <Ionicons name="time-outline" size={16} color={COLORS.textSecondary} />
                        <Text style={styles.deliveryText}>
                          {restaurant.deliveryConfig.estimatedDeliveryTime}
                        </Text>
                      </View>
                    )}
                    {restaurant.deliveryConfig.minOrderAmount && (
                      <View style={styles.deliveryItem}>
                        <Ionicons name="cash-outline" size={16} color={COLORS.textSecondary} />
                        <Text style={styles.deliveryText}>
                          Mínimo: ${restaurant.deliveryConfig.minOrderAmount}
                        </Text>
                      </View>
                    )}
                  </View>
                )}
                {restaurant.website && (
                  <TouchableOpacity style={styles.websiteButton} onPress={handleOpenWebsite}>
                    <Ionicons name="globe-outline" size={18} color={COLORS.primary} />
                    <Text style={styles.websiteText}>Visitar sitio web</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}

          <View style={styles.bottomSpacer} />
        </View>
      </ScrollView>

      {/* Footer */}
      <View style={styles.footer}>
        <View style={styles.quantitySection}>
          <Text style={styles.quantityLabel}>Cantidad</Text>
          <View style={styles.quantityContainer}>
            <TouchableOpacity
              style={styles.quantityButton}
              onPress={() => setQuantity(Math.max(1, quantity - 1))}
            >
              <Ionicons name="remove" size={20} color={COLORS.primary} />
            </TouchableOpacity>
            <Text style={styles.quantityText}>{quantity}</Text>
            <TouchableOpacity
              style={styles.quantityButton}
              onPress={() => setQuantity(quantity + 1)}
            >
              <Ionicons name="add" size={20} color={COLORS.primary} />
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.addToCartButton, !dish.isAvailable && styles.addToCartButtonDisabled]}
          onPress={handleAddToCart}
          disabled={!dish.isAvailable}
        >
          <Ionicons name="cart" size={20} color={COLORS.white} />
          <Text style={styles.addToCartText}>
            Agregar ${calculateTotal()}
          </Text>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  headerImage: {
    height: 320,
    position: 'relative',
    overflow: 'hidden',
  },
  headerImageContent: {
    width: '100%',
    height: '100%',
  },
  headerImagePlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: COLORS.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 100,
    background: 'linear-gradient(to top, rgba(0,0,0,0.5), transparent)',
  },
  backButton: {
    position: 'absolute',
    top: 20,
    left: 20,
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    zIndex: 10,
  },
  popularBadge: {
    position: 'absolute',
    top: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.error,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    gap: 4,
    zIndex: 10,
  },
  popularBadgeText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },
  unavailableBadge: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    gap: 8,
    zIndex: 10,
  },
  unavailableBadgeText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
  },
  infoSection: {
    padding: 20,
    marginTop: -20,
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
  },
  headerInfo: {
    marginBottom: 20,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: 16,
    gap: 8,
  },
  dishTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: COLORS.text,
    flex: 1,
    minWidth: '60%',
  },
  newBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.accent,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    gap: 4,
  },
  newBadgeText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '700',
  },
  featuredBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.warning,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    gap: 4,
  },
  featuredBadgeText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '700',
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceTag: {
    backgroundColor: COLORS.white,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    position: 'relative',
  },
  originalPriceLabel: {
    fontSize: 12,
    color: COLORS.textLight,
    textDecorationLine: 'line-through',
    marginBottom: 2,
  },
  price: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.primary,
  },
  discountBadge: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: COLORS.error,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  discountText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '700',
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    gap: 4,
  },
  ratingText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  reviewsText: {
    fontSize: 13,
    color: COLORS.textLight,
  },
  descriptionCard: {
    backgroundColor: COLORS.white,
    padding: 16,
    borderRadius: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  descriptionText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 22,
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  detailItem: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: COLORS.white,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    gap: 8,
  },
  detailLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  tagsSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 12,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    backgroundColor: COLORS.primary + '20',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
  },
  tagText: {
    fontSize: 12,
    color: COLORS.primary,
    fontWeight: '600',
  },
  allergensCard: {
    backgroundColor: COLORS.white,
    padding: 16,
    borderRadius: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  allergensContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  allergenBadge: {
    backgroundColor: COLORS.error + '20',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
  },
  allergenText: {
    fontSize: 12,
    color: COLORS.error,
    fontWeight: '600',
  },
  customizationsSection: {
    marginBottom: 20,
  },
  customizationCard: {
    backgroundColor: COLORS.white,
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  customizationTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 12,
  },
  required: {
    color: COLORS.error,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  optionItemSelected: {
    backgroundColor: COLORS.primary + '10',
    borderRadius: 8,
    paddingHorizontal: 8,
  },
  radioButton: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioButtonSelected: {
    borderColor: COLORS.primary,
  },
  radioButtonInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
  },
  optionName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  optionPrice: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.primary,
  },
  restaurantCard: {
    backgroundColor: COLORS.white,
    padding: 16,
    borderRadius: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  restaurantHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  restaurantLogo: {
    width: 60,
    height: 60,
    borderRadius: 12,
  },
  restaurantLogoPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 12,
    backgroundColor: COLORS.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
  },
  restaurantInfo: {
    flex: 1,
  },
  restaurantName: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  restaurantRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  restaurantRatingText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  restaurantDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginBottom: 12,
  },
  cuisineTypes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  cuisineTypeBadge: {
    backgroundColor: COLORS.background,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
  },
  cuisineTypeText: {
    fontSize: 12,
    color: COLORS.text,
    fontWeight: '500',
  },
  restaurantDetails: {
    gap: 12,
  },
  restaurantDetailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  restaurantDetailText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  deliveryInfo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 8,
  },
  deliveryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  deliveryText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  websiteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary + '10',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    gap: 8,
    marginTop: 8,
  },
  websiteText: {
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: '600',
  },
  bottomSpacer: {
    height: 20,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 8,
  },
  quantitySection: {
    alignItems: 'center',
  },
  quantityLabel: {
    fontSize: 11,
    color: COLORS.textLight,
    marginBottom: 6,
    fontWeight: '600',
  },
  quantityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  quantityButton: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: COLORS.white,
  },
  quantityText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginHorizontal: 16,
    minWidth: 24,
    textAlign: 'center',
  },
  addToCartButton: {
    flex: 1,
    flexDirection: 'row',
    paddingVertical: 16,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    gap: 8,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  addToCartButtonDisabled: {
    backgroundColor: COLORS.textLight,
    opacity: 0.6,
  },
  addToCartText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
});
