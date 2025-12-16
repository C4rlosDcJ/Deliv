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
  TextInput,
  Alert,
  Image,
  Platform,
  Switch,
  RefreshControl,
  SafeAreaView,
  StatusBar,
  Dimensions,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { dishService, myService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import COLORS from '../../theme/colors';

const { width } = Dimensions.get('window');

const OwnerDishesScreen = () => {
  const { user } = useAuth();
  const [dishes, setDishes] = useState([]);
  const [filteredDishes, setFilteredDishes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [restaurants, setRestaurants] = useState([]);
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string | null>(null);
  const [selectedRestaurantName, setSelectedRestaurantName] = useState('');
  const [pickerVisible, setPickerVisible] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [available, setAvailable] = useState(true);
  const [images, setImages] = useState<any[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    initData();
  }, [user]);

  useEffect(() => {
    filterDishes();
  }, [searchQuery, dishes]);

  const filterDishes = () => {
    if (!searchQuery.trim()) {
      setFilteredDishes(dishes);
      return;
    }
    const query = searchQuery.toLowerCase();
    const filtered = dishes.filter(
      (d: any) =>
        d.name?.toLowerCase().includes(query) ||
        d.description?.toLowerCase().includes(query) ||
        d.category?.toLowerCase().includes(query)
    );
    setFilteredDishes(filtered);
  };

  const initData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await myService.getMyRestaurants();
      if (res.success) {
        const rests = res.data.restaurants || [];
        setRestaurants(rests);
        if (rests.length > 0) {
          const preferred = rests[0].id || rests[0]._id;
          setSelectedRestaurantId(preferred);
          setSelectedRestaurantName(rests[0].name || '');
          await fetchDishes(preferred);
        }
      } else {
        Alert.alert('Error', res.error || 'No se pudieron cargar los restaurantes');
      }
    } catch (error) {
      console.error('Error:', error);
      Alert.alert('Error', 'Error al cargar los restaurantes');
    } finally {
      setLoading(false);
    }
  };

  const fetchDishes = async (restaurantId?: string) => {
    const rid = restaurantId || selectedRestaurantId;
    if (!rid) return;
    setLoading(true);
    try {
      const res = await dishService.getByRestaurant(rid);
      if (res.success) {
        const dishesList = res.data.dishes || [];
        setDishes(dishesList);
        setFilteredDishes(dishesList);
      } else {
        Alert.alert('Error', res.error || 'No se pudieron obtener platillos');
      }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchDishes();
    setRefreshing(false);
  }, [selectedRestaurantId]);

  const openCreate = () => {
    if (!selectedRestaurantId) {
      Alert.alert('Error', 'Selecciona un restaurante primero');
      return;
    }
    setIsEditing(false);
    setEditId(null);
    setName('');
    setPrice('');
    setDescription('');
    setCategory('');
    setAvailable(true);
    setImages([]);
    setModalVisible(true);
  };

  const openEdit = (d: any) => {
    setIsEditing(true);
    setEditId(d.id || d._id);
    setName(d.name || '');
    setPrice(String(d.price || ''));
    setDescription(d.description || '');
    setCategory(d.category || '');
    setAvailable(d.isAvailable !== false);
    const imgs: any[] = [];
    if (d.images && Array.isArray(d.images)) {
      d.images.forEach((u: string) => imgs.push({ uri: u }));
    } else if (d.image) {
      imgs.push({ uri: d.image });
    }
    setImages(imgs);
    setModalVisible(true);
  };

  const handleSubmit = async () => {
    if (!name || !price) {
      Alert.alert('Error', 'Nombre y precio son requeridos');
      return;
    }

    setSubmitting(true);
    const payload: any = {
      name,
      price: parseFloat(price),
      description,
      category,
      isAvailable: available,
    };

    const newImages = images.filter((i) => i && i.uri && !String(i.uri).startsWith('http'));
    const existingImages = images
      .filter((i) => i && i.uri && String(i.uri).startsWith('http'))
      .map((i) => i.uri);
    if (newImages.length > 0) payload.images = newImages;
    if (existingImages.length > 0) payload.existingImages = existingImages;

    let res;
    try {
      if (isEditing && editId) {
        res = await dishService.updateDish(editId, payload);
      } else {
        if (!selectedRestaurantId) {
          Alert.alert('Error', 'Selecciona un restaurante');
          setSubmitting(false);
          return;
        }
        res = await dishService.createDish(selectedRestaurantId, payload);
      }

      if (res.success) {
        Alert.alert('Éxito', isEditing ? 'Platillo actualizado' : 'Platillo creado');
        setModalVisible(false);
        fetchDishes();
      } else {
        Alert.alert('Error', res.error || 'Operación falló');
      }
    } catch (error) {
      Alert.alert('Error', 'Error al guardar el platillo');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert('Confirmar', '¿Eliminar platillo?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          const res = await dishService.deleteDish(id);
          if (res.success) {
            Alert.alert('Eliminado', 'Platillo eliminado');
            fetchDishes();
          } else {
            Alert.alert('Error', res.error || 'No se pudo eliminar');
          }
        },
      },
    ]);
  };

  const pickImages = async () => {
    const res = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!res.granted) {
      Alert.alert('Permisos', 'Necesito permiso para acceder a las fotos');
      return;
    }
    const pick = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
      allowsMultipleSelection: true,
    });
    if (!pick.canceled) {
      const selected = pick.assets || [];
      const mapped = selected.map((p) => {
        const uri = p.uri;
        const name = uri.split('/').pop();
        const type = 'image/jpeg';
        return {
          uri: Platform.OS === 'android' ? uri : uri.replace('file://', ''),
          name,
          type,
        };
      });
      setImages((prev) => [...prev, ...mapped]);
    }
  };

  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Cargando...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (restaurants.length === 0 && !loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <View style={styles.emptyIconCircle}>
            <Ionicons name="restaurant-outline" size={48} color={COLORS.primary} />
          </View>
          <Text style={styles.title}>No tienes restaurante asignado</Text>
          <Text style={styles.subtitle}>
            Contacta al administrador para que te asigne un restaurante.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />

      {/* Header con estilo del HomeScreen */}
      <View style={styles.header}>
        <View style={styles.headerDecoration1} />
        <View style={styles.headerDecoration2} />

        <View style={styles.headerContent}>
          <View style={styles.headerTop}>
            <View style={styles.greetingSection}>
              <Text style={styles.greetingLabel}>Gestión de Platillos</Text>
              <Text style={styles.greetingName}>{selectedRestaurantName || 'Restaurante'}</Text>
            </View>
            <TouchableOpacity style={styles.addButton} onPress={openCreate}>
              <View style={styles.addButtonCircle}>
                <Ionicons name="add" size={24} color={COLORS.white} />
              </View>
            </TouchableOpacity>
          </View>

          {restaurants.length > 1 && (
            <TouchableOpacity
              style={styles.restaurantSelector}
              onPress={() => setPickerVisible(true)}
            >
              <Ionicons name="restaurant" size={18} color={COLORS.primary} />
              <Text style={styles.restaurantSelectorText} numberOfLines={1}>
                {selectedRestaurantName || 'Seleccionar restaurante'}
              </Text>
              <Ionicons name="chevron-down" size={18} color={COLORS.textSecondary} />
            </TouchableOpacity>
          )}

          {/* Búsqueda */}
          <View style={styles.searchContainer}>
            <View style={styles.searchIconWrapper}>
              <Ionicons name="search" size={18} color={COLORS.textSecondary} />
            </View>
            <TextInput
              style={styles.searchInput}
              placeholder="Buscar platillos..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholderTextColor={COLORS.textLight}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearButton}>
                <Ionicons name="close-circle" size={20} color={COLORS.textSecondary} />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>

      {/* Lista de platillos */}
      {loading && !refreshing ? (
        <View style={styles.loadingContainer}>
          <View style={styles.loadingCircle}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
          <Text style={styles.loadingText}>Cargando platillos...</Text>
        </View>
      ) : filteredDishes.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyCircle}>
            <Ionicons name="fast-food-outline" size={48} color={COLORS.textSecondary} />
          </View>
          <Text style={styles.emptyTitle}>
            {searchQuery ? 'No se encontraron platillos' : 'No hay platillos'}
          </Text>
          <Text style={styles.emptyText}>
            {searchQuery
              ? 'Intenta con otro término de búsqueda'
              : 'Crea tu primer platillo para comenzar'}
          </Text>
          {!searchQuery && (
            <TouchableOpacity style={styles.emptyButton} onPress={openCreate}>
              <Ionicons name="add-circle" size={20} color={COLORS.white} style={{ marginRight: 8 }} />
              <Text style={styles.emptyButtonText}>Crear Platillo</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <FlatList
          data={filteredDishes}
          keyExtractor={(item: any, index) => `${item.id || item._id || index}`}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          numColumns={2}
          columnWrapperStyle={styles.row}
          renderItem={({ item }: any) => {
            const imageUri = item.images && item.images.length > 0 ? item.images[0] : item.image;
            return (
              <View style={styles.dishCard}>
                <TouchableOpacity
                  style={styles.dishImageContainer}
                  onPress={() => openEdit(item)}
                  activeOpacity={0.9}
                >
                  {imageUri ? (
                    <Image source={{ uri: imageUri }} style={styles.dishImage} />
                  ) : (
                    <View style={styles.dishImagePlaceholder}>
                      <Ionicons name="restaurant" size={32} color={COLORS.primary} />
                    </View>
                  )}
                  {!item.isAvailable && (
                    <View style={styles.unavailableBadge}>
                      <Ionicons name="close-circle" size={16} color={COLORS.white} />
                      <Text style={styles.unavailableText}>No disponible</Text>
                    </View>
                  )}
                  <View style={styles.dishActionsOverlay}>
                    <TouchableOpacity
                      style={styles.actionButton}
                      onPress={() => openEdit(item)}
                    >
                      <Ionicons name="create-outline" size={18} color={COLORS.white} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.actionButton, styles.deleteActionButton]}
                      onPress={() => handleDelete(item.id || item._id)}
                    >
                      <Ionicons name="trash-outline" size={18} color={COLORS.white} />
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>

                <View style={styles.dishInfo}>
                  <Text style={styles.dishName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  {item.description && (
                    <Text style={styles.dishDescription} numberOfLines={2}>
                      {item.description}
                    </Text>
                  )}
                  <View style={styles.dishMeta}>
                    <View style={styles.priceBadge}>
                      <Text style={styles.priceText}>${(item.price || 0).toFixed(2)}</Text>
                    </View>
                    {item.category && (
                      <View style={styles.categoryBadge}>
                        <Ionicons name="pricetag-outline" size={12} color={COLORS.textSecondary} />
                        <Text style={styles.categoryText}>{item.category}</Text>
                      </View>
                    )}
                  </View>
                </View>
              </View>
            );
          }}
        />
      )}

      {/* Modal de selección de restaurante */}
      <Modal visible={pickerVisible} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.pickerContainer}>
          <View style={styles.pickerHeader}>
            <Text style={styles.pickerTitle}>Seleccionar Restaurante</Text>
            <TouchableOpacity onPress={() => setPickerVisible(false)} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>
          <FlatList
            data={restaurants}
            keyExtractor={(item: any) => `${item.id || item._id}`}
            renderItem={({ item }: any) => (
              <TouchableOpacity
                style={styles.restaurantOption}
                onPress={() => {
                  setSelectedRestaurantId(item.id || item._id);
                  setSelectedRestaurantName(item.name);
                  setPickerVisible(false);
                  fetchDishes(item.id || item._id);
                }}
              >
                <View style={styles.restaurantOptionIcon}>
                  <Ionicons name="restaurant" size={24} color={COLORS.primary} />
                </View>
                <View style={styles.restaurantOptionInfo}>
                  <Text style={styles.restaurantOptionName}>{item.name}</Text>
                  {item.phone && (
                    <View style={styles.restaurantOptionMeta}>
                      <Ionicons name="call-outline" size={14} color={COLORS.textSecondary} />
                      <Text style={styles.restaurantOptionPhone}>{item.phone}</Text>
                    </View>
                  )}
                </View>
                <Ionicons name="chevron-forward" size={20} color={COLORS.textLight} />
              </TouchableOpacity>
            )}
          />
        </View>
      </Modal>

      {/* Modal de crear/editar platillo */}
      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
        <ScrollView contentContainerStyle={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {isEditing ? 'Editar Platillo' : 'Nuevo Platillo'}
            </Text>
            <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>
              <Ionicons name="restaurant-outline" size={16} color={COLORS.textSecondary} /> Nombre *
            </Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Nombre del platillo"
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>
              <Ionicons name="cash-outline" size={16} color={COLORS.textSecondary} /> Precio *
            </Text>
            <TextInput
              style={styles.input}
              value={price}
              onChangeText={setPrice}
              keyboardType="numeric"
              placeholder="0.00"
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>
              <Ionicons name="document-text-outline" size={16} color={COLORS.textSecondary} /> Descripción
            </Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={description}
              onChangeText={setDescription}
              placeholder="Descripción del platillo"
              multiline
              numberOfLines={4}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>
              <Ionicons name="pricetag-outline" size={16} color={COLORS.textSecondary} /> Categoría
            </Text>
            <TextInput
              style={styles.input}
              value={category}
              onChangeText={setCategory}
              placeholder="Ej: Entrada, Principal, Postre"
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>
              <Ionicons name="images-outline" size={16} color={COLORS.textSecondary} /> Imágenes
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.imagesContainer}
            >
              {images.map((img, idx) => (
                <View key={idx} style={styles.imageItem}>
                  <Image source={{ uri: img.uri }} style={styles.previewImage} />
                  <TouchableOpacity
                    style={styles.removeImageButton}
                    onPress={() => {
                      const copy = [...images];
                      copy.splice(idx, 1);
                      setImages(copy);
                    }}
                  >
                    <Ionicons name="close-circle" size={24} color={COLORS.white} />
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
            <TouchableOpacity style={styles.addImageButton} onPress={pickImages}>
              <Ionicons name="camera-outline" size={20} color={COLORS.primary} />
              <Text style={styles.addImageButtonText}>Agregar Imágenes</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.formGroup}>
            <View style={styles.toggleContainer}>
              <View style={styles.toggleLabelContainer}>
                <Ionicons name="checkmark-circle-outline" size={20} color={COLORS.textSecondary} />
                <Text style={styles.label}>Disponible</Text>
              </View>
              <Switch
                value={available}
                onValueChange={setAvailable}
                trackColor={{ false: '#D1D5DB', true: COLORS.primary }}
                thumbColor={available ? COLORS.white : '#F3F4F6'}
              />
            </View>
            <Text style={styles.toggleLabel}>
              {available ? 'El platillo está disponible' : 'El platillo no está disponible'}
            </Text>
          </View>

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
              onPress={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <>
                  <Ionicons name="checkmark-circle" size={20} color={COLORS.white} />
                  <Text style={styles.submitButtonText}>
                    {isEditing ? 'Guardar Cambios' : 'Crear Platillo'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setModalVisible(false)}
            >
              <Ionicons name="close-circle-outline" size={20} color={COLORS.textSecondary} />
              <Text style={styles.cancelButtonText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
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
    padding: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
    marginTop: 16,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  // Header estilo HomeScreen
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
  headerContent: {
    zIndex: 1,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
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
  addButton: {
    marginLeft: 12,
  },
  addButtonCircle: {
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
  restaurantSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  restaurantSelectorText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
    fontWeight: '600',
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
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: COLORS.text,
    fontWeight: '500',
  },
  clearButton: {
    padding: 4,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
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
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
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
  emptyIconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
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
    marginBottom: 24,
    paddingHorizontal: 40,
  },
  emptyButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  emptyButtonText: {
    color: COLORS.white,
    fontWeight: '600',
    fontSize: 16,
  },
  listContent: {
    padding: 16,
    paddingBottom: 100,
  },
  row: {
    justifyContent: 'space-between',
  },
  dishCard: {
    width: (width - 48) / 2,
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
  dishImageContainer: {
    position: 'relative',
    height: 140,
  },
  dishImage: {
    width: '100%',
    height: '100%',
    backgroundColor: COLORS.background,
  },
  dishImagePlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: COLORS.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
  },
  unavailableBadge: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#EF4444',
    paddingVertical: 6,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  unavailableText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '600',
  },
  dishActionsOverlay: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    gap: 6,
  },
  actionButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteActionButton: {
    backgroundColor: 'rgba(239, 68, 68, 0.8)',
  },
  dishInfo: {
    padding: 12,
  },
  dishName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  dishDescription: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 8,
    lineHeight: 16,
  },
  dishMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  priceBadge: {
    backgroundColor: COLORS.primary + '20',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  priceText: {
    color: COLORS.primary,
    fontWeight: '700',
    fontSize: 14,
  },
  categoryBadge: {
    backgroundColor: COLORS.background,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  categoryText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  pickerContainer: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  pickerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  restaurantOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 12,
  },
  restaurantOptionIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
  },
  restaurantOptionInfo: {
    flex: 1,
  },
  restaurantOptionName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 4,
  },
  restaurantOptionMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  restaurantOptionPhone: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  modalContent: {
    padding: 20,
    backgroundColor: COLORS.white,
    flexGrow: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.text,
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    borderRadius: 12,
    fontSize: 16,
    backgroundColor: COLORS.white,
    color: COLORS.text,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  imagesContainer: {
    marginVertical: 8,
  },
  imageItem: {
    position: 'relative',
    marginRight: 12,
  },
  previewImage: {
    width: 120,
    height: 120,
    borderRadius: 12,
    backgroundColor: COLORS.background,
  },
  removeImageButton: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: '#EF4444',
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addImageButton: {
    backgroundColor: COLORS.background,
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  addImageButtonText: {
    color: COLORS.text,
    fontWeight: '600',
    fontSize: 14,
  },
  toggleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  toggleLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  toggleLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  modalActions: {
    marginTop: 20,
    gap: 12,
  },
  submitButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: COLORS.white,
    fontWeight: '600',
    fontSize: 16,
  },
  cancelButton: {
    backgroundColor: COLORS.background,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  cancelButtonText: {
    color: COLORS.textSecondary,
    fontWeight: '600',
    fontSize: 16,
  },
});

export default OwnerDishesScreen;
