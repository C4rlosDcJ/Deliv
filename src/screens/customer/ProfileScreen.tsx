import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  FlatList,
  Modal,
  ScrollView,
  SafeAreaView,
  StatusBar,
  ActivityIndicator,
  Switch,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { useAuth } from '../../context/AuthContext';
import { addressService } from '../../services/api';
import { useNavigation } from '@react-navigation/native';
import COLORS from '../../theme/colors';

const expoExtra = (Constants.manifest && Constants.manifest.extra) || (Constants.expoConfig && Constants.expoConfig.extra) || {};
const API_BASE_URL = expoExtra.API || process.env.API || '';
const API_URL = API_BASE_URL ? `${API_BASE_URL}/api` : '';

// Helper for API calls with token
const apiCall = async (method: string, endpoint: string, data?: any) => {
  try {
    const token = await AsyncStorage.getItem('userToken');
    const config: any = {
      method,
      url: `${API_URL}${endpoint}`,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    };
    if (data) config.data = data;
    const response = await axios(config);
    return { success: true, data: response.data };
  } catch (error: any) {
    return { success: false, error: error.response?.data?.message || 'Error de conexión' };
  }
};

const ProfileScreen = () => {
  const { user, logout, updateProfile } = useAuth();
  const navigation = useNavigation();

  // User Profile State
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [profileErrors, setProfileErrors] = useState<{ name?: string; phone?: string }>({});

  // Addresses State
  const [addresses, setAddresses] = useState<any[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [addressModalVisible, setAddressModalVisible] = useState(false);
  const [editingAddress, setEditingAddress] = useState<any>(null);
  const [addressForm, setAddressForm] = useState({
    label: 'Casa',
    street: '',
    exteriorNumber: '',
    neighborhood: '',
    city: '',
    state: '',
    zipCode: '',
    references: '',
    phoneContact: '',
  });
  const [addressSaving, setAddressSaving] = useState(false);

  // Restaurant Owner State
  const [myRestaurant, setMyRestaurant] = useState<any>(null);
  const [loadingRestaurant, setLoadingRestaurant] = useState(false);
  const [restaurantModalVisible, setRestaurantModalVisible] = useState(false);
  const [restaurantForm, setRestaurantForm] = useState({
    name: '',
    description: '',
    phone: '',
    email: '',
    website: '',
    street: '',
    city: '',
    state: '',
    zipCode: '',
    latitude: '',
    longitude: '',
    deliveryRadius: '5',
    deliveryFee: '30',
    minOrderAmount: '100',
    estimatedDeliveryTime: '30-45 min',
    isOpen: false,
  });
  const [restaurantSaving, setRestaurantSaving] = useState(false);

  // Preferences
  const [notifications, setNotifications] = useState(user?.preferences?.notifications ?? true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadAddresses();
    if (user?.role === 'restaurant_owner') {
      loadMyRestaurant();
    }
  }, [user?.role]);

  const loadAddresses = async () => {
    setLoadingAddresses(true);
    try {
      const res = await addressService.getAll();
      if (res.success) {
        setAddresses(res.data?.addresses || res.data || []);
      }
    } catch (error) {
      console.error('Error al obtener direcciones', error);
    } finally {
      setLoadingAddresses(false);
      setRefreshing(false);
    }
  };

  const loadMyRestaurant = async () => {
    setLoadingRestaurant(true);
    try {
      const res = await apiCall('get', '/my/restaurants');
      if (res.success && res.data?.restaurants?.length > 0) {
        const restaurant = res.data.restaurants[0];
        setMyRestaurant(restaurant);
        // Populate form
        setRestaurantForm({
          name: restaurant.name || '',
          description: restaurant.description || '',
          phone: restaurant.phone || '',
          email: restaurant.email || '',
          website: restaurant.website || '',
          street: restaurant.address?.street || '',
          city: restaurant.address?.city || '',
          state: restaurant.address?.state || '',
          zipCode: restaurant.address?.zipCode || '',
          latitude: restaurant.location?.coordinates?.[1]?.toString() || '',
          longitude: restaurant.location?.coordinates?.[0]?.toString() || '',
          deliveryRadius: restaurant.deliveryConfig?.deliveryRadius?.toString() || '5',
          deliveryFee: restaurant.deliveryConfig?.deliveryFee?.toString() || '30',
          minOrderAmount: restaurant.deliveryConfig?.minOrderAmount?.toString() || '100',
          estimatedDeliveryTime: restaurant.deliveryConfig?.estimatedDeliveryTime || '30-45 min',
          isOpen: restaurant.isOpen || false,
        });
      }
    } catch (error) {
      console.error('Error al obtener restaurante', error);
    } finally {
      setLoadingRestaurant(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadAddresses();
    if (user?.role === 'restaurant_owner') {
      loadMyRestaurant();
    }
  };

  // Profile Functions
  const handleSave = async () => {
    const errors: { name?: string; phone?: string } = {};
    if (!name || name.trim().length < 2) errors.name = 'Nombre demasiado corto';
    if (phone && !/^[\d\s\-+()]{7,15}$/.test(phone)) errors.phone = 'Teléfono inválido';
    setProfileErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    const res = await updateProfile({ name, phone });
    setSaving(false);

    if (res.success) {
      setEditMode(false);
      Alert.alert('Éxito', 'Perfil actualizado correctamente');
    } else {
      Alert.alert('Error', res.error || 'No se pudo actualizar');
    }
  };

  // Restaurant Functions
  const saveRestaurant = async () => {
    if (!restaurantForm.name || restaurantForm.name.trim().length < 2) {
      Alert.alert('Error', 'El nombre del restaurante es requerido');
      return;
    }
    if (!restaurantForm.phone) {
      Alert.alert('Error', 'El teléfono es requerido');
      return;
    }

    setRestaurantSaving(true);

    const payload = {
      name: restaurantForm.name,
      description: restaurantForm.description,
      phone: restaurantForm.phone,
      email: restaurantForm.email,
      website: restaurantForm.website,
      address: {
        street: restaurantForm.street,
        city: restaurantForm.city,
        state: restaurantForm.state,
        zipCode: restaurantForm.zipCode,
      },
      coordinates: restaurantForm.latitude && restaurantForm.longitude
        ? [parseFloat(restaurantForm.longitude), parseFloat(restaurantForm.latitude)]
        : undefined,
      isOpen: restaurantForm.isOpen,
      deliveryConfig: {
        hasDelivery: true,
        deliveryRadius: parseFloat(restaurantForm.deliveryRadius) || 5,
        deliveryFee: parseFloat(restaurantForm.deliveryFee) || 30,
        minOrderAmount: parseFloat(restaurantForm.minOrderAmount) || 100,
        estimatedDeliveryTime: restaurantForm.estimatedDeliveryTime,
      },
    };

    const res = await apiCall('put', `/my/restaurants/${myRestaurant._id || myRestaurant.id}`, payload);
    setRestaurantSaving(false);

    if (res.success) {
      setRestaurantModalVisible(false);
      loadMyRestaurant();
      Alert.alert('Éxito', 'Restaurante actualizado correctamente');
    } else {
      Alert.alert('Error', res.error || 'No se pudo actualizar');
    }
  };

  // Address Functions
  const openAddAddress = () => {
    setEditingAddress(null);
    setAddressForm({
      label: 'Casa',
      street: '',
      exteriorNumber: '',
      neighborhood: '',
      city: '',
      state: '',
      zipCode: '',
      references: '',
      phoneContact: phone || '',
    });
    setAddressModalVisible(true);
  };

  const openEditAddress = (addr: any) => {
    setEditingAddress(addr);
    setAddressForm({
      label: addr.label || addr.title || 'Casa',
      street: addr.street || addr.addressLine || '',
      exteriorNumber: addr.exteriorNumber || '',
      neighborhood: addr.neighborhood || '',
      city: addr.city || '',
      state: addr.state || '',
      zipCode: addr.zipCode || addr.zip || '',
      references: addr.references || '',
      phoneContact: addr.phoneContact || '',
    });
    setAddressModalVisible(true);
  };

  const saveAddress = async () => {
    if (!addressForm.street || addressForm.street.trim().length < 4) {
      Alert.alert('Error', 'La calle es requerida');
      return;
    }
    if (!addressForm.city || !addressForm.state || !addressForm.zipCode) {
      Alert.alert('Error', 'Ciudad, Estado y Código Postal son requeridos');
      return;
    }

    setAddressSaving(true);
    try {
      let res;
      const payload = {
        label: addressForm.label,
        street: addressForm.street,
        exteriorNumber: addressForm.exteriorNumber,
        neighborhood: addressForm.neighborhood,
        city: addressForm.city,
        state: addressForm.state,
        zipCode: addressForm.zipCode,
        references: addressForm.references,
        phoneContact: addressForm.phoneContact,
      };

      if (editingAddress) {
        res = await addressService.update(editingAddress._id || editingAddress.id, payload);
      } else {
        res = await addressService.create(payload);
      }

      if (res.success) {
        await loadAddresses();
        setAddressModalVisible(false);
        Alert.alert('Éxito', editingAddress ? 'Dirección actualizada' : 'Dirección agregada');
      } else {
        Alert.alert('Error', res.error || 'No se pudo guardar la dirección');
      }
    } catch (error) {
      Alert.alert('Error', 'Ocurrió un error al guardar');
    } finally {
      setAddressSaving(false);
    }
  };

  const deleteAddress = (addr: any) => {
    Alert.alert('Eliminar Dirección', '¿Estás seguro?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          const res = await addressService.delete(addr._id || addr.id);
          if (res.success) loadAddresses();
          else Alert.alert('Error', 'No se pudo eliminar');
        },
      },
    ]);
  };

  const handleLogout = () => {
    Alert.alert('Cerrar Sesión', '¿Estás seguro?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Cerrar Sesión', style: 'destructive', onPress: logout },
    ]);
  };

  const getRoleLabel = (role: string) => {
    const roles: Record<string, string> = {
      customer: 'Cliente',
      admin: 'Administrador',
      restaurant_owner: 'Dueño de Restaurante',
      delivery: 'Repartidor',
    };
    return roles[role] || role;
  };

  const renderAddress = ({ item }: { item: any }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.labelBadge}>
          <Ionicons name={item.label === 'Trabajo' ? 'briefcase-outline' : 'home-outline'} size={14} color={COLORS.primary} />
          <Text style={styles.labelText}>{item.label || 'Casa'}</Text>
        </View>
      </View>
      <Text style={styles.cardTitle}>{item.street}{item.exteriorNumber ? ` #${item.exteriorNumber}` : ''}</Text>
      <Text style={styles.cardSubtitle}>{item.city}, {item.state} {item.zipCode}</Text>
      <View style={styles.cardActions}>
        <TouchableOpacity onPress={() => openEditAddress(item)} style={styles.cardAction}>
          <Ionicons name="create-outline" size={16} color={COLORS.primary} />
          <Text style={[styles.cardActionText, { color: COLORS.primary }]}>Editar</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => deleteAddress(item)} style={styles.cardAction}>
          <Ionicons name="trash-outline" size={16} color="#EF4444" />
          <Text style={[styles.cardActionText, { color: '#EF4444' }]}>Eliminar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Mi Perfil</Text>
        </View>

        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {(user?.name || 'U').split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()}
            </Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{user?.name || 'Usuario'}</Text>
            <Text style={styles.profileEmail}>{user?.email}</Text>
            <View style={styles.roleContainer}>
              <Ionicons name="shield-checkmark" size={14} color={COLORS.primary} />
              <Text style={styles.roleText}>{getRoleLabel(user?.role || 'customer')}</Text>
            </View>
          </View>
          <TouchableOpacity onPress={() => setEditMode(!editMode)} style={styles.editBtn}>
            <Ionicons name={editMode ? 'close' : 'create-outline'} size={20} color={COLORS.primary} />
          </TouchableOpacity>
        </View>

        {/* Edit Profile */}
        {editMode && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Editar Información</Text>
            <View style={styles.formCard}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Nombre</Text>
                <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Tu nombre" />
                {profileErrors.name && <Text style={styles.error}>{profileErrors.name}</Text>}
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Teléfono</Text>
                <TextInput style={styles.input} value={phone} onChangeText={setPhone} placeholder="+52 123 456 7890" keyboardType="phone-pad" />
                {profileErrors.phone && <Text style={styles.error}>{profileErrors.phone}</Text>}
              </View>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
                {saving ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.saveBtnText}>Guardar Cambios</Text>}
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Restaurant Owner Section */}
        {user?.role === 'restaurant_owner' && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="restaurant-outline" size={20} color={COLORS.text} />
              <Text style={styles.sectionTitle}>Mi Restaurante</Text>
              <TouchableOpacity onPress={() => setRestaurantModalVisible(true)} style={styles.editSmallBtn}>
                <Ionicons name="settings-outline" size={18} color={COLORS.primary} />
              </TouchableOpacity>
            </View>

            {loadingRestaurant ? (
              <ActivityIndicator size="small" color={COLORS.primary} style={{ marginTop: 20 }} />
            ) : myRestaurant ? (
              <View style={styles.restaurantCard}>
                <View style={styles.restaurantHeader}>
                  <Text style={styles.restaurantName}>{myRestaurant.name}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: myRestaurant.isOpen ? '#10B981' : '#EF4444' }]}>
                    <Text style={styles.statusText}>{myRestaurant.isOpen ? 'Abierto' : 'Cerrado'}</Text>
                  </View>
                </View>

                <View style={styles.restaurantRow}>
                  <Ionicons name="call-outline" size={16} color={COLORS.textSecondary} />
                  <Text style={styles.restaurantInfo}>{myRestaurant.phone || 'Sin teléfono'}</Text>
                </View>
                <View style={styles.restaurantRow}>
                  <Ionicons name="location-outline" size={16} color={COLORS.textSecondary} />
                  <Text style={styles.restaurantInfo}>
                    {myRestaurant.address?.street || 'Sin dirección'}, {myRestaurant.address?.city}
                  </Text>
                </View>
                <View style={styles.restaurantRow}>
                  <Ionicons name="bicycle-outline" size={16} color={COLORS.textSecondary} />
                  <Text style={styles.restaurantInfo}>
                    Radio: {myRestaurant.deliveryConfig?.deliveryRadius || 5}km · Envío: ${myRestaurant.deliveryConfig?.deliveryFee || 30}
                  </Text>
                </View>

                <View style={styles.restaurantStats}>
                  <View style={styles.stat}>
                    <Text style={styles.statValue}>{myRestaurant.totalOrders || 0}</Text>
                    <Text style={styles.statLabel}>Pedidos</Text>
                  </View>
                  <View style={styles.stat}>
                    <Text style={styles.statValue}>{myRestaurant.rating?.toFixed(1) || '0.0'}</Text>
                    <Text style={styles.statLabel}>Rating</Text>
                  </View>
                  <View style={styles.stat}>
                    <Text style={styles.statValue}>{myRestaurant.totalReviews || 0}</Text>
                    <Text style={styles.statLabel}>Reseñas</Text>
                  </View>
                </View>
              </View>
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="restaurant-outline" size={48} color={COLORS.textLight} />
                <Text style={styles.emptyTitle}>Sin restaurante</Text>
                <Text style={styles.emptySubtitle}>No tienes un restaurante asignado</Text>
              </View>
            )}
          </View>
        )}

        {/* Addresses Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="location-outline" size={20} color={COLORS.text} />
            <Text style={styles.sectionTitle}>Mis Direcciones</Text>
            <TouchableOpacity onPress={openAddAddress} style={styles.addBtn}>
              <Ionicons name="add" size={18} color={COLORS.primary} />
              <Text style={styles.addBtnText}>Agregar</Text>
            </TouchableOpacity>
          </View>

          {loadingAddresses ? (
            <ActivityIndicator size="small" color={COLORS.primary} />
          ) : addresses.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="location-outline" size={48} color={COLORS.textLight} />
              <Text style={styles.emptyTitle}>Sin direcciones</Text>
            </View>
          ) : (
            <FlatList data={addresses} keyExtractor={(item) => item._id || item.id} renderItem={renderAddress} scrollEnabled={false} />
          )}
        </View>

        {/* Settings */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="settings-outline" size={20} color={COLORS.text} />
            <Text style={styles.sectionTitle}>Configuración</Text>
          </View>
          <View style={styles.settingsCard}>
            <View style={styles.settingRow}>
              <Ionicons name="notifications-outline" size={20} color={COLORS.text} />
              <Text style={styles.settingLabel}>Notificaciones</Text>
              <Switch value={notifications} onValueChange={setNotifications} trackColor={{ false: '#E5E7EB', true: COLORS.primary + '50' }} thumbColor={notifications ? COLORS.primary : '#f4f3f4'} />
            </View>
          </View>
        </View>

        {/* Logout */}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color="#EF4444" />
          <Text style={styles.logoutText}>Cerrar Sesión</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Address Modal */}
      <Modal visible={addressModalVisible} animationType="slide" onRequestClose={() => setAddressModalVisible(false)}>
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setAddressModalVisible(false)}>
              <Ionicons name="close" size={24} color={COLORS.text} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>{editingAddress ? 'Editar Dirección' : 'Nueva Dirección'}</Text>
            <View style={{ width: 24 }} />
          </View>
          <ScrollView contentContainerStyle={styles.modalContent}>
            <View style={styles.labelSelector}>
              {['Casa', 'Trabajo', 'Otro'].map((l) => (
                <TouchableOpacity key={l} style={[styles.labelOption, addressForm.label === l && styles.labelOptionActive]} onPress={() => setAddressForm((s) => ({ ...s, label: l }))}>
                  <Text style={[styles.labelOptionText, addressForm.label === l && { color: '#fff' }]}>{l}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput style={styles.modalInput} value={addressForm.street} onChangeText={(t) => setAddressForm((s) => ({ ...s, street: t }))} placeholder="Calle *" />
            <View style={styles.row}>
              <TextInput style={[styles.modalInput, { flex: 1, marginRight: 8 }]} value={addressForm.exteriorNumber} onChangeText={(t) => setAddressForm((s) => ({ ...s, exteriorNumber: t }))} placeholder="Número" />
              <TextInput style={[styles.modalInput, { flex: 1 }]} value={addressForm.zipCode} onChangeText={(t) => setAddressForm((s) => ({ ...s, zipCode: t }))} placeholder="C.P. *" keyboardType="number-pad" />
            </View>
            <TextInput style={styles.modalInput} value={addressForm.neighborhood} onChangeText={(t) => setAddressForm((s) => ({ ...s, neighborhood: t }))} placeholder="Colonia" />
            <View style={styles.row}>
              <TextInput style={[styles.modalInput, { flex: 1, marginRight: 8 }]} value={addressForm.city} onChangeText={(t) => setAddressForm((s) => ({ ...s, city: t }))} placeholder="Ciudad *" />
              <TextInput style={[styles.modalInput, { flex: 1 }]} value={addressForm.state} onChangeText={(t) => setAddressForm((s) => ({ ...s, state: t }))} placeholder="Estado *" />
            </View>
            <TextInput style={[styles.modalInput, { height: 80 }]} value={addressForm.references} onChangeText={(t) => setAddressForm((s) => ({ ...s, references: t }))} placeholder="Referencias" multiline />
            <TouchableOpacity style={styles.modalSaveBtn} onPress={saveAddress} disabled={addressSaving}>
              {addressSaving ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.modalSaveBtnText}>Guardar</Text>}
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Restaurant Modal */}
      <Modal visible={restaurantModalVisible} animationType="slide" onRequestClose={() => setRestaurantModalVisible(false)}>
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setRestaurantModalVisible(false)}>
              <Ionicons name="close" size={24} color={COLORS.text} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Configurar Restaurante</Text>
            <View style={{ width: 24 }} />
          </View>
          <ScrollView contentContainerStyle={styles.modalContent}>
            {/* Basic Info */}
            <Text style={styles.formSection}>Información Básica</Text>
            <TextInput style={styles.modalInput} value={restaurantForm.name} onChangeText={(t) => setRestaurantForm((s) => ({ ...s, name: t }))} placeholder="Nombre del restaurante *" />
            <TextInput style={[styles.modalInput, { height: 80 }]} value={restaurantForm.description} onChangeText={(t) => setRestaurantForm((s) => ({ ...s, description: t }))} placeholder="Descripción" multiline />
            <TextInput style={styles.modalInput} value={restaurantForm.phone} onChangeText={(t) => setRestaurantForm((s) => ({ ...s, phone: t }))} placeholder="Teléfono *" keyboardType="phone-pad" />
            <TextInput style={styles.modalInput} value={restaurantForm.email} onChangeText={(t) => setRestaurantForm((s) => ({ ...s, email: t }))} placeholder="Email" keyboardType="email-address" />
            <TextInput style={styles.modalInput} value={restaurantForm.website} onChangeText={(t) => setRestaurantForm((s) => ({ ...s, website: t }))} placeholder="Sitio web" />

            {/* Address */}
            <Text style={styles.formSection}>Dirección</Text>
            <TextInput style={styles.modalInput} value={restaurantForm.street} onChangeText={(t) => setRestaurantForm((s) => ({ ...s, street: t }))} placeholder="Calle y número" />
            <View style={styles.row}>
              <TextInput style={[styles.modalInput, { flex: 1, marginRight: 8 }]} value={restaurantForm.city} onChangeText={(t) => setRestaurantForm((s) => ({ ...s, city: t }))} placeholder="Ciudad" />
              <TextInput style={[styles.modalInput, { flex: 1 }]} value={restaurantForm.state} onChangeText={(t) => setRestaurantForm((s) => ({ ...s, state: t }))} placeholder="Estado" />
            </View>
            <TextInput style={styles.modalInput} value={restaurantForm.zipCode} onChangeText={(t) => setRestaurantForm((s) => ({ ...s, zipCode: t }))} placeholder="Código Postal" keyboardType="number-pad" />

            {/* Coordinates */}
            <Text style={styles.formSection}>Coordenadas (Mapa)</Text>
            <View style={styles.row}>
              <TextInput style={[styles.modalInput, { flex: 1, marginRight: 8 }]} value={restaurantForm.latitude} onChangeText={(t) => setRestaurantForm((s) => ({ ...s, latitude: t }))} placeholder="Latitud" keyboardType="decimal-pad" />
              <TextInput style={[styles.modalInput, { flex: 1 }]} value={restaurantForm.longitude} onChangeText={(t) => setRestaurantForm((s) => ({ ...s, longitude: t }))} placeholder="Longitud" keyboardType="decimal-pad" />
            </View>

            {/* Delivery Config */}
            <Text style={styles.formSection}>Configuración de Envío</Text>
            <View style={styles.row}>
              <TextInput style={[styles.modalInput, { flex: 1, marginRight: 8 }]} value={restaurantForm.deliveryRadius} onChangeText={(t) => setRestaurantForm((s) => ({ ...s, deliveryRadius: t }))} placeholder="Radio (km)" keyboardType="decimal-pad" />
              <TextInput style={[styles.modalInput, { flex: 1 }]} value={restaurantForm.deliveryFee} onChangeText={(t) => setRestaurantForm((s) => ({ ...s, deliveryFee: t }))} placeholder="Costo envío $" keyboardType="decimal-pad" />
            </View>
            <View style={styles.row}>
              <TextInput style={[styles.modalInput, { flex: 1, marginRight: 8 }]} value={restaurantForm.minOrderAmount} onChangeText={(t) => setRestaurantForm((s) => ({ ...s, minOrderAmount: t }))} placeholder="Pedido mín. $" keyboardType="decimal-pad" />
              <TextInput style={[styles.modalInput, { flex: 1 }]} value={restaurantForm.estimatedDeliveryTime} onChangeText={(t) => setRestaurantForm((s) => ({ ...s, estimatedDeliveryTime: t }))} placeholder="Tiempo estimado" />
            </View>

            {/* Status */}
            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Restaurante Abierto</Text>
              <Switch value={restaurantForm.isOpen} onValueChange={(v) => setRestaurantForm((s) => ({ ...s, isOpen: v }))} trackColor={{ false: '#E5E7EB', true: '#10B981' }} thumbColor={restaurantForm.isOpen ? '#fff' : '#f4f3f4'} />
            </View>

            <TouchableOpacity style={styles.modalSaveBtn} onPress={saveRestaurant} disabled={restaurantSaving}>
              {restaurantSaving ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.modalSaveBtnText}>Guardar Cambios</Text>}
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scrollContent: { padding: 20, paddingBottom: 40 },
  header: { marginBottom: 20 },
  headerTitle: { fontSize: 28, fontWeight: '700', color: COLORS.text },

  // Profile Card
  profileCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, borderRadius: 20, padding: 20, marginBottom: 20, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 12, elevation: 3 },
  avatar: { width: 64, height: 64, borderRadius: 18, backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: 22, fontWeight: '700', color: '#fff' },
  profileInfo: { flex: 1, marginLeft: 16 },
  profileName: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  profileEmail: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  roleContainer: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  roleText: { fontSize: 12, color: COLORS.primary, fontWeight: '600' },
  editBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: COLORS.primary + '15', justifyContent: 'center', alignItems: 'center' },

  // Sections
  section: { marginBottom: 24 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 8 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text, flex: 1 },

  // Form
  formCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16 },
  inputGroup: { marginBottom: 16 },
  inputLabel: { fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 8 },
  input: { backgroundColor: COLORS.background, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: COLORS.text },
  error: { color: '#EF4444', fontSize: 12, marginTop: 4 },
  saveBtn: { backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  saveBtnText: { fontSize: 15, fontWeight: '600', color: '#fff' },

  // Cards
  card: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, marginBottom: 12 },
  cardHeader: { flexDirection: 'row', marginBottom: 8 },
  labelBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primary + '15', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, gap: 4 },
  labelText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
  cardTitle: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  cardSubtitle: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  cardActions: { flexDirection: 'row', marginTop: 12, gap: 12 },
  cardAction: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cardActionText: { fontSize: 13, fontWeight: '600' },

  // Restaurant Card
  restaurantCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16 },
  restaurantHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  restaurantName: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 11, fontWeight: '600', color: '#fff' },
  restaurantRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  restaurantInfo: { fontSize: 13, color: COLORS.textSecondary, flex: 1 },
  restaurantStats: { flexDirection: 'row', marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: COLORS.border },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 18, fontWeight: '700', color: COLORS.primary },
  statLabel: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },

  // Empty State
  emptyState: { alignItems: 'center', paddingVertical: 40 },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: COLORS.text, marginTop: 12 },
  emptySubtitle: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4 },

  // Buttons
  addBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, backgroundColor: COLORS.primary + '15', borderRadius: 20, gap: 4 },
  addBtnText: { fontSize: 13, fontWeight: '600', color: COLORS.primary },
  editSmallBtn: { padding: 8, backgroundColor: COLORS.primary + '15', borderRadius: 10 },

  // Settings
  settingsCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16 },
  settingRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  settingLabel: { flex: 1, fontSize: 15, color: COLORS.text },

  // Logout
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FEE2E2', borderRadius: 14, paddingVertical: 14, gap: 8, marginTop: 8 },
  logoutText: { fontSize: 15, fontWeight: '600', color: '#EF4444' },

  // Modal
  modalContainer: { flex: 1, backgroundColor: COLORS.background },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  modalTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  modalContent: { padding: 20 },
  modalInput: { backgroundColor: COLORS.white, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 14, fontSize: 15, color: COLORS.text, borderWidth: 1, borderColor: COLORS.border, marginBottom: 12 },
  modalSaveBtn: { backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginTop: 20 },
  modalSaveBtnText: { fontSize: 16, fontWeight: '600', color: '#fff' },
  row: { flexDirection: 'row' },
  labelSelector: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  labelOption: { flex: 1, paddingVertical: 12, backgroundColor: COLORS.white, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center' },
  labelOptionActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  labelOptionText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  formSection: { fontSize: 14, fontWeight: '700', color: COLORS.text, marginTop: 16, marginBottom: 12 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: COLORS.white, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 14, marginTop: 12 },
  switchLabel: { fontSize: 15, fontWeight: '500', color: COLORS.text },
});

export default ProfileScreen;
