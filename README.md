
# DeliveryApp - Aplicacion Movil

## Descripcion
Aplicacion movil para el servicio de delivery. Permite a los usuarios explorar restaurantes, realizar pedidos, rastrear entregas y gestionar su perfil. Tambien incluye interfaces para repartidores y administradores.

Desarrollada con React Native y Expo, ofreciendo una experiencia fluida y multiplataforma (iOS y Android).

## Tecnologias
- **React Native**: Framework base para desarrollo movil
- **Expo**: Plataforma y herramientas para React Native
- **TypeScript**: Superset de JavaScript para tipado estatico y codigo mas robusto
- **React Navigation**: Navegacion entre pantallas
- **Axios**: Cliente HTTP para comunicacion con la API
- **Zustand**: Gestion de estado global ligero y rapido
- **React Native Maps**: Integracion de mapas para rastreo y ubicacion

## Caracteristicas Principales
- **Autenticacion**: Login y registro de usuarios
- **Exploracion**: Listado de restaurantes por categorias y busqueda
- **Carrito de Compras**: Gestion de items y calculo de totales
- **Pedidos**: Proceso de checkout y creacion de ordenes
- **Rastreo**: Seguimiento en tiempo real del estado del pedido
- **Perfil**: Gestion de direcciones y datos personales
- **Interfaz de Repartidor**: Gestion de entregas asignadas (si aplica)

## Instalacion y Ejecucion

### 1. Requisitos Previos
- Node.js (LTS recomendado)
- NPM o Yarn
- Dispositivo fisico con Expo Go instalado o Emulador (Android Studio / Xcode)

### 2. Instalacion de Dependencias
Navega al directorio del proyecto e instala las dependencias:

```bash
npm install
```

### 3. Configuracion
Asegurate de que la API este corriendo y configurada. Si estas probando en un dispositivo fisico, necesitaras la IP local de tu computadora para conectar con el backend.

Verifica/Crea el archivo `.env` (si aplica) o revisa la configuracion de `axios` para apuntar a tu servidor local.

### 4. Ejecucion
Inicia el servidor de desarrollo de Expo:

```bash
npm start
```
Esto abrira una interfaz en tu terminal con un codigo QR. Escanealo con la app Expo Go en tu movil o presiona:
- `a` para abrir en emulador Android
- `i` para abrir en simulador iOS
- `w` para abrir en web

## Estructura del Proyecto
- `src/components`: Componentes reutilizables de UI
- `src/screens`: Pantallas principales de la aplicacion
- `src/navigation`: Configuracion de rutas y navegacion
- `src/services`: Logica de comunicacion con la API
- `src/store`: Estado global (Zustand)
- `src/types`: Definiciones de tipos TypeScript
- `assets`: Imagenes y fuentes

## Troubleshoting
- Si tienes problemas de conexion con la API en Android, usa `10.0.2.2` en lugar de `localhost`.
- Si usas dispositivo fisico, asegurate de que ambos (movil y PC) esten en la misma red Wi-Fi.
