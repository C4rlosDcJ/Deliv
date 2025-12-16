/**
 * ============================================================================
 * AuthContext.tsx - Contexto de Autenticacion
 * ============================================================================
 * 
 * Descripcion:
 *   Proveedor de contexto para el manejo de autenticacion en la aplicacion.
 *   Gestiona el estado de sesion del usuario, tokens JWT y operaciones de
 *   login, registro, logout y actualizacion de perfil.
 * 
 * Funcionalidades:
 *   - Persistencia de sesion con AsyncStorage
 *   - Restauracion automatica de token al iniciar
 *   - Validacion de token con el servidor
 *   - Manejo de estados de carga
 * 
 * Uso:
 *   const { user, login, logout } = useAuth();
 * 
 * ============================================================================
 */

import React, { createContext, useState, useContext, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authService } from '../services/api';

/**
 * Interface que define la estructura de un usuario autenticado.
 */
interface User {
  id: string;
  name: string;
  email: string;
  [key: string]: any;
}

/**
 * Interface que define los metodos y propiedades disponibles en el contexto.
 */
interface AuthContextType {
  user: User | null;
  userToken: string | null;
  isLoading: boolean;
  isInitialized: boolean;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<{ success: boolean; error?: string }>;
  register: (email: string, password: string, name: string, phone?: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  restoreToken: () => Promise<void>;
  updateProfile: (profileData: Partial<User>) => Promise<{ success: boolean; error?: string }>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * AuthProvider - Componente proveedor del contexto de autenticacion.
 * 
 * Envuelve la aplicacion para proporcionar acceso al estado de autenticacion
 * y metodos de gestion de sesion a todos los componentes hijos.
 * 
 * @param children - Componentes hijos que tendran acceso al contexto
 */
export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [userToken, setUserToken] = useState<string | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  // Restaurar sesion al iniciar la aplicacion
  useEffect(() => {
    restoreToken();
  }, []);

  /**
   * Restaura la sesion del usuario desde el almacenamiento local.
   * Valida el token guardado con el servidor antes de restaurar la sesion.
   */
  const restoreToken = async () => {
    setIsLoading(true);
    try {
      const token = await AsyncStorage.getItem('userToken');
      const userData = await AsyncStorage.getItem('user');

      if (token && userData) {
        // Verificar que el token sea valido con el servidor
        const result = await authService.getCurrentUser();

        if (result.success) {
          setUserToken(token);
          setUser(result.data);
          console.log('Sesion restaurada:', result.data.name);
        } else {
          // Token expirado o invalido, limpiar almacenamiento
          await AsyncStorage.removeItem('userToken');
          await AsyncStorage.removeItem('user');
          console.log('Token expirado');
        }
      }
    } catch (error) {
      console.error('Error al restaurar sesion:', error);
      await AsyncStorage.removeItem('userToken');
      await AsyncStorage.removeItem('user');
    } finally {
      setIsLoading(false);
      setIsInitialized(true);
    }
  };

  /**
   * Inicia sesion con credenciales de email y contrasena.
   * 
   * @param email - Email del usuario
   * @param password - Contrasena del usuario
   * @param rememberMe - Si debe persistir la sesion (por defecto false)
   * @returns Objeto con estado de exito y posible mensaje de error
   */
  const login = async (email: string, password: string, rememberMe: boolean = false) => {
    setIsLoading(true);
    try {
      const result = await authService.login(email, password);

      if (result.success) {
        const { token, user: userData } = result.data;

        setUser(userData);
        setUserToken(token);

        // Persistir token en AsyncStorage para el interceptor de API
        try {
          await AsyncStorage.setItem('userToken', token);
          await AsyncStorage.setItem('user', JSON.stringify(userData));
        } catch (e) {
          console.warn('No se pudo guardar token en AsyncStorage:', e);
        }

        console.log('Login exitoso:', userData.name);
        return { success: true };
      } else {
        console.error('Error en login:', result.error);
        return { success: false, error: result.error };
      }
    } catch (error) {
      console.error('Error en login:', error);
      return { success: false, error: 'Error de conexion con el servidor' };
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Registra un nuevo usuario en el sistema.
   * 
   * @param email - Email del nuevo usuario
   * @param password - Contrasena del nuevo usuario
   * @param name - Nombre completo del usuario
   * @param phone - Telefono del usuario (opcional)
   * @returns Objeto con estado de exito y posible mensaje de error
   */
  const register = async (email: string, password: string, name: string, phone?: string) => {
    setIsLoading(true);
    try {
      const result = await authService.register(email, password, name, phone);

      if (result.success) {
        const { token, user: userData } = result.data;

        setUser(userData);
        setUserToken(token);
        await AsyncStorage.setItem('userToken', token);
        await AsyncStorage.setItem('user', JSON.stringify(userData));

        console.log('Registro exitoso:', userData.name);
        return { success: true };
      } else {
        console.error('Error en registro:', result.error);
        return { success: false, error: result.error };
      }
    } catch (error) {
      console.error('Error en registro:', error);
      return { success: false, error: 'Error de conexion con el servidor' };
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Cierra la sesion del usuario actual.
   * Limpia el estado local y el almacenamiento persistente.
   */
  const logout = async () => {
    setIsLoading(true);
    try {
      await AsyncStorage.removeItem('userToken');
      await AsyncStorage.removeItem('user');
      setUser(null);
      setUserToken(null);
      console.log('Logout exitoso');
    } catch (error) {
      console.error('Error en logout:', error);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Actualiza el perfil del usuario autenticado.
   * 
   * @param profileData - Datos parciales del perfil a actualizar
   * @returns Objeto con estado de exito y posible mensaje de error
   */
  const updateProfile = async (profileData: Partial<User>) => {
    setIsLoading(true);
    try {
      const result = await authService.updateProfile(profileData);
      if (result.success) {
        const updated = result.data;
        setUser(updated);
        await AsyncStorage.setItem('user', JSON.stringify(updated));
        console.log('Perfil actualizado');
        return { success: true };
      } else {
        console.error('Error al actualizar perfil:', result.error);
        return { success: false, error: result.error };
      }
    } catch (error) {
      console.error('Error al actualizar perfil:', error);
      return { success: false, error: 'Error de conexion' };
    } finally {
      setIsLoading(false);
    }
  };

  const value = {
    user,
    userToken,
    isLoading,
    isInitialized,
    login,
    register,
    logout,
    updateProfile,
    restoreToken,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

/**
 * Hook personalizado para acceder al contexto de autenticacion.
 * 
 * @returns El contexto de autenticacion con todos sus metodos y propiedades
 * @throws Error si se usa fuera de un AuthProvider
 */
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }
  return context;
};