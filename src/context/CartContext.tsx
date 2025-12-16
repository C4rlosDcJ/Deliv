/**
 * ============================================================================
 * CartContext.tsx - Contexto del Carrito de Compras
 * ============================================================================
 * 
 * Descripcion:
 *   Proveedor de contexto para el manejo del carrito de compras.
 *   Gestiona el estado global de los productos agregados, calculo de totales
 *   y persistencia en almacenamiento local.
 * 
 * Funcionalidades:
 *   - Agregar productos al carrito con opciones personalizadas
 *   - Actualizar cantidades de productos
 *   - Eliminar productos del carrito
 *   - Persistencia automatica con AsyncStorage
 *   - Calculo automatico del total
 * 
 * Uso:
 *   const { cartItems, addToCart, clearCart } = useCart();
 * 
 * ============================================================================
 */

import React, { createContext, useState, useContext, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Interface que define la estructura de un item del carrito.
 */
interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
  color?: string;
  options?: {
    size?: string;
    extras?: string[];
    [key: string]: any;
  };
  [key: string]: any;
}

/**
 * Interface que define los metodos y propiedades disponibles en el contexto.
 */
interface CartContextType {
  cartItems: CartItem[];
  total: number;
  isLoading: boolean;
  addToCart: (product: any, quantity?: number, options?: any) => void;
  removeFromCart: (itemId: string, options?: any) => void;
  updateQuantity: (itemId: string, quantity: number, options?: any) => void;
  clearCart: () => Promise<void>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

/**
 * CartProvider - Componente proveedor del contexto del carrito.
 * 
 * Envuelve la aplicacion para proporcionar acceso al estado del carrito
 * y metodos de gestion a todos los componentes hijos.
 * 
 * @param children - Componentes hijos que tendran acceso al contexto
 */
export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  // Cargar carrito guardado al iniciar
  useEffect(() => {
    loadCart();
  }, []);

  // Guardar y recalcular total cuando cambia el carrito
  useEffect(() => {
    saveCart();
    calculateTotal();
  }, [cartItems]);

  /**
   * Carga el carrito desde el almacenamiento local.
   */
  const loadCart = async () => {
    try {
      const storedCart = await AsyncStorage.getItem('cart');
      if (storedCart) {
        setCartItems(JSON.parse(storedCart));
      }
    } catch (error) {
      console.error('Error loading cart:', error);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Guarda el carrito actual en el almacenamiento local.
   */
  const saveCart = async () => {
    try {
      await AsyncStorage.setItem('cart', JSON.stringify(cartItems));
    } catch (error) {
      console.error('Error saving cart:', error);
    }
  };

  /**
   * Calcula el total del carrito sumando precio * cantidad de cada item.
   */
  const calculateTotal = () => {
    const newTotal = cartItems.reduce((sum, item) => {
      return sum + (item.price * item.quantity);
    }, 0);
    setTotal(newTotal);
  };

  /**
   * Agrega un producto al carrito o incrementa su cantidad si ya existe.
   * 
   * @param product - Producto a agregar
   * @param quantity - Cantidad a agregar (por defecto 1)
   * @param options - Opciones personalizadas del producto (tamano, extras, etc.)
   */
  const addToCart = (product: any, quantity: number = 1, options: any = {}) => {
    setCartItems(prevItems => {
      // Buscar si existe un item con el mismo ID y mismas opciones
      const existingItemIndex = prevItems.findIndex(
        item => item.id === product.id &&
          JSON.stringify(item.options) === JSON.stringify(options)
      );

      if (existingItemIndex > -1) {
        // Actualizar cantidad del item existente
        const newItems = [...prevItems];
        newItems[existingItemIndex].quantity += quantity;
        return newItems;
      } else {
        // Agregar nuevo item al carrito
        return [...prevItems, {
          ...product,
          quantity,
          options,
          id: product.id || product._id
        }];
      }
    });
  };

  /**
   * Elimina un producto del carrito.
   * 
   * @param itemId - ID del producto a eliminar
   * @param options - Opciones del producto (para identificar variantes)
   */
  const removeFromCart = (itemId: string, options: any = {}) => {
    setCartItems(prevItems =>
      prevItems.filter(item =>
        !(item.id === itemId && JSON.stringify(item.options) === JSON.stringify(options))
      )
    );
  };

  /**
   * Actualiza la cantidad de un producto en el carrito.
   * Si la cantidad es menor a 1, elimina el producto.
   * 
   * @param itemId - ID del producto
   * @param quantity - Nueva cantidad
   * @param options - Opciones del producto
   */
  const updateQuantity = (itemId: string, quantity: number, options: any = {}) => {
    if (quantity < 1) {
      removeFromCart(itemId, options);
      return;
    }

    setCartItems(prevItems =>
      prevItems.map(item =>
        (item.id === itemId && JSON.stringify(item.options) === JSON.stringify(options))
          ? { ...item, quantity }
          : item
      )
    );
  };

  /**
   * Limpia completamente el carrito.
   */
  const clearCart = async () => {
    setCartItems([]);
    await AsyncStorage.removeItem('cart');
  };

  const value: CartContextType = {
    cartItems,
    total,
    isLoading,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
  };

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
};

/**
 * Hook personalizado para acceder al contexto del carrito.
 * 
 * @returns El contexto del carrito con todos sus metodos y propiedades
 * @throws Error si se usa fuera de un CartProvider
 */
export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};