import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

const expoExtra = (Constants.manifest && Constants.manifest.extra) || (Constants.expoConfig && Constants.expoConfig.extra) || {};
const API_BASE_URL = expoExtra.API || process.env.API || '';
if (!API_BASE_URL) {
  console.error('Falta la variable de entorno de API.');
}
const API_URL = API_BASE_URL ? `${API_BASE_URL}/api` : '';

const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para agregar token
apiClient.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
        console.log('[AUTH] Token agregado');
      }
    } catch (error) {
      console.error('[AUTH] Error al obtener token:', error);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Interceptor para manejar errores
apiClient.interceptors.response.use(
  (response) => {
    console.log('[API] Respuesta exitosa:', response.config.url);
    return response;
  },
  async (error) => {
    if (error.response) {
      console.error('[API] Error de respuesta:', {
        status: error.response.status,
        data: error.response.data,
        url: error.config?.url
      });

      if (error.response.status === 401) {
        console.log('[AUTH] Token expirado, limpiando sesion...');
        await AsyncStorage.removeItem('userToken');
        await AsyncStorage.removeItem('user');
      }
    } else if (error.request) {
      console.error('[API] Error de red:', error.message);
      console.error('[API] Servidor deberia estar en:', API_URL);
    } else {
      console.error('[API] Error:', error.message);
    }
    return Promise.reject(error);
  }
);

// ==================== SERVICIOS DE AUTENTICACIÓN ====================

export const authService = {
  register: async (email, password, name, phone = '') => {
    try {
      console.log('[AUTH] Registrando usuario:', { email, name, phone });

      const response = await apiClient.post('/auth/register', {
        email,
        password,
        name,
        phone,
      });

      console.log('[AUTH] Respuesta de registro:', response.data);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('[AUTH] Error en registro:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Error al registrar. Verifica tu conexión.',
      };
    }
  },

  login: async (email, password) => {
    try {
      console.log('[AUTH] Iniciando sesion:', { email });

      const response = await apiClient.post('/auth/login', {
        email,
        password,
      });

      console.log('[AUTH] Respuesta de login:', response.data);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('[AUTH] Error en login:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Credenciales inválidas.',
      };
    }
  },

  getCurrentUser: async () => {
    try {
      console.log('[AUTH] Obteniendo usuario actual...');

      const response = await apiClient.get('/auth/me');

      console.log('[AUTH] Usuario actual:', response.data);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('[AUTH] Error al obtener usuario:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Error al obtener usuario',
      };
    }
  },
  updateProfile: async (profileData) => {
    try {
      const response = await apiClient.put('/auth/me', profileData);
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Error al actualizar perfil',
      };
    }
  },
};

// ==================== SERVICIOS DE ADMINISTRACIÓN ====================

export const adminService = {
  createUser: async (userData) => {
    try {
      const response = await apiClient.post('/admin/users', userData);
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Error al crear usuario'
      };
    }
  },

  getUsers: async () => {
    try {
      const response = await apiClient.get('/admin/users');
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: error.response?.data?.message || 'Error al obtener usuarios' };
    }
  },

  updateUser: async (userId, userData) => {
    try {
      const response = await apiClient.put(`/admin/users/${userId}`, userData);
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: error.response?.data?.message || 'Error al actualizar usuario' };
    }
  },

  deleteUser: async (userId) => {
    try {
      const response = await apiClient.delete(`/admin/users/${userId}`);
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: error.response?.data?.message || 'Error al eliminar usuario' };
    }
  }
};

// ==================== SERVICIOS DE ADMIN - RESTAURANTES ====================

export const adminRestaurantService = {
  getRestaurants: async () => {
    try {
      const response = await apiClient.get('/admin/restaurants');
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: error.response?.data?.message || 'Error al obtener restaurantes' };
    }
  },

  createRestaurant: async (payload) => {
    try {
      const response = await apiClient.post('/admin/restaurants', payload);
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: error.response?.data?.message || 'Error al crear restaurante' };
    }
  },

  updateRestaurant: async (id, payload) => {
    try {
      const response = await apiClient.put(`/admin/restaurants/${id}`, payload);
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: error.response?.data?.message || 'Error al actualizar restaurante' };
    }
  },

  deleteRestaurant: async (id) => {
    try {
      const response = await apiClient.delete(`/admin/restaurants/${id}`);
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: error.response?.data?.message || 'Error al eliminar restaurante' };
    }
  }
};

export const myService = {
  getMyRestaurants: async () => {
    try {
      const response = await apiClient.get('/my/restaurants');
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: error.response?.data?.message || 'Error al obtener restaurantes del usuario' };
    }
  }
};

// ==================== SERVICIOS DE RESTAURANTES ====================

export const restaurantService = {
  getAll: async (params = {}) => {
    try {
      const response = await apiClient.get('/restaurants', { params });
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Error al obtener restaurantes',
      };
    }
  },

  getById: async (restaurantId) => {
    try {
      const response = await apiClient.get(`/restaurants/${restaurantId}`);
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Error al obtener restaurante',
      };
    }
  },
};

// ==================== SERVICIOS DE CATEGORÍAS ====================

export const categoryService = {
  getAll: async () => {
    try {
      const response = await apiClient.get('/categories');
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Error al obtener categorías',
      };
    }
  },
};

// ==================== SERVICIOS DE PLATILLOS ====================

export const dishService = {
  getAll: async (params = {}) => {
    try {
      const response = await apiClient.get('/dishes', { params });
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Error al obtener platillos',
      };
    }
  },

  getById: async (dishId) => {
    try {
      const response = await apiClient.get(`/dishes/${dishId}`);
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Error al obtener platillo',
      };
    }
  },

  getByRestaurant: async (restaurantId) => {
    try {
      const response = await apiClient.get('/dishes', {
        params: { restaurantId },
      });
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Error al obtener platillos',
      };
    }
  },
  createDish: async (restaurantId, payload) => {
    try {
      // If payload contains a local image (expo-image-picker), send multipart/form-data
      let config = {};
      let body = payload;
      if (payload) {
        const hasArray = Array.isArray(payload.images) && payload.images.length > 0;
        const hasSingle = payload.image && payload.image.uri;
        if (hasArray || hasSingle) {
          const form = new FormData();
          // append other fields except images/image
          Object.keys(payload).forEach((k) => {
            if (k === 'image' || k === 'images') return;
            const v = payload[k];
            if (v !== undefined && v !== null) form.append(k, v);
          });

          // handle array of images
          if (hasArray) {
            payload.images.forEach((img) => {
              if (!img || !img.uri) return;
              const uri = img.uri;
              const filename = img.name || uri.split('/').pop();
              const match = (filename || '').match(/\.([0-9a-z]+)(?:[?#]|$)/i);
              const ext = match ? match[1] : 'jpg';
              const type = img.type || `image/${ext}`;
              form.append('images', { uri, name: filename, type });
            });
          }

          // handle single image fallback
          if (hasSingle) {
            const uri = payload.image.uri;
            const filename = payload.image.name || uri.split('/').pop();
            const match = (filename || '').match(/\.([0-9a-z]+)(?:[?#]|$)/i);
            const ext = match ? match[1] : 'jpg';
            const type = payload.image.type || `image/${ext}`;
            form.append('image', { uri, name: filename, type });
          }

          body = form;
          config = { headers: { 'Content-Type': 'multipart/form-data' } };
        }
      }

      const response = await apiClient.post(`/restaurants/${restaurantId}/dishes`, body, config);
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: error.response?.data?.message || 'Error al crear platillo' };
    }
  },

  updateDish: async (dishId, payload) => {
    try {
      let config = {};
      let body = payload;
      if (payload) {
        const hasArray = Array.isArray(payload.images) && payload.images.length > 0;
        const hasSingle = payload.image && payload.image.uri;
        if (hasArray || hasSingle) {
          const form = new FormData();
          Object.keys(payload).forEach((k) => {
            if (k === 'image' || k === 'images') return;
            const v = payload[k];
            if (v !== undefined && v !== null) form.append(k, v);
          });

          if (hasArray) {
            payload.images.forEach((img) => {
              if (!img || !img.uri) return;
              const uri = img.uri;
              const filename = img.name || uri.split('/').pop();
              const match = (filename || '').match(/\.([0-9a-z]+)(?:[?#]|$)/i);
              const ext = match ? match[1] : 'jpg';
              const type = img.type || `image/${ext}`;
              form.append('images', { uri, name: filename, type });
            });
          }

          if (hasSingle) {
            const uri = payload.image.uri;
            const filename = payload.image.name || uri.split('/').pop();
            const match = (filename || '').match(/\.([0-9a-z]+)(?:[?#]|$)/i);
            const ext = match ? match[1] : 'jpg';
            const type = payload.image.type || `image/${ext}`;
            form.append('image', { uri, name: filename, type });
          }

          body = form;
          config = { headers: { 'Content-Type': 'multipart/form-data' } };
        }
      }

      const response = await apiClient.put(`/dishes/${dishId}`, body, config);
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: error.response?.data?.message || 'Error al actualizar platillo' };
    }
  },

  deleteDish: async (dishId) => {
    try {
      const response = await apiClient.delete(`/dishes/${dishId}`);
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: error.response?.data?.message || 'Error al eliminar platillo' };
    }
  },
};

// ==================== SERVICIOS DE CARRITO ====================

export const cartService = {
  addItem: async (dishId, quantity) => {
    try {
      console.log('[CART] Agregando al carrito:', { dishId, quantity });
      // Por ahora simulado, después conectar con backend
      return {
        success: true,
        message: 'Producto agregado al carrito'
      };
    } catch (error) {
      return {
        success: false,
        error: 'Error al agregar al carrito',
      };
    }
  },

  getCart: async () => {
    try {
      return { success: true, data: { items: [], total: 0 } };
    } catch (error) {
      return {
        success: false,
        error: 'Error al obtener carrito',
      };
    }
  },

  removeItem: async (itemId) => {
    try {
      return { success: true, message: 'Item eliminado' };
    } catch (error) {
      return {
        success: false,
        error: 'Error al eliminar item',
      };
    }
  },

  updateQuantity: async (itemId, quantity) => {
    try {
      return { success: true, message: 'Cantidad actualizada' };
    } catch (error) {
      return {
        success: false,
        error: 'Error al actualizar cantidad',
      };
    }
  },

  clear: async () => {
    try {
      return { success: true, message: 'Carrito limpiado' };
    } catch (error) {
      return {
        success: false,
        error: 'Error al limpiar carrito',
      };
    }
  },
};

// ==================== SERVICIOS DE PEDIDOS ====================

export const orderService = {
  create: async (orderData) => {
    try {
      const response = await apiClient.post('/orders', orderData);
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Error al crear pedido',
      };
    }
  },

  getAll: async () => {
    try {
      const response = await apiClient.get('/orders');
      // Return response.data.orders because backend returns { orders: [], total: N }
      return { success: true, data: response.data.orders };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Error al obtener pedidos',
      };
    }
  },

  getById: async (orderId) => {
    try {
      const response = await apiClient.get(`/orders/${orderId}`);
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Error al obtener pedido',
      };
    }
  },

  updateStatus: async (orderId, status) => {
    try {
      const response = await apiClient.put(`/orders/${orderId}/status`, { status });
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Error al actualizar estado de pedido',
      };
    }
  },

  confirmReceived: async (orderId) => {
    try {
      const response = await apiClient.put(`/orders/${orderId}/confirm-received`);
      return { success: true, message: response.data.message };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Error al confirmar recepción',
      };
    }
  },

  cancelOrder: async (orderId, reason, cancelled_by) => {
    try {
      const response = await apiClient.put(`/orders/${orderId}/cancel`, {
        reason,
        cancelled_by
      });
      return { success: true, message: response.data.message };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Error al cancelar pedido',
      };
    }
  },
};

// ==================== SERVICIOS DE REPARTIDOR ====================

export const deliveryService = {
  getAvailableOrders: async () => {
    try {
      const response = await apiClient.get('/delivery/orders/available');
      return { success: true, data: response.data.orders };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Error al obtener pedidos disponibles',
      };
    }
  },

  acceptOrder: async (orderId) => {
    try {
      const response = await apiClient.post(`/delivery/orders/${orderId}/accept`);
      return { success: true, message: response.data.message };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Error al aceptar pedido',
      };
    }
  },

  updateLocation: async (coords) => {
    try {
      // Backend expects GeoJSON format: [longitude, latitude]
      const response = await apiClient.put('/delivery-persons/location', {
        coordinates: [coords.longitude, coords.latitude]
      });
      return { success: true };
    } catch (error) {
      // Silent fail for location updates to avoid spamming UI
      console.log('Location update failed:', error.message);
      return { success: false };
    }
  },

  confirmDelivery: async (orderId) => {
    try {
      const response = await apiClient.put(`/orders/${orderId}/confirm-delivery`);
      return { success: true, message: response.data.message };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Error al confirmar entrega',
      };
    }
  },

  getOrderLocation: async (orderId) => {
    try {
      const response = await apiClient.get(`/orders/${orderId}/track`);
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Error al obtener ubicación',
      };
    }
  },
};

// ==================== SERVICIOS DE DIRECCIONES ====================

export const addressService = {
  getAll: async () => {
    try {
      const response = await apiClient.get('/addresses');
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Error al obtener direcciones',
      };
    }
  },

  create: async (addressData) => {
    try {
      const response = await apiClient.post('/addresses', addressData);
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Error al crear dirección',
      };
    }
  },

  update: async (addressId, addressData) => {
    try {
      const response = await apiClient.put(`/addresses/${addressId}`, addressData);
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Error al actualizar dirección',
      };
    }
  },

  'delete': async (addressId) => {
    try {
      const response = await apiClient.delete(`/addresses/${addressId}`);
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Error al eliminar dirección',
      };
    }
  },
};

// ==================== UTILIDADES ====================

export const apiUtils = {
  healthCheck: async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/health`, {
        timeout: 5000
      });
      console.log('[API] Health check exitoso:', response.data);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('[API] Health check fallo:', error.message);
      return {
        success: false,
        error: 'API no disponible. Verifica que Flask esté corriendo en: ' + API_BASE_URL
      };
    }
  },

  getConfig: async () => {
    try {
      const response = await apiClient.get('/config');
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: 'Error al obtener configuración',
      };
    }
  },

  search: async (query, type = 'all') => {
    try {
      const response = await apiClient.get('/search', {
        params: { q: query, type },
      });
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Error en la búsqueda',
      };
    }
  },
};

// ==================== SERVICIOS DE MACHINE LEARNING ====================

export const mlService = {
  // Obtener platillos similares
  getSimilarDishes: async (dishId) => {
    try {
      console.log('[ML] Obteniendo platillos similares para:', dishId);

      const response = await apiClient.get(`/ml/similar-dishes/${dishId}`);

      console.log('[ML] Platillos similares:', response.data);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('[ML] Error obteniendo platillos similares:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Error al obtener recomendaciones',
      };
    }
  },

  // Obtener recomendaciones personalizadas
  getPersonalizedRecommendations: async (limit = 10) => {
    try {
      console.log('[ML] Obteniendo recomendaciones personalizadas...');

      const response = await apiClient.get('/ml/personalized-recommendations', {
        params: { limit }
      });

      console.log('[ML] Recomendaciones recibidas:', response.data.recommendations?.length);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('[ML] Error obteniendo recomendaciones:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Error al obtener recomendaciones',
      };
    }
  },

  // Obtener predicción de demanda (para dueños de restaurantes)
  getDemandForecast: async (restaurantId) => {
    try {
      console.log('[ML] Obteniendo prediccion de demanda para:', restaurantId);

      const response = await apiClient.get(`/ml/demand-forecast/${restaurantId}`);

      console.log('[ML] Prediccion recibida');
      return { success: true, data: response.data };
    } catch (error) {
      console.error('[ML] Error obteniendo prediccion:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Error al obtener predicción',
      };
    }
  },

  // Obtener insights del restaurante
  getRestaurantInsights: async (restaurantId) => {
    try {
      console.log('[ML] Obteniendo insights para:', restaurantId);

      const response = await apiClient.get(`/ml/restaurant-insights/${restaurantId}`);

      console.log('[ML] Insights recibidos');
      return { success: true, data: response.data };
    } catch (error) {
      console.error('[ML] Error obteniendo insights:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Error al obtener insights',
      };
    }
  },

  // Obtener restaurantes similares
  getSimilarRestaurants: async (restaurantId) => {
    try {
      console.log('[ML] Obteniendo restaurantes similares para:', restaurantId);

      const response = await apiClient.get(`/ml/similar-restaurants/${restaurantId}`);

      return { success: true, data: response.data };
    } catch (error) {
      console.error('[ML] Error obteniendo restaurantes similares:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Error al obtener restaurantes similares',
      };
    }
  }
};

export default apiClient;