import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Alert,
  ScrollView,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  RefreshControl,
  SafeAreaView,
  StatusBar,
  Switch,
  Dimensions,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { adminService } from '../../services/api';
import { adminRestaurantService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import COLORS from '../../theme/colors';

const { width } = Dimensions.get('window');

const ROLE_OPTIONS = [
  { value: 'customer', label: 'Cliente', color: '#3B82F6', icon: 'person-outline' },
  { value: 'restaurant_owner', label: 'Dueño', color: '#10B981', icon: 'restaurant-outline' },
  { value: 'delivery', label: 'Repartidor', color: '#F59E0B', icon: 'bicycle-outline' },
  { value: 'admin', label: 'Admin', color: '#EF4444', icon: 'shield-outline' },
];

const AdminUsersScreen = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string | null>(null);

  const [modalVisible, setModalVisible] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [avatar, setAvatar] = useState('');
  const [role, setRole] = useState('customer');
  const [isActive, setIsActive] = useState(true);
  const [emailVerified, setEmailVerified] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [language, setLanguage] = useState('es');
  const [theme, setTheme] = useState('light');
  const [submitting, setSubmitting] = useState(false);
  const [restaurants, setRestaurants] = useState<any[]>([]);
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string | null>(null);
  const [selectedRestaurantName, setSelectedRestaurantName] = useState('');
  const [pickerVisible, setPickerVisible] = useState(false);

  useEffect(() => {
    fetchUsers();
    fetchRestaurants();
  }, []);

  useEffect(() => {
    filterUsers();
  }, [searchQuery, roleFilter, users]);

  const filterUsers = () => {
    let filtered = [...users];

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (u) =>
          u.name?.toLowerCase().includes(query) ||
          u.email?.toLowerCase().includes(query) ||
          u.phone?.toLowerCase().includes(query)
      );
    }

    if (roleFilter) {
      filtered = filtered.filter((u) => u.role === roleFilter);
    }

    setFilteredUsers(filtered);
  };

  const fetchUsers = async () => {
    setLoading(true);
    const res = await adminService.getUsers();
    setLoading(false);
    if (res.success) {
      const usersList = Array.isArray(res.data) ? res.data : [];
      setUsers(usersList);
      setFilteredUsers(usersList);
    } else {
      Alert.alert('Error', res.error || 'No se pudieron obtener los usuarios');
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchUsers();
    await fetchRestaurants();
    setRefreshing(false);
  }, []);

  const fetchRestaurants = async () => {
    try {
      const res = await adminRestaurantService.getRestaurants();
      if (res.success) {
        setRestaurants(Array.isArray(res.data) ? res.data : []);
      }
    } catch (e) {
      // ignore
    }
  };

  const openCreate = () => {
    setIsEditing(false);
    setEditId(null);
    setName('');
    setEmail('');
    setPassword('');
    setPhone('');
    setAvatar('');
    setRole('customer');
    setIsActive(true);
    setEmailVerified(false);
    setPhoneVerified(false);
    setNotificationsEnabled(true);
    setLanguage('es');
    setTheme('light');
    setSelectedRestaurantId(null);
    setSelectedRestaurantName('');
    setModalVisible(true);
  };

  const openEdit = (u: any) => {
    setIsEditing(true);
    setEditId(u.id || u._id);
    setName(u.name || '');
    setEmail(u.email || '');
    setPassword('');
    setPhone(u.phone || '');
    setAvatar(u.avatar || '');
    setRole(u.role || 'customer');
    setIsActive(u.isActive !== false);
    setEmailVerified(u.emailVerified || false);
    setPhoneVerified(u.phoneVerified || false);
    const prefs = u.preferences || {};
    setNotificationsEnabled(prefs.notifications !== false);
    setLanguage(prefs.language || 'es');
    setTheme(prefs.theme || 'light');
    if (u.ownedRestaurantId) {
      setSelectedRestaurantId(u.ownedRestaurantId);
      const r = restaurants.find((x) => (x.id || x._id) === u.ownedRestaurantId);
      setSelectedRestaurantName(r ? r.name : '');
    } else {
      setSelectedRestaurantId(null);
      setSelectedRestaurantName('');
    }
    setModalVisible(true);
  };

  const handleSubmit = async () => {
    if (!name || !email) {
      Alert.alert('Error', 'Nombre y email son requeridos');
      return;
    }

    setSubmitting(true);
    const payload: any = {
      name,
      email,
      phone,
      avatar,
      role,
      isActive,
      emailVerified,
      phoneVerified,
      preferences: {
        notifications: notificationsEnabled,
        language,
        theme,
      },
    };
    if (password) payload.password = password;
    if (role === 'restaurant_owner' && selectedRestaurantId) payload.restaurantId = selectedRestaurantId;

    let res;
    if (isEditing && editId) {
      res = await adminService.updateUser(editId, payload);
    } else {
      if (!password) {
        Alert.alert('Error', 'Contraseña requerida para crear usuario');
        setSubmitting(false);
        return;
      }
      res = await adminService.createUser(payload);
    }

    setSubmitting(false);
    if (res.success) {
      Alert.alert('Éxito', isEditing ? 'Usuario actualizado' : 'Usuario creado');
      setModalVisible(false);
      fetchUsers();
      fetchRestaurants();
    } else {
      Alert.alert('Error', res.error || 'Operación falló');
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert('Confirmar', '¿Eliminar usuario?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          const res = await adminService.deleteUser(id);
          if (res.success) {
            Alert.alert('Eliminado', 'Usuario eliminado correctamente');
            fetchUsers();
          } else {
            Alert.alert('Error', res.error || 'No se pudo eliminar');
          }
        },
      },
    ]);
  };

  const getRoleInfo = (roleValue: string) => {
    return ROLE_OPTIONS.find((r) => r.value === roleValue) || ROLE_OPTIONS[0];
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
              <Text style={styles.greetingLabel}>Gestión de Usuarios</Text>
              <Text style={styles.greetingName}>{filteredUsers.length} usuario(s)</Text>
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
              placeholder="Buscar por nombre, email o teléfono..."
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

          {/* Filtros de rol */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filterContainer}
            contentContainerStyle={styles.filterContent}
          >
            <TouchableOpacity
              style={[styles.filterChip, !roleFilter && styles.filterChipActive]}
              onPress={() => setRoleFilter(null)}
            >
              <Text style={[styles.filterChipText, !roleFilter && styles.filterChipTextActive]}>Todos</Text>
            </TouchableOpacity>
            {ROLE_OPTIONS.map((roleOption) => (
              <TouchableOpacity
                key={roleOption.value}
                style={[
                  styles.filterChip,
                  roleFilter === roleOption.value && styles.filterChipActive,
                  { borderColor: roleOption.color },
                ]}
                onPress={() => setRoleFilter(roleFilter === roleOption.value ? null : roleOption.value)}
              >
                <Ionicons
                  name={roleOption.icon as any}
                  size={16}
                  color={roleFilter === roleOption.value ? roleOption.color : COLORS.textSecondary}
                />
                <Text
                  style={[
                    styles.filterChipText,
                    roleFilter === roleOption.value && { color: roleOption.color, fontWeight: '700' },
                  ]}
                >
                  {roleOption.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>

      {/* Lista de usuarios */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <View style={styles.loadingCircle}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
          <Text style={styles.loadingText}>Cargando usuarios...</Text>
        </View>
      ) : filteredUsers.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyCircle}>
            <Ionicons name="people-outline" size={48} color={COLORS.textSecondary} />
          </View>
          <Text style={styles.emptyTitle}>
            {searchQuery || roleFilter ? 'No se encontraron usuarios' : 'No hay usuarios registrados'}
          </Text>
          <Text style={styles.emptyText}>
            {searchQuery || roleFilter
              ? 'Intenta con otros filtros'
              : 'Crea tu primer usuario para comenzar'}
          </Text>
          {(searchQuery || roleFilter) && (
            <TouchableOpacity
              style={styles.clearFiltersButton}
              onPress={() => {
                setSearchQuery('');
                setRoleFilter(null);
              }}
            >
              <Ionicons name="refresh-outline" size={18} color={COLORS.white} />
              <Text style={styles.clearFiltersText}>Limpiar filtros</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <FlatList
          data={filteredUsers}
          keyExtractor={(item) => `${item.id || item._id}`}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          numColumns={2}
          columnWrapperStyle={styles.row}
          renderItem={({ item }) => {
            const roleInfo = getRoleInfo(item.role);
            return (
              <View style={styles.userCard}>
                <TouchableOpacity
                  style={styles.userImageContainer}
                  onPress={() => openEdit(item)}
                  activeOpacity={0.9}
                >
                  {item.avatar ? (
                    <Image source={{ uri: item.avatar }} style={styles.userImage} />
                  ) : (
                    <View style={[styles.userImagePlaceholder, { backgroundColor: roleInfo.color + '20' }]}>
                      <Ionicons name={roleInfo.icon as any} size={32} color={roleInfo.color} />
                    </View>
                  )}
                  {item.isActive === false && (
                    <View style={styles.inactiveBadge}>
                      <Ionicons name="close-circle" size={16} color={COLORS.white} />
                      <Text style={styles.inactiveText}>Inactivo</Text>
                    </View>
                  )}
                  <View style={styles.userActionsOverlay}>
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

                <View style={styles.userInfo}>
                  <Text style={styles.userName} numberOfLines={1}>
                    {item.name || 'Sin nombre'}
                  </Text>
                  <View style={styles.userMeta}>
                    <Ionicons name="mail-outline" size={12} color={COLORS.textSecondary} />
                    <Text style={styles.userEmail} numberOfLines={1}>
                      {item.email}
                    </Text>
                  </View>
                  {item.phone && (
                    <View style={styles.userMeta}>
                      <Ionicons name="call-outline" size={12} color={COLORS.textSecondary} />
                      <Text style={styles.userPhone}>{item.phone}</Text>
                    </View>
                  )}
                  <View style={styles.userBadges}>
                    <View style={[styles.roleBadge, { backgroundColor: roleInfo.color + '20' }]}>
                      <Ionicons name={roleInfo.icon as any} size={12} color={roleInfo.color} />
                      <Text style={[styles.roleBadgeText, { color: roleInfo.color }]}>{roleInfo.label}</Text>
                    </View>
                    {item.emailVerified && (
                      <View style={styles.verifiedBadge}>
                        <Ionicons name="checkmark-circle" size={12} color={COLORS.success} />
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
            <Text style={styles.modalTitle}>{isEditing ? 'Editar Usuario' : 'Nuevo Usuario'}</Text>
            <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>
              <Ionicons name="person-outline" size={16} color={COLORS.textSecondary} /> Nombre *
            </Text>
            <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Nombre completo" />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>
              <Ionicons name="mail-outline" size={16} color={COLORS.textSecondary} /> Email *
            </Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="correo@ejemplo.com"
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>
              <Ionicons name="call-outline" size={16} color={COLORS.textSecondary} /> Teléfono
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
              <Ionicons name="image-outline" size={16} color={COLORS.textSecondary} /> Avatar URL
            </Text>
            <TextInput
              style={styles.input}
              value={avatar}
              onChangeText={setAvatar}
              placeholder="https://ejemplo.com/avatar.jpg"
              autoCapitalize="none"
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>
              <Ionicons name="lock-closed-outline" size={16} color={COLORS.textSecondary} /> Contraseña{' '}
              {isEditing ? '(dejar vacío si no cambia)' : '*'}
            </Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder={isEditing ? 'Nueva contraseña' : 'Mínimo 6 caracteres'}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>
              <Ionicons name="shield-outline" size={16} color={COLORS.textSecondary} /> Rol *
            </Text>
            <View style={styles.roleGrid}>
              {ROLE_OPTIONS.map((r) => (
                <TouchableOpacity
                  key={r.value}
                  style={[styles.roleOption, role === r.value && { borderColor: r.color, borderWidth: 2 }]}
                  onPress={() => setRole(r.value)}
                >
                  <Ionicons
                    name={r.icon as any}
                    size={20}
                    color={role === r.value ? r.color : COLORS.textSecondary}
                  />
                  <Text style={[styles.roleOptionText, role === r.value && { color: r.color, fontWeight: '700' }]}>
                    {r.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {role === 'restaurant_owner' && (
            <View style={styles.formGroup}>
              <Text style={styles.label}>
                <Ionicons name="restaurant-outline" size={16} color={COLORS.textSecondary} /> Restaurante asignado
              </Text>
              <TouchableOpacity style={styles.selectRestaurant} onPress={() => setPickerVisible(true)}>
                <Ionicons name="restaurant" size={18} color={COLORS.primary} />
                <Text style={selectedRestaurantName ? styles.selectText : styles.selectPlaceholder}>
                  {selectedRestaurantName || 'Seleccionar restaurante (opcional)'}
                </Text>
                <Ionicons name="chevron-down" size={18} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.formGroup}>
            <View style={styles.toggleContainer}>
              <View style={styles.toggleLabelContainer}>
                <Ionicons name="checkmark-circle-outline" size={20} color={COLORS.textSecondary} />
                <Text style={styles.label}>Estado del usuario</Text>
              </View>
              <Switch
                value={isActive}
                onValueChange={setIsActive}
                trackColor={{ false: '#D1D5DB', true: COLORS.primary }}
                thumbColor={isActive ? COLORS.white : '#F3F4F6'}
              />
            </View>
            <Text style={styles.toggleLabel}>{isActive ? 'Usuario activo' : 'Usuario inactivo'}</Text>
          </View>

          <View style={styles.formGroup}>
            <View style={styles.toggleContainer}>
              <View style={styles.toggleLabelContainer}>
                <Ionicons name="mail" size={20} color={COLORS.textSecondary} />
                <Text style={styles.label}>Email verificado</Text>
              </View>
              <Switch
                value={emailVerified}
                onValueChange={setEmailVerified}
                trackColor={{ false: '#D1D5DB', true: COLORS.success }}
                thumbColor={emailVerified ? COLORS.white : '#F3F4F6'}
              />
            </View>
          </View>

          <View style={styles.formGroup}>
            <View style={styles.toggleContainer}>
              <View style={styles.toggleLabelContainer}>
                <Ionicons name="call" size={20} color={COLORS.textSecondary} />
                <Text style={styles.label}>Teléfono verificado</Text>
              </View>
              <Switch
                value={phoneVerified}
                onValueChange={setPhoneVerified}
                trackColor={{ false: '#D1D5DB', true: COLORS.success }}
                thumbColor={phoneVerified ? COLORS.white : '#F3F4F6'}
              />
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>
              <Ionicons name="notifications-outline" size={16} color={COLORS.textSecondary} /> Preferencias
            </Text>
            <View style={styles.preferencesContainer}>
              <View style={styles.toggleContainer}>
                <Text style={styles.preferenceLabel}>Notificaciones</Text>
                <Switch
                  value={notificationsEnabled}
                  onValueChange={setNotificationsEnabled}
                  trackColor={{ false: '#D1D5DB', true: COLORS.primary }}
                  thumbColor={notificationsEnabled ? COLORS.white : '#F3F4F6'}
                />
              </View>
              <View style={styles.selectContainer}>
                <Text style={styles.preferenceLabel}>Idioma</Text>
                <View style={styles.languageButtons}>
                  {['es', 'en'].map((lang) => (
                    <TouchableOpacity
                      key={lang}
                      style={[styles.languageButton, language === lang && styles.languageButtonActive]}
                      onPress={() => setLanguage(lang)}
                    >
                      <Text style={[styles.languageButtonText, language === lang && styles.languageButtonTextActive]}>
                        {lang === 'es' ? 'Español' : 'English'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              <View style={styles.selectContainer}>
                <Text style={styles.preferenceLabel}>Tema</Text>
                <View style={styles.themeButtons}>
                  {['light', 'dark'].map((th) => (
                    <TouchableOpacity
                      key={th}
                      style={[styles.themeButton, theme === th && styles.themeButtonActive]}
                      onPress={() => setTheme(th)}
                    >
                      <Ionicons
                        name={th === 'light' ? 'sunny-outline' : 'moon-outline'}
                        size={16}
                        color={theme === th ? COLORS.white : COLORS.textSecondary}
                      />
                      <Text style={[styles.themeButtonText, theme === th && styles.themeButtonTextActive]}>
                        {th === 'light' ? 'Claro' : 'Oscuro'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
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
                  <Text style={styles.submitButtonText}>{isEditing ? 'Guardar Cambios' : 'Crear Usuario'}</Text>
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
            keyExtractor={(it) => `${it.id || it._id}`}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.restaurantOption}
                onPress={() => {
                  setSelectedRestaurantId(item.id || item._id);
                  setSelectedRestaurantName(item.name);
                  setPickerVisible(false);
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
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>No hay restaurantes disponibles</Text>
              </View>
            }
          />
        </View>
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
    marginBottom: 16,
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
  filterContainer: {
    marginTop: 8,
  },
  filterContent: {
    paddingRight: 20,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
    backgroundColor: COLORS.white,
    gap: 6,
  },
  filterChipActive: {
    backgroundColor: COLORS.background,
    borderWidth: 2,
  },
  filterChipText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  filterChipTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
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
  clearFiltersButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  clearFiltersText: {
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
  userCard: {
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
  userImageContainer: {
    position: 'relative',
    height: 140,
  },
  userImage: {
    width: '100%',
    height: '100%',
    backgroundColor: COLORS.background,
  },
  userImagePlaceholder: {
    width: '100%',
    height: '100%',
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
  userActionsOverlay: {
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
  userInfo: {
    padding: 12,
  },
  userName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
  },
  userMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 12,
    color: COLORS.textSecondary,
    flex: 1,
  },
  userPhone: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  userBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    flexWrap: 'wrap',
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  verifiedBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.success + '20',
    justifyContent: 'center',
    alignItems: 'center',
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
  roleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  roleOption: {
    flex: 1,
    minWidth: '45%',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    gap: 6,
  },
  roleOptionText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  selectRestaurant: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    borderRadius: 12,
    backgroundColor: COLORS.background,
    gap: 8,
  },
  selectText: {
    flex: 1,
    fontSize: 16,
    color: COLORS.text,
  },
  selectPlaceholder: {
    flex: 1,
    fontSize: 16,
    color: COLORS.textLight,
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
  preferencesContainer: {
    backgroundColor: COLORS.background,
    padding: 16,
    borderRadius: 12,
    gap: 16,
  },
  preferenceLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },
  selectContainer: {
    marginTop: 8,
  },
  languageButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  languageButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  languageButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  languageButtonText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  languageButtonTextActive: {
    color: COLORS.white,
    fontWeight: '700',
  },
  themeButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  themeButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  themeButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  themeButtonText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  themeButtonTextActive: {
    color: COLORS.white,
    fontWeight: '700',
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

export default AdminUsersScreen;
