/**
 * ============================================================================
 * App.tsx - Punto de entrada principal de DeliveryApp
 * ============================================================================
 * 
 * Descripcion:
 *   Componente raiz de la aplicacion React Native para delivery de alimentos.
 *   Configura la navegacion principal, proveedores de contexto y estructura
 *   de tabs segun el rol del usuario autenticado.
 * 
 * Estructura de Navegacion:
 *   - AuthStack: Pantallas de autenticacion (Login, Register)
 *   - CustomerTabs: Navegacion para clientes (Home, Cart, Orders, Profile)
 *   - AdminTabs: Navegacion para administradores (Dashboard, Restaurants, Users)
 *   - DeliveryTabs: Navegacion para repartidores (Available Orders, Profile)
 *   - RestaurantOwnerTabs: Navegacion para duenos de restaurantes (Orders, Dishes)
 * 
 * Proveedores de Contexto:
 *   - AuthProvider: Manejo de autenticacion y sesion de usuario
 *   - CartProvider: Estado global del carrito de compras
 *   - AlertProvider: Sistema de alertas personalizadas
 * 
 * Dependencias principales:
 *   - @react-navigation: Sistema de navegacion
 *   - react-native-gesture-handler: Manejo de gestos
 *   - expo-vector-icons: Iconos de la aplicacion
 * 
 * ============================================================================
 */

// ============================================================================
// IMPORTS - Dependencias de React y React Native
// ============================================================================
import React, { useEffect } from 'react';
import { StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import COLORS from './src/theme/colors';

// ============================================================================
// IMPORTS - Navegacion
// ============================================================================
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

// ============================================================================
// IMPORTS - Contextos de la aplicacion
// ============================================================================
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { CartProvider } from './src/context/CartContext';
import { AlertProvider } from './src/context/AlertContext';

// ============================================================================
// IMPORTS - Pantallas de Autenticacion
// ============================================================================
import { LoginScreen } from './src/screens/auth/LoginScreen';
import { RegisterScreen } from './src/screens/auth/RegisterScreen';

// ============================================================================
// IMPORTS - Pantallas de Cliente
// ============================================================================
import { HomeScreen } from './src/screens/customer/HomeScreen';
import { MenuDetailScreen } from './src/screens/customer/MenuDetailScreen';
import { CartScreen } from './src/screens/customer/CartScreen';
import { OrdersScreen } from './src/screens/customer/OrdersScreen';
import OrderDetailScreen from './src/screens/customer/OrderDetailScreen';
import ProfileScreen from './src/screens/customer/ProfileScreen';
import { OrderTrackingScreen } from './src/screens/customer/OrderTrackingScreen';

// ============================================================================
// IMPORTS - Pantallas de Administrador
// ============================================================================
import AdminUsersScreen from './src/screens/admin/AdminUsersScreen';
import AdminRestaurantsScreen from './src/screens/admin/AdminRestaurantsScreen';
import AdminDashboardScreen from './src/screens/admin/AdminDashboardScreen';
import AdminOrdersScreen from './src/screens/admin/AdminOrdersScreen';

// ============================================================================
// IMPORTS - Pantallas de Dueno de Restaurante
// ============================================================================
import OwnerDishesScreen from './src/screens/owner/OwnerDishesScreen';

// ============================================================================
// IMPORTS - Pantallas de Repartidor
// ============================================================================
import { DeliveryAvailableOrdersScreen } from './src/screens/delivery/DeliveryAvailableOrdersScreen';
import { DeliveryMapScreen } from './src/screens/delivery/DeliveryMapScreen';

// ============================================================================
// CONFIGURACION DE NAVEGACION
// ============================================================================

/**
 * Instancias de navegadores.
 * Stack: Navegacion en pila (push/pop)
 * Tab: Navegacion con barra inferior de pestanas
 */
const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

/**
 * AuthStack - Navegador de autenticacion
 * 
 * Contiene las pantallas de acceso para usuarios no autenticados:
 * - Login: Inicio de sesion
 * - Register: Registro de nuevos usuarios
 */
const AuthStack = () => (
  <Stack.Navigator
    screenOptions={{
      headerShown: false,
    }}
  >
    <Stack.Screen name="Login" component={LoginScreen} />
    <Stack.Screen
      name="Register"
      component={RegisterScreen}
      options={{
        contentStyle: { backgroundColor: '#F5F5F5' },
      }}
    />
  </Stack.Navigator>
);

/**
 * HomeStack - Navegador de pantalla principal
 * 
 * Stack de navegacion para la seccion Home del cliente:
 * - HomeMain: Pantalla principal con restaurantes y recomendaciones
 * - MenuDetail: Detalle del menu de un restaurante
 */
const HomeStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="HomeMain" component={HomeScreen} />
    <Stack.Screen
      name="MenuDetail"
      component={MenuDetailScreen}
      options={{ contentStyle: { backgroundColor: '#F5F5F5' } }}
    />
  </Stack.Navigator>
);

/**
 * OrdersStack - Navegador de pedidos del cliente
 * 
 * Stack de navegacion para la gestion de ordenes:
 * - OrdersList: Lista de pedidos del cliente
 * - OrderDetail: Detalle de un pedido especifico
 * - OrderTracking: Seguimiento en tiempo real del pedido
 */
const OrdersStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="OrdersList" component={OrdersScreen} />
    <Stack.Screen name="OrderDetail" component={OrderDetailScreen} />
    <Stack.Screen name="OrderTracking" component={OrderTrackingScreen} />
  </Stack.Navigator>
);

/**
 * RestaurantOrdersStack - Navegador de ordenes para duenos de restaurante
 * 
 * Reutiliza AdminOrdersScreen para mostrar ordenes del restaurante.
 */
const RestaurantOrdersStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="RestaurantOrders" component={AdminOrdersScreen} />
  </Stack.Navigator>
);

/**
 * CartStack - Navegador del carrito de compras
 * 
 * Stack simple con la pantalla del carrito.
 */
const CartStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Cart" component={CartScreen} />
  </Stack.Navigator>
);

const CustomerTabs = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarIcon: ({ focused, color, size }) => {
        let iconName: any = 'home-outline';
        if (route.name === 'Home') iconName = focused ? 'home' : 'home-outline';
        else if (route.name === 'Cart') iconName = focused ? 'cart' : 'cart-outline';
        else if (route.name === 'Orders') iconName = focused ? 'receipt' : 'receipt-outline';
        else if (route.name === 'Profile') iconName = focused ? 'person' : 'person-outline';

        return <Ionicons name={iconName} size={22} color={focused ? COLORS.accent : '#8E8E93'} />;
      },
      tabBarActiveTintColor: COLORS.accent,
      tabBarInactiveTintColor: '#8E8E93',
      tabBarShowLabel: true,
      tabBarStyle: {
        height: 70,
        paddingBottom: 10,
        backgroundColor: COLORS.white,
        borderTopWidth: 1,
        borderTopColor: COLORS.border,
      },
      tabBarLabelStyle: { fontSize: 12, marginBottom: 6 },
    })}
  >
    <Tab.Screen name="Home" component={HomeStack} options={{ title: 'Inicio' }} />
    <Tab.Screen name="Cart" component={CartStack} options={{ title: 'Carrito' }} />
    <Tab.Screen name="Orders" component={OrdersStack} options={{ title: 'Pedidos' }} />
    <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Perfil' }} />
  </Tab.Navigator>
);

const AdminTabs = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarIcon: ({ focused }) => {
        let iconName: any = 'home-outline';
        if (route.name === 'Dashboard') iconName = focused ? 'speedometer' : 'speedometer-outline';
        else if (route.name === 'RestaurantsAdmin') iconName = focused ? 'restaurant' : 'restaurant-outline';
        else if (route.name === 'Users') iconName = focused ? 'people' : 'people-outline';
        else if (route.name === 'Profile') iconName = focused ? 'person' : 'person-outline';

        return <Ionicons name={iconName} size={22} color={focused ? COLORS.accent : '#8E8E93'} />;
      },
      tabBarActiveTintColor: COLORS.accent,
      tabBarInactiveTintColor: '#8E8E93',
      tabBarShowLabel: true,
      tabBarStyle: {
        height: 70,
        paddingBottom: 10,
        backgroundColor: COLORS.white,
        borderTopWidth: 1,
        borderTopColor: COLORS.border,
      },
      tabBarLabelStyle: { fontSize: 12, marginBottom: 6 },
    })}
  >
    <Tab.Screen name="Dashboard" component={AdminDashboardScreen} options={{ title: 'Dashboard' }} />
    <Tab.Screen name="RestaurantsAdmin" component={AdminRestaurantsScreen} options={{ title: 'Restaurantes' }} />
    <Tab.Screen name="Users" component={AdminUsersScreen} options={{ title: 'Usuarios' }} />
    <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Perfil' }} />
  </Tab.Navigator>
);

const DeliveryStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="AvailableOrders" component={DeliveryAvailableOrdersScreen as any} />
    <Stack.Screen name="DeliveryMap" component={DeliveryMapScreen} />
  </Stack.Navigator>
);

const DeliveryTabs = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarIcon: ({ focused }) => {
        let iconName: any = 'home-outline';
        if (route.name === 'DeliveryHome') iconName = focused ? 'bicycle' : 'bicycle-outline';
        else if (route.name === 'Profile') iconName = focused ? 'person' : 'person-outline';

        return <Ionicons name={iconName} size={22} color={focused ? COLORS.accent : '#8E8E93'} />;
      },
      tabBarActiveTintColor: COLORS.accent,
      tabBarInactiveTintColor: '#8E8E93',
      tabBarShowLabel: true,
      tabBarStyle: {
        height: 70,
        paddingBottom: 10,
        backgroundColor: COLORS.white,
        borderTopWidth: 1,
        borderTopColor: COLORS.border,
      },
      tabBarLabelStyle: { fontSize: 12, marginBottom: 6 },
    })}
  >
    <Tab.Screen name="DeliveryHome" component={DeliveryStack} options={{ title: 'Pedidos' }} />
    <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Perfil' }} />
  </Tab.Navigator>
);

// Restaurant Owner Tabs - uses AdminOrdersScreen for orders
const RestaurantOwnerTabs = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarIcon: ({ focused }) => {
        let iconName: any = 'home-outline';
        if (route.name === 'Orders') iconName = focused ? 'receipt' : 'receipt-outline';
        else if (route.name === 'Dishes') iconName = focused ? 'fast-food' : 'fast-food-outline';
        else if (route.name === 'Profile') iconName = focused ? 'person' : 'person-outline';

        return <Ionicons name={iconName} size={22} color={focused ? COLORS.accent : '#8E8E93'} />;
      },
      tabBarActiveTintColor: COLORS.accent,
      tabBarInactiveTintColor: '#8E8E93',
      tabBarShowLabel: true,
      tabBarStyle: {
        height: 70,
        paddingBottom: 10,
        backgroundColor: COLORS.white,
        borderTopWidth: 1,
        borderTopColor: COLORS.border,
      },
      tabBarLabelStyle: { fontSize: 12, marginBottom: 6 },
    })}
  >
    <Tab.Screen name="Orders" component={RestaurantOrdersStack} options={{ title: 'Órdenes' }} />
    <Tab.Screen name="Dishes" component={OwnerDishesScreen} options={{ title: 'Platillos' }} />
    <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Perfil' }} />
  </Tab.Navigator>
);

const RootNavigator = () => {
  const { user, userToken, isLoading, restoreToken } = useAuth();

  useEffect(() => {
    restoreToken();
  }, []);

  if (isLoading) {
    return null;
  }

  return (
    <NavigationContainer>
      {userToken ? (
        user?.role === 'admin' ? <AdminTabs /> :
          user?.role === 'restaurant_owner' ? (
            <RestaurantOwnerTabs />
          ) : user?.role === 'delivery' ? (
            <DeliveryTabs />
          ) : (
            <CustomerTabs />
          )
      ) : (
        <AuthStack />
      )}
    </NavigationContainer>
  );
};

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthProvider>
        <CartProvider>
          <AlertProvider>
            <StatusBar
              barStyle="light-content"
              backgroundColor="#000000ff"
              translucent={false}
            />
            <RootNavigator />
          </AlertProvider>
        </CartProvider>
      </AuthProvider>
    </GestureHandlerRootView>
  );
}