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
  RefreshControl,
  SafeAreaView,
  StatusBar,
  Switch,
  Dimensions,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { adminRestaurantService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import COLORS from '../../theme/colors';

const { width } = Dimensions.get('window');

const AdminRestaurantsScreen = () => {
  const { user } = useAuth();
  const [restaurants, setRestaurants] = useState([]);
  const [filteredRestaurants, setFilteredRestaurants] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  // Campos básicos
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [logo, setLogo] = useState('');
  const [coverImage, setCoverImage] = useState('');

  // Dirección
  const [addressStreet, setAddressStreet] = useState('');
  const [addressExterior, setAddressExterior] = useState('');
  const [addressInterior, setAddressInterior] = useState('');
  const [addressNeighborhood, setAddressNeighborhood] = useState('');
  const [addressCity, setAddressCity] = useState('');
  const [addressState, setAddressState] = useState('');
  const [addressZipCode, setAddressZipCode] = useState('');
  const [addressCountry, setAddressCountry] = useState('México');
  const [coordinatesLat, setCoordinatesLat] = useState('');
  const [coordinatesLng, setCoordinatesLng] = useState('');

  // Estado y configuración
  const [isActive, setIsActive] = useState(true);
  const [isOpen, setIsOpen] = useState(false);

  // Delivery Config
  const [hasDelivery, setHasDelivery] = useState(true);
  const [deliveryRadius, setDeliveryRadius] = useState('5');
  const [deliveryFee, setDeliveryFee] = useState('30');
  const [minOrderAmount, setMinOrderAmount] = useState('100');
  const [estimatedDeliveryTime, setEstimatedDeliveryTime] = useState('30-45 min');

  // Otros
  const [cuisineTypes, setCuisineTypes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchRestaurants();
  }, []);

  useEffect(() => {
    filterRestaurants();
  }, [searchQuery, restaurants]);

  const filterRestaurants = () => {
    if (!searchQuery.trim()) {
      setFilteredRestaurants(restaurants);
      return;
    }
    const query = searchQuery.toLowerCase();
    const filtered = restaurants.filter(
      (r: any) =>
        r.name?.toLowerCase().includes(query) ||
        r.description?.toLowerCase().includes(query) ||
        r.phone?.toLowerCase().includes(query) ||
        r.email?.toLowerCase().includes(query) ||
        (r.address && typeof r.address === 'object' && r.address.city?.toLowerCase().includes(query))
    );
    setFilteredRestaurants(filtered);
  };

  const fetchRestaurants = async () => {
    setLoading(true);
    const res = await adminRestaurantService.getRestaurants();
    setLoading(false);
    if (res.success) {
      const restaurantsList = Array.isArray(res.data) ? res.data : [];
      setRestaurants(restaurantsList);
      setFilteredRestaurants(restaurantsList);
    } else {
      Alert.alert('Error', res.error || 'No se pudieron obtener restaurantes');
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchRestaurants();
    setRefreshing(false);
  }, []);

  const openCreate = () => {
    setIsEditing(false);
    setEditId(null);
    resetForm();
    setModalVisible(true);
  };

  const resetForm = () => {
    setName('');
    setDescription('');
    setPhone('');
    setEmail('');
    setWebsite('');
    setLogo('');
    setCoverImage('');
    setAddressStreet('');
    setAddressExterior('');
    setAddressInterior('');
    setAddressNeighborhood('');
    setAddressCity('');
    setAddressState('');
    setAddressZipCode('');
    setAddressCountry('México');
    setCoordinatesLat('');
    setCoordinatesLng('');
    setIsActive(true);
    setIsOpen(false);
    setHasDelivery(true);
    setDeliveryRadius('5');
    setDeliveryFee('30');
    setMinOrderAmount('100');
    setEstimatedDeliveryTime('30-45 min');
    setCuisineTypes('');
  };

  const openEdit = (r: any) => {
    setIsEditing(true);
    setEditId(r.id || r._id);
    setName(r.name || '');
    setDescription(r.description || '');
    setPhone(r.phone || '');
    setEmail(r.email || '');
    setWebsite(r.website || '');
    setLogo(r.logo || '');
    setCoverImage(r.coverImage || '');
    
    // Dirección
    if (r.address && typeof r.address === 'object') {
      setAddressStreet(r.address.street || r.address.label || '');
      setAddressExterior(r.address.exteriorNumber || '');
      setAddressInterior(r.address.interiorNumber || '');
      setAddressNeighborhood(r.address.neighborhood || '');
      setAddressCity(r.address.city || '');
      setAddressState(r.address.state || '');
      setAddressZipCode(r.address.zipCode || '');
      setAddressCountry(r.address.country || 'México');
    } else if (typeof r.address === 'string') {
      setAddressStreet(r.address);
    }
    
    // Coordenadas
    if (r.location && r.location.coordinates && Array.isArray(r.location.coordinates)) {
      setCoordinatesLng(String(r.location.coordinates[0] || ''));
      setCoordinatesLat(String(r.location.coordinates[1] || ''));
    }
    
    setIsActive(r.isActive !== false);
    setIsOpen(r.isOpen || false);
    
    // Delivery Config
    if (r.deliveryConfig) {
      setHasDelivery(r.deliveryConfig.hasDelivery !== false);
      setDeliveryRadius(String(r.deliveryConfig.deliveryRadius || '5'));
      setDeliveryFee(String(r.deliveryConfig.deliveryFee || '30'));
      setMinOrderAmount(String(r.deliveryConfig.minOrderAmount || '100'));
      setEstimatedDeliveryTime(r.deliveryConfig.estimatedDeliveryTime || '30-45 min');
    }
    
    setCuisineTypes(Array.isArray(r.cuisineTypes) ? r.cuisineTypes.join(', ') : '');
    setModalVisible(true);
  };

  const handleSubmit = async () => {
    if (!name || !phone) {
      Alert.alert('Error', 'Nombre y teléfono son requeridos');
      return;
    }

    setSubmitting(true);
    
    const address: any = {
      street: addressStreet,
      exteriorNumber: addressExterior,
      interiorNumber: addressInterior,
      neighborhood: addressNeighborhood,
      city: addressCity,
      state: addressState,
      zipCode: addressZipCode,
      country: addressCountry,
    };

    const coordinates = [];
    if (coordinatesLng && coordinatesLat) {
      coordinates.push(parseFloat(coordinatesLng), parseFloat(coordinatesLat));
    } else {
      coordinates.push(0, 0);
    }

    const payload: any = {
      name,
      description,
      phone,
      email,
      website,
      logo,
      coverImage,
      address,
      coordinates,
      isActive,
      isOpen,
      deliveryConfig: {
        hasDelivery,
        deliveryRadius: parseFloat(deliveryRadius) || 5,
        deliveryFee: parseFloat(deliveryFee) || 30,
        minOrderAmount: parseFloat(minOrderAmount) || 100,
        estimatedDeliveryTime,
      },
      cuisineTypes: cuisineTypes ? cuisineTypes.split(',').map((t) => t.trim()).filter((t) => t) : [],
    };

    let res;
    if (isEditing && editId) {
      res = await adminRestaurantService.updateRestaurant(editId, payload);
    } else {
      res = await adminRestaurantService.createRestaurant(payload);
    }

    setSubmitting(false);
    if (res.success) {
      Alert.alert('Éxito', isEditing ? 'Restaurante actualizado' : 'Restaurante creado');
      setModalVisible(false);
      fetchRestaurants();
    } else {
      Alert.alert('Error', res.error || 'Operación falló');
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert('Confirmar', '¿Eliminar restaurante?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          const res = await adminRestaurantService.deleteRestaurant(id);
          if (res.success) {
            Alert.alert('Eliminado', 'Restaurante eliminado');
            fetchRestaurants();
          } else {
            Alert.alert('Error', res.error || 'No se pudo eliminar');
          }
        },
      },
    ]);
  };

  if (!user || user.role !== 'admin') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <Ionicons name="lock-closed" size={48} color={COLORS.error} />
          <Text style={styles.title}>Acceso denegado</Text>
          <Text style={styles.subtitle}>Solo administradores pueden acceder a esta pantalla.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerDecoration1} />
        <View style={styles.headerDecoration2} />

        <View style={styles.headerContent}>
          <View style={styles.headerTop}>
            <View style={styles.greetingSection}>
              <Text style={styles.greetingLabel}>Gestión de Restaurantes</Text>
              <Text style={styles.greetingName}>{filteredRestaurants.length} restaurante(s)</Text>
            </View>
            <TouchableOpacity style={styles.addButton} onPress={openCreate}>
              <View style={styles.addButtonCircle}>
                <Ionicons name="add" size={24} color={COLORS.white} />
              </View>
            </TouchableOpacity>
          </View>

          {/* Búsqueda */}
          <View style={styles.searchContainer}>
            <View style={styles.searchIconWrapper}>
              <Ionicons name="search" size={18} color={COLORS.textSecondary} />
            </View>
            <TextInput
              style={styles.searchInput}
              placeholder="Buscar restaurantes..."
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

      {/* Lista de restaurantes */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <View style={styles.loadingCircle}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
          <Text style={styles.loadingText}>Cargando restaurantes...</Text>
        </View>
      ) : filteredRestaurants.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyCircle}>
            <Ionicons name="restaurant-outline" size={48} color={COLORS.textSecondary} />
          </View>
          <Text style={styles.emptyTitle}>
            {searchQuery ? 'No se encontraron restaurantes' : 'No hay restaurantes'}
          </Text>
          <Text style={styles.emptyText}>
            {searchQuery ? 'Intenta con otro término de búsqueda' : 'Crea tu primer restaurante para comenzar'}
          </Text>
          {!searchQuery && (
            <TouchableOpacity style={styles.emptyButton} onPress={openCreate}>
              <Ionicons name="add-circle" size={20} color={COLORS.white} style={{ marginRight: 8 }} />
              <Text style={styles.emptyButtonText}>Crear Restaurante</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <FlatList
          data={filteredRestaurants}
          keyExtractor={(item: any) => `${item.id || item._id}`}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          numColumns={2}
          columnWrapperStyle={styles.row}
          renderItem={({ item }: any) => {
            const imageUri = item.coverImage || item.logo || item.image;
            const addressText =
              item.address && typeof item.address === 'object'
                ? `${item.address.city || ''}${item.address.city && item.address.street ? ', ' : ''}${item.address.street || item.address.label || ''}`
                : item.address || '';
            return (
              <View style={styles.restaurantCard}>
                <TouchableOpacity
                  style={styles.restaurantImageContainer}
                  onPress={() => openEdit(item)}
                  activeOpacity={0.9}
                >
                  {imageUri ? (
                    <Image source={{ uri: imageUri }} style={styles.restaurantImage} />
                  ) : (
                    <View style={styles.restaurantImagePlaceholder}>
                      <Ionicons name="restaurant" size={32} color={COLORS.primary} />
                    </View>
                  )}
                  {item.isActive === false && (
                    <View style={styles.inactiveBadge}>
                      <Ionicons name="close-circle" size={16} color={COLORS.white} />
                      <Text style={styles.inactiveText}>Inactivo</Text>
                    </View>
                  )}
                  {item.isOpen && (
                    <View style={styles.openBadge}>
                      <Ionicons name="checkmark-circle" size={16} color={COLORS.white} />
                      <Text style={styles.openText}>Abierto</Text>
                    </View>
                  )}
                  <View style={styles.restaurantActionsOverlay}>
                    <TouchableOpacity style={styles.actionButton} onPress={() => openEdit(item)}>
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

                <View style={styles.restaurantInfo}>
                  <Text style={styles.restaurantName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  {item.description && (
                    <Text style={styles.restaurantDescription} numberOfLines={2}>
                      {item.description}
                    </Text>
                  )}
                  <View style={styles.restaurantMeta}>
                    {item.phone && (
                      <View style={styles.metaItem}>
                        <Ionicons name="call-outline" size={12} color={COLORS.textSecondary} />
                        <Text style={styles.metaText} numberOfLines={1}>
                          {item.phone}
                        </Text>
                      </View>
                    )}
                    {addressText && (
                      <View style={styles.metaItem}>
                        <Ionicons name="location-outline" size={12} color={COLORS.textSecondary} />
                        <Text style={styles.metaText} numberOfLines={1}>
                          {addressText}
                        </Text>
                      </View>
                    )}
                  </View>
                  <View style={styles.restaurantBadges}>
                    {item.rating > 0 && (
                      <View style={styles.ratingBadge}>
                        <Ionicons name="star" size={12} color={COLORS.warning} />
                        <Text style={styles.ratingText}>{item.rating.toFixed(1)}</Text>
                      </View>
                    )}
                    {item.deliveryConfig?.deliveryFee && (
                      <View style={styles.deliveryBadge}>
                        <Ionicons name="bicycle-outline" size={12} color={COLORS.textSecondary} />
                        <Text style={styles.deliveryText}>${item.deliveryConfig.deliveryFee}</Text>
                      </View>
                    )}
                  </View>
                </View>
              </View>
            );
          }}
        />
      )}

      {/* Modal de crear/editar */}
      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
        <ScrollView contentContainerStyle={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {isEditing ? 'Editar Restaurante' : 'Nuevo Restaurante'}
            </Text>
            <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Información Básica */}
          <View style={styles.sectionHeader}>
            <Ionicons name="information-circle-outline" size={20} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>Información Básica</Text>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>
              <Ionicons name="restaurant-outline" size={16} color={COLORS.textSecondary} /> Nombre *
            </Text>
            <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Nombre del restaurante" />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>
              <Ionicons name="document-text-outline" size={16} color={COLORS.textSecondary} /> Descripción
            </Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={description}
              onChangeText={setDescription}
              placeholder="Descripción del restaurante"
              multiline
              numberOfLines={4}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>
              <Ionicons name="call-outline" size={16} color={COLORS.textSecondary} /> Teléfono *
            </Text>
            <TextInput
              style={styles.input}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              placeholder="+52 55 1234 5678"
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>
              <Ionicons name="mail-outline" size={16} color={COLORS.textSecondary} /> Email
            </Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="correo@restaurante.com"
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>
              <Ionicons name="globe-outline" size={16} color={COLORS.textSecondary} /> Sitio Web
            </Text>
            <TextInput
              style={styles.input}
              value={website}
              onChangeText={setWebsite}
              autoCapitalize="none"
              placeholder="https://restaurante.com"
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>
              <Ionicons name="image-outline" size={16} color={COLORS.textSecondary} /> Logo URL
            </Text>
            <TextInput
              style={styles.input}
              value={logo}
              onChangeText={setLogo}
              autoCapitalize="none"
              placeholder="https://ejemplo.com/logo.jpg"
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>
              <Ionicons name="images-outline" size={16} color={COLORS.textSecondary} /> Imagen de Portada URL
            </Text>
            <TextInput
              style={styles.input}
              value={coverImage}
              onChangeText={setCoverImage}
              autoCapitalize="none"
              placeholder="https://ejemplo.com/portada.jpg"
            />
          </View>

          {/* Dirección */}
          <View style={styles.sectionHeader}>
            <Ionicons name="location-outline" size={20} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>Dirección</Text>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Calle</Text>
            <TextInput style={styles.input} value={addressStreet} onChangeText={setAddressStreet} placeholder="Nombre de la calle" />
          </View>

          <View style={styles.formRow}>
            <View style={[styles.formGroup, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.label}>Número Exterior</Text>
              <TextInput
                style={styles.input}
                value={addressExterior}
                onChangeText={setAddressExterior}
                placeholder="123"
              />
            </View>
            <View style={[styles.formGroup, { flex: 1, marginLeft: 8 }]}>
              <Text style={styles.label}>Número Interior</Text>
              <TextInput
                style={styles.input}
                value={addressInterior}
                onChangeText={setAddressInterior}
                placeholder="A"
              />
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Colonia</Text>
            <TextInput
              style={styles.input}
              value={addressNeighborhood}
              onChangeText={setAddressNeighborhood}
              placeholder="Colonia"
            />
          </View>

          <View style={styles.formRow}>
            <View style={[styles.formGroup, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.label}>Ciudad</Text>
              <TextInput style={styles.input} value={addressCity} onChangeText={setAddressCity} placeholder="Ciudad" />
            </View>
            <View style={[styles.formGroup, { flex: 1, marginLeft: 8 }]}>
              <Text style={styles.label}>Estado</Text>
              <TextInput style={styles.input} value={addressState} onChangeText={setAddressState} placeholder="Estado" />
            </View>
          </View>

          <View style={styles.formRow}>
            <View style={[styles.formGroup, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.label}>Código Postal</Text>
              <TextInput
                style={styles.input}
                value={addressZipCode}
                onChangeText={setAddressZipCode}
                keyboardType="numeric"
                placeholder="12345"
              />
            </View>
            <View style={[styles.formGroup, { flex: 1, marginLeft: 8 }]}>
              <Text style={styles.label}>País</Text>
              <TextInput style={styles.input} value={addressCountry} onChangeText={setAddressCountry} placeholder="México" />
            </View>
          </View>

          <View style={styles.formRow}>
            <View style={[styles.formGroup, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.label}>Latitud</Text>
              <TextInput
                style={styles.input}
                value={coordinatesLat}
                onChangeText={setCoordinatesLat}
                keyboardType="numeric"
                placeholder="19.4326"
              />
            </View>
            <View style={[styles.formGroup, { flex: 1, marginLeft: 8 }]}>
              <Text style={styles.label}>Longitud</Text>
              <TextInput
                style={styles.input}
                value={coordinatesLng}
                onChangeText={setCoordinatesLng}
                keyboardType="numeric"
                placeholder="-99.1332"
              />
            </View>
          </View>

          {/* Configuración de Delivery */}
          <View style={styles.sectionHeader}>
            <Ionicons name="bicycle-outline" size={20} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>Configuración de Delivery</Text>
          </View>

          <View style={styles.formGroup}>
            <View style={styles.toggleContainer}>
              <View style={styles.toggleLabelContainer}>
                <Ionicons name="bicycle" size={20} color={COLORS.textSecondary} />
                <Text style={styles.label}>Tiene delivery</Text>
              </View>
              <Switch
                value={hasDelivery}
                onValueChange={setHasDelivery}
                trackColor={{ false: '#D1D5DB', true: COLORS.primary }}
                thumbColor={hasDelivery ? COLORS.white : '#F3F4F6'}
              />
            </View>
          </View>

          <View style={styles.formRow}>
            <View style={[styles.formGroup, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.label}>Radio de entrega (km)</Text>
              <TextInput
                style={styles.input}
                value={deliveryRadius}
                onChangeText={setDeliveryRadius}
                keyboardType="numeric"
                placeholder="5"
              />
            </View>
            <View style={[styles.formGroup, { flex: 1, marginLeft: 8 }]}>
              <Text style={styles.label}>Costo de envío</Text>
              <TextInput
                style={styles.input}
                value={deliveryFee}
                onChangeText={setDeliveryFee}
                keyboardType="numeric"
                placeholder="30"
              />
            </View>
          </View>

          <View style={styles.formRow}>
            <View style={[styles.formGroup, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.label}>Monto mínimo de pedido</Text>
              <TextInput
                style={styles.input}
                value={minOrderAmount}
                onChangeText={setMinOrderAmount}
                keyboardType="numeric"
                placeholder="100"
              />
            </View>
            <View style={[styles.formGroup, { flex: 1, marginLeft: 8 }]}>
              <Text style={styles.label}>Tiempo estimado</Text>
              <TextInput
                style={styles.input}
                value={estimatedDeliveryTime}
                onChangeText={setEstimatedDeliveryTime}
                placeholder="30-45 min"
              />
            </View>
          </View>

          {/* Otros */}
          <View style={styles.sectionHeader}>
            <Ionicons name="options-outline" size={20} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>Otros</Text>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>
              <Ionicons name="pricetag-outline" size={16} color={COLORS.textSecondary} /> Tipos de Cocina
            </Text>
            <TextInput
              style={styles.input}
              value={cuisineTypes}
              onChangeText={setCuisineTypes}
              placeholder="Mexicana, Italiana, China (separar con comas)"
            />
            <Text style={styles.helperText}>Separa los tipos de cocina con comas</Text>
          </View>

          <View style={styles.formGroup}>
            <View style={styles.toggleContainer}>
              <View style={styles.toggleLabelContainer}>
                <Ionicons name="checkmark-circle-outline" size={20} color={COLORS.textSecondary} />
                <Text style={styles.label}>Restaurante activo</Text>
              </View>
              <Switch
                value={isActive}
                onValueChange={setIsActive}
                trackColor={{ false: '#D1D5DB', true: COLORS.primary }}
                thumbColor={isActive ? COLORS.white : '#F3F4F6'}
              />
            </View>
          </View>

          <View style={styles.formGroup}>
            <View style={styles.toggleContainer}>
              <View style={styles.toggleLabelContainer}>
                <Ionicons name="time-outline" size={20} color={COLORS.textSecondary} />
                <Text style={styles.label}>Restaurante abierto</Text>
              </View>
              <Switch
                value={isOpen}
                onValueChange={setIsOpen}
                trackColor={{ false: '#D1D5DB', true: COLORS.success }}
                thumbColor={isOpen ? COLORS.white : '#F3F4F6'}
              />
            </View>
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
                    {isEditing ? 'Guardar Cambios' : 'Crear Restaurante'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelButton} onPress={() => setModalVisible(false)}>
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
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: COLORS.textSecondary,
    fontWeight: '500',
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
  restaurantCard: {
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
  restaurantImageContainer: {
    position: 'relative',
    height: 140,
  },
  restaurantImage: {
    width: '100%',
    height: '100%',
    backgroundColor: COLORS.background,
  },
  restaurantImagePlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: COLORS.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
  },
  inactiveBadge: {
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
  inactiveText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '600',
  },
  openBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: COLORS.success,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  openText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '600',
  },
  restaurantActionsOverlay: {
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
  restaurantInfo: {
    padding: 12,
  },
  restaurantName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  restaurantDescription: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 8,
    lineHeight: 16,
  },
  restaurantMeta: {
    gap: 4,
    marginBottom: 8,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    flex: 1,
  },
  restaurantBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.warning + '20',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  ratingText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.warning,
  },
  deliveryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  deliveryText: {
    fontSize: 11,
    fontWeight: '600',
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 16,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  formGroup: {
    marginBottom: 16,
  },
  formRow: {
    flexDirection: 'row',
    gap: 0,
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
  helperText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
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
  modalActions: {
    marginTop: 20,
    marginBottom: 40,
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
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default AdminRestaurantsScreen;
