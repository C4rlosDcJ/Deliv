/**
 * ============================================================================
 * AlertContext.tsx - Contexto de Alertas Personalizadas
 * ============================================================================
 * 
 * Descripcion:
 *   Proveedor de contexto para mostrar alertas personalizadas en la aplicacion.
 *   Permite mostrar mensajes de exito, error, advertencia e informacion
 *   con un diseno consistente en toda la app.
 * 
 * Tipos de alerta:
 *   - success: Operacion exitosa (verde)
 *   - error: Error o fallo (rojo)
 *   - warning: Advertencia (amarillo)
 *   - info: Informacion general (azul)
 * 
 * Uso:
 *   const { showAlert, hideAlert } = useAlert();
 *   showAlert({ title: 'Exito', message: 'Operacion completada', type: 'success' });
 * 
 * ============================================================================
 */

import React, { createContext, useState, useContext, useCallback, ReactNode } from 'react';
import { CustomAlert } from '../components/CustomAlert';

/**
 * Tipos de alerta disponibles en el sistema.
 */
type AlertType = 'success' | 'error' | 'warning' | 'info';

/**
 * Interface de configuracion para mostrar una alerta.
 */
interface AlertConfig {
  title: string;
  message: string;
  type?: AlertType;
  showCancel?: boolean;
  confirmText?: string;
  cancelText?: string;
  onConfirm?: (() => void) | null;
}

/**
 * Interface del estado interno de la alerta.
 */
interface AlertState extends AlertConfig {
  visible: boolean;
  type: AlertType;
  showCancel: boolean;
  confirmText: string;
  cancelText: string;
  onConfirm: (() => void) | null;
}

/**
 * Interface del contexto de alertas.
 */
interface AlertContextType {
  showAlert: (config: AlertConfig) => void;
  hideAlert: () => void;
}

const AlertContext = createContext<AlertContextType | undefined>(undefined);

/**
 * AlertProvider - Componente proveedor del contexto de alertas.
 * 
 * Envuelve la aplicacion para proporcionar acceso al sistema de alertas
 * a todos los componentes hijos. Renderiza el componente CustomAlert
 * de forma global.
 * 
 * @param children - Componentes hijos que tendran acceso al contexto
 */
export const AlertProvider = ({ children }: { children: ReactNode }) => {
  const [alertState, setAlertState] = useState<AlertState>({
    visible: false,
    title: '',
    message: '',
    type: 'info',
    showCancel: false,
    confirmText: 'Aceptar',
    cancelText: 'Cancelar',
    onConfirm: null,
  });

  /**
   * Muestra una alerta con la configuracion especificada.
   * 
   * @param config - Configuracion de la alerta
   */
  const showAlert = useCallback(({
    title,
    message,
    type = 'info',
    showCancel = false,
    confirmText = 'Aceptar',
    cancelText = 'Cancelar',
    onConfirm = null,
  }: AlertConfig) => {
    setAlertState({
      visible: true,
      title,
      message,
      type,
      showCancel,
      confirmText,
      cancelText,
      onConfirm,
    });
  }, []);

  /**
   * Oculta la alerta actual.
   */
  const hideAlert = useCallback(() => {
    setAlertState((prev) => ({ ...prev, visible: false }));
  }, []);

  /**
   * Maneja la confirmacion de la alerta.
   * Ejecuta el callback onConfirm si existe y luego oculta la alerta.
   */
  const handleConfirm = () => {
    if (alertState.onConfirm) {
      alertState.onConfirm();
    }
    hideAlert();
  };

  return (
    <AlertContext.Provider value={{ showAlert, hideAlert }}>
      {children}
      <CustomAlert
        visible={alertState.visible}
        title={alertState.title}
        message={alertState.message}
        type={alertState.type}
        showCancel={alertState.showCancel}
        confirmText={alertState.confirmText}
        cancelText={alertState.cancelText}
        onClose={hideAlert}
        onConfirm={handleConfirm}
      />
    </AlertContext.Provider>
  );
};

/**
 * Hook personalizado para acceder al contexto de alertas.
 * 
 * @returns El contexto de alertas con los metodos showAlert y hideAlert
 * @throws Error si se usa fuera de un AlertProvider
 */
export const useAlert = () => {
  const context = useContext(AlertContext);
  if (!context) {
    throw new Error('useAlert must be used within an AlertProvider');
  }
  return context;
};