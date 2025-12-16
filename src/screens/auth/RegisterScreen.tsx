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

export const RegisterScreen = ({ navigation }: any) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [focused, setFocused] = useState<string | null>(null);
  const { register, isLoading } = useAuth();
  const { showAlert } = useAlert();

  const getPasswordStrength = () => {
    if (password.length === 0) return { level: 0, text: '', color: COLORS.textTertiary };
    if (password.length < 6) return { level: 1, text: 'Debil', color: COLORS.error };
    if (password.length < 8) return { level: 2, text: 'Media', color: COLORS.accent };
    if (/[A-Z]/.test(password) && /[0-9]/.test(password)) return { level: 3, text: 'Fuerte', color: COLORS.success };
    return { level: 2, text: 'Media', color: COLORS.accent };
  };

  const validateForm = () => {
    if (!name.trim()) {
      showAlert({ title: 'Error', message: 'Por favor ingresa tu nombre', type: 'error' });
      return false;
    }
    if (name.trim().length < 3) {
      showAlert({ title: 'Error', message: 'El nombre debe tener al menos 3 caracteres', type: 'error' });
      return false;
    }
    if (!email.trim()) {
      showAlert({ title: 'Error', message: 'Por favor ingresa tu email', type: 'error' });
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showAlert({ title: 'Error', message: 'Por favor ingresa un email valido', type: 'error' });
      return false;
    }
    if (!password.trim()) {
      showAlert({ title: 'Error', message: 'Por favor ingresa una contrasena', type: 'error' });
      return false;
    }
    if (password.length < 6) {
      showAlert({ title: 'Error', message: 'La contrasena debe tener al menos 6 caracteres', type: 'error' });
      return false;
    }
    if (password !== confirmPassword) {
      showAlert({ title: 'Error', message: 'Las contrasenas no coinciden', type: 'error' });
      return false;
    }
    if (!phone.trim()) {
      showAlert({ title: 'Error', message: 'Por favor ingresa tu telefono', type: 'error' });
      return false;
    }
    if (!agreeTerms) {
      showAlert({ title: 'Error', message: 'Debes aceptar los terminos y condiciones', type: 'error' });
      return false;
    }
    return true;
  };

  const handleRegister = async () => {
    if (!validateForm()) return;

    const result = await register(email, password, name, phone);
    if (!result.success) {
      showAlert({ title: 'Error de registro', message: result.error, type: 'error' });
    }
  };

  const passwordStrength = getPasswordStrength();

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
          {/* Boton Atras */}
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>

          <View style={styles.headerContent}>
            <View style={styles.logoCircle}>
              <Ionicons name="person-add" size={40} color="#FFFFFF" />
            </View>
            <Text style={styles.brandTitle}>Crear Cuenta</Text>
            <Text style={styles.brandSubtitle}>Unete a DeliveryApp</Text>
          </View>

          {/* Ondas decorativas */}
          <View style={styles.waveContainer}>
            <View style={styles.wave} />
            <View style={styles.wave2} />
          </View>
        </LinearGradient>

        {/* Contenido Principal */}
        <View style={styles.mainContent}>
          <Text style={styles.welcomeTitle}>Registro</Text>
          <Text style={styles.welcomeDescription}>
            Completa tus datos para disfrutar de comida deliciosa
          </Text>

          {/* Nombre Input */}
          <View style={styles.formGroup}>
            <Text style={styles.fieldLabel}>Nombre Completo</Text>
            <View
              style={[
                styles.inputBox,
                focused === 'name' && styles.inputBoxFocused,
              ]}
            >
              <TextInput
                style={styles.textInput}
                placeholder="Juan Garcia"
                placeholderTextColor={COLORS.textTertiary}
                value={name}
                onChangeText={setName}
                editable={!isLoading}
                onFocus={() => setFocused('name')}
                onBlur={() => setFocused(null)}
              />
            </View>
          </View>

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

          {/* Telefono Input */}
          <View style={styles.formGroup}>
            <Text style={styles.fieldLabel}>Telefono</Text>
            <View
              style={[
                styles.inputBox,
                focused === 'phone' && styles.inputBoxFocused,
              ]}
            >
              <TextInput
                style={styles.textInput}
                placeholder="+52 1234567890"
                placeholderTextColor={COLORS.textTertiary}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                editable={!isLoading}
                onFocus={() => setFocused('phone')}
                onBlur={() => setFocused(null)}
              />
            </View>
          </View>

          {/* Password Input */}
          <View style={styles.formGroup}>
            <Text style={styles.fieldLabel}>Contrasena</Text>
            <View
              style={[
                styles.inputBox,
                focused === 'password' && styles.inputBoxFocused,
              ]}
            >
              <TextInput
                style={styles.textInput}
                placeholder="Minimo 6 caracteres"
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
            {/* Password Strength Indicator */}
            {password.length > 0 && (
              <View style={styles.strengthContainer}>
                <View style={styles.strengthBars}>
                  {[1, 2, 3].map((level) => (
                    <View
                      key={level}
                      style={[
                        styles.strengthBar,
                        { backgroundColor: level <= passwordStrength.level ? passwordStrength.color : COLORS.border }
                      ]}
                    />
                  ))}
                </View>
                <Text style={[styles.strengthText, { color: passwordStrength.color }]}>
                  {passwordStrength.text}
                </Text>
              </View>
            )}
          </View>

          {/* Confirm Password Input */}
          <View style={styles.formGroup}>
            <Text style={styles.fieldLabel}>Confirmar Contrasena</Text>
            <View
              style={[
                styles.inputBox,
                focused === 'confirmPassword' && styles.inputBoxFocused,
              ]}
            >
              <TextInput
                style={styles.textInput}
                placeholder="Repite tu contrasena"
                placeholderTextColor={COLORS.textTertiary}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showConfirmPassword}
                editable={!isLoading}
                onFocus={() => setFocused('confirmPassword')}
                onBlur={() => setFocused(null)}
              />
              <TouchableOpacity
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                style={styles.togglePassword}
              >
                <Ionicons
                  name={showConfirmPassword ? 'eye' : 'eye-off'}
                  size={20}
                  color={COLORS.textTertiary}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Terms Checkbox */}
          <TouchableOpacity
            style={styles.termsContainer}
            onPress={() => setAgreeTerms(!agreeTerms)}
            disabled={isLoading}
          >
            <View style={[
              styles.checkbox,
              agreeTerms && styles.checkboxChecked
            ]}>
              {agreeTerms && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
            </View>
            <Text style={styles.termsText}>Acepto los terminos y condiciones</Text>
          </TouchableOpacity>

          {/* Register Button */}
          <LinearGradient
            colors={['#FF1654', '#FF4569']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.registerButtonGradient}
          >
            <TouchableOpacity
              onPress={handleRegister}
              disabled={isLoading}
              style={styles.registerButton}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" size="large" />
              ) : (
                <Text style={styles.registerButtonText}>Crear Cuenta</Text>
              )}
            </TouchableOpacity>
          </LinearGradient>

        </View>

        {/* Footer */}
        <View style={styles.footerContainer}>
          <Text style={styles.footerText}>Ya tienes cuenta? </Text>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            disabled={isLoading}
          >
            <Text style={styles.loginLink}>Inicia sesion</Text>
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
    paddingTop: 20,
    paddingBottom: 60,
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  backButton: {
    position: 'absolute',
    top: 20,
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  headerContent: {
    alignItems: 'center',
    zIndex: 2,
    marginTop: 30,
  },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  brandTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 6,
    letterSpacing: 1,
  },
  brandSubtitle: {
    fontSize: 14,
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
    paddingTop: 30,
    paddingBottom: 20,
  },
  welcomeTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 8,
  },
  welcomeDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginBottom: 28,
  },
  formGroup: {
    marginBottom: 20,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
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
  strengthContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  strengthBars: {
    flexDirection: 'row',
    gap: 4,
  },
  strengthBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  strengthText: {
    marginLeft: 10,
    fontSize: 12,
    fontWeight: '600',
  },
  termsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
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
  termsText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  registerButtonGradient: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#FF1654',
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  registerButton: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  registerButtonText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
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
  loginLink: {
    fontSize: 14,
    color: '#FF1654',
    fontWeight: '800',
    textDecorationLine: 'underline',
  },
});