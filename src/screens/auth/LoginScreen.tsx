import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useAlert } from '../../context/AlertContext';

const COLORS = {
  primary: '#FF1654',
  secondary: '#00D9FF',
  accent: '#FFAA00',
  background: '#F8F9FB',
  backgroundSecondary: '#FFFFFF',
  backgroundTertiary: '#F3F5F9',
  text: '#1A202C',
  textSecondary: '#4A5568',
  textTertiary: '#A0AEC0',
  border: '#E2E8F0',
  borderLight: '#EDF2F7',
  success: '#48BB78',
  error: '#F56565',
};

export const LoginScreen = ({ navigation }: any) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focused, setFocused] = useState<string | null>(null);
  const [rememberMe, setRememberMe] = useState(false);
  const { login, isLoading } = useAuth();
  const { showAlert } = useAlert();

  const handleLogin = async () => {
    if (!email.trim()) {
      showAlert({
        title: 'Error',
        message: 'Por favor ingresa tu email',
        type: 'error',
      });
      return;
    }

    if (!password.trim()) {
      showAlert({
        title: 'Error',
        message: 'Por favor ingresa tu contrasena',
        type: 'error',
      });
      return;
    }

    const result = await login(email, password, rememberMe);
    if (!result.success) {
      showAlert({
        title: 'Error de login',
        message: result.error,
        type: 'error',
      });
    }
  };

  const toggleRememberMe = () => {
    setRememberMe(!rememberMe);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header Decorativo con Gradient */}
        <LinearGradient
          colors={['#FF1654', '#FF6B9D', '#FFB84D']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerBg}
        >
          <View style={styles.headerContent}>
            <View style={styles.logoCircle}>
              <Ionicons name="pizza" size={45} color="#FFFFFF" />
            </View>
            <Text style={styles.brandTitle}>DeliveryApp</Text>
            <Text style={styles.brandSubtitle}>Tu comida, tu regla</Text>
          </View>

          {/* Ondas decorativas */}
          <View style={styles.waveContainer}>
            <View style={styles.wave} />
            <View style={styles.wave2} />
          </View>
        </LinearGradient>

        {/* Contenido Principal */}
        <View style={styles.mainContent}>
          <Text style={styles.welcomeTitle}>Bienvenido!</Text>
          <Text style={styles.welcomeDescription}>
            Inicia sesion para acceder a tus pedidos y disfrutar de comida deliciosa
          </Text>

          {/* Email Input */}
          <View style={styles.formGroup}>
            <Text style={styles.fieldLabel}>Correo Electronico</Text>
            <View
              style={[
                styles.inputBox,
                focused === 'email' && styles.inputBoxFocused,
              ]}
            >
              <TextInput
                style={styles.textInput}
                placeholder="tu@email.com"
                placeholderTextColor={COLORS.textTertiary}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!isLoading}
                onFocus={() => setFocused('email')}
                onBlur={() => setFocused(null)}
              />
            </View>
          </View>

          {/* Password Input */}
          <View style={styles.formGroup}>
            <View style={styles.labelRow}>
              <Text style={styles.fieldLabel}>Contrasena</Text>
              <TouchableOpacity>
                <Text style={styles.forgotLink}>Olvidaste?</Text>
              </TouchableOpacity>
            </View>
            <View
              style={[
                styles.inputBox,
                focused === 'password' && styles.inputBoxFocused,
              ]}
            >
              <TextInput
                style={styles.textInput}
                placeholder="Ingresa tu contrasena"
                placeholderTextColor={COLORS.textTertiary}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                editable={!isLoading}
                onFocus={() => setFocused('password')}
                onBlur={() => setFocused(null)}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={styles.togglePassword}
              >
                <Ionicons
                  name={showPassword ? 'eye' : 'eye-off'}
                  size={20}
                  color={COLORS.textTertiary}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Remember Me */}
          <TouchableOpacity
            style={styles.rememberContainer}
            onPress={toggleRememberMe}
            disabled={isLoading}
          >
            <View style={[
              styles.checkbox,
              rememberMe && styles.checkboxChecked
            ]}>
              {rememberMe && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
            </View>
            <Text style={styles.rememberText}>Recuerdame en este dispositivo</Text>
          </TouchableOpacity>

          {/* Login Button */}
          <LinearGradient
            colors={['#FF1654', '#FF4569']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.loginButtonGradient}
          >
            <TouchableOpacity
              onPress={handleLogin}
              disabled={isLoading}
              style={styles.loginButton}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" size="large" />
              ) : (
                <Text style={styles.loginButtonText}>Iniciar Sesion</Text>
              )}
            </TouchableOpacity>
          </LinearGradient>

          {/* Divider */}
          <View style={styles.dividerContainer}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>O continua con</Text>
            <View style={styles.dividerLine} />
          </View>

        </View>

        {/* Footer */}
        <View style={styles.footerContainer}>
          <Text style={styles.footerText}>No tienes cuenta? </Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('Register')}
            disabled={isLoading}
          >
            <Text style={styles.registerLink}>Crea una aqui</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    flexGrow: 1,
  },
  headerBg: {
    paddingTop: 40,
    paddingBottom: 60,
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  headerContent: {
    alignItems: 'center',
    zIndex: 2,
  },
  logoCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  brandTitle: {
    fontSize: 38,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 6,
    letterSpacing: 1,
  },
  brandSubtitle: {
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '500',
  },
  waveContainer: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    height: 50,
  },
  wave: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: '100%',
    height: 50,
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 50,
    borderTopRightRadius: 50,
  },
  wave2: {
    position: 'absolute',
    bottom: 10,
    left: 0,
    width: '100%',
    height: 40,
    backgroundColor: 'rgba(248, 249, 251, 0.5)',
    borderTopLeftRadius: 50,
    borderTopRightRadius: 50,
  },
  mainContent: {
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 20,
  },
  welcomeTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 10,
  },
  welcomeDescription: {
    fontSize: 15,
    color: COLORS.textSecondary,
    lineHeight: 22,
    marginBottom: 32,
  },
  formGroup: {
    marginBottom: 24,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: COLORS.border,
    paddingHorizontal: 16,
    paddingVertical: 14,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  inputBoxFocused: {
    borderColor: '#FF1654',
    shadowColor: '#FF1654',
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
    backgroundColor: '#FFF8F9',
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: COLORS.text,
    fontWeight: '500',
  },
  togglePassword: {
    padding: 8,
  },
  forgotLink: {
    fontSize: 12,
    color: '#FF1654',
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  rememberContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 28,
    paddingVertical: 5,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: COLORS.textTertiary,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundSecondary,
  },
  checkboxChecked: {
    borderColor: '#FF1654',
    backgroundColor: '#FF1654',
  },
  rememberText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  loginButtonGradient: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#FF1654',
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  loginButton: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loginButtonText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 28,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.border,
  },
  dividerText: {
    marginHorizontal: 12,
    fontSize: 12,
    color: COLORS.textTertiary,
    fontWeight: '600',
  },
  footerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingVertical: 24,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  footerText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  registerLink: {
    fontSize: 14,
    color: '#FF1654',
    fontWeight: '800',
    textDecorationLine: 'underline',
  },
});