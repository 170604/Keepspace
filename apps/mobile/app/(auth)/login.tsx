import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ImageBackground,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { colors, typography, radius, shadows, spacing } from '../../src/theme/tokens';
import { KeepSpaceLogo } from '../../src/components/KeepSpaceLogo';
import { Input } from '../../src/components/Input';
import { Button } from '../../src/components/Button';
import { Card } from '../../src/components/Card';

export default function LoginScreen() {
  const router = useRouter();
  const { signIn } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setErrorMessage('Please enter both your account email and password.');
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    const result = await signIn(email.trim(), password);
    setLoading(false);

    if (result.success) {
      router.replace('/(tabs)');
    } else {
      setErrorMessage(result.error || 'Failed to sign in. Please verify your credentials.');
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.keyboardContainer}
    >
      <ImageBackground
        source={require('../../assets/images/keepspace-hero-bg.jpg')}
        style={styles.backgroundImage}
        imageStyle={styles.bgImageStyle}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.cardContainer}>
            {/* Header & Logo */}
            <View style={styles.header}>
              <View style={styles.logoBadge}>
                <KeepSpaceLogo size={32} color={colors.burgundy} />
              </View>
              <Text style={styles.title}>Welcome to KeepSpace</Text>
              <Text style={styles.subtitle}>
                Sign in with your email and password to manage your storage spaces
              </Text>
            </View>

            {/* Error Banner */}
            {errorMessage && (
              <View style={styles.errorBanner}>
                <Ionicons name="alert-circle" size={18} color={colors.error} />
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            )}

            {/* Form */}
            <View style={styles.form}>
              <Input
                label="Account Email"
                placeholder="user@keepspace.in"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                icon={<Ionicons name="mail-outline" size={18} color={colors.textLight} />}
              />

              <View style={styles.passwordGroup}>
                <View style={styles.labelRow}>
                  <Text style={styles.inputLabel}>Password</Text>
                  <TouchableOpacity
                    onPress={() => router.push('/(auth)/forgot-password')}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.forgotPassword}>Forgot password?</Text>
                  </TouchableOpacity>
                </View>

                <Input
                  placeholder="Enter your password"
                  value={password}
                  onChangeText={setPassword}
                  isPassword
                  icon={<Ionicons name="lock-closed-outline" size={18} color={colors.textLight} />}
                />
              </View>

              <Button
                title="Sign In"
                onPress={handleLogin}
                loading={loading}
                variant="primary"
                size="lg"
                rounded="full"
                iconRight={<Ionicons name="arrow-forward" size={18} color="#ffffff" />}
                style={styles.submitBtn}
              />

              {/* Footer Links */}
              <View style={styles.footerRow}>
                <Text style={styles.footerText}>Don't have an account? </Text>
                <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
                  <Text style={styles.signupLink}>Sign Up</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </ScrollView>
      </ImageBackground>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  bgImageStyle: {
    opacity: 0.12,
    resizeMode: 'cover',
  },
  scrollContent: {
    padding: 20,
    justifyContent: 'center',
    flexGrow: 1,
  },
  cardContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
    borderRadius: radius['3xl'],
    borderWidth: 1,
    borderColor: colors.borderRose,
    padding: 24,
    ...shadows.lg,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoBadge: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: colors.burgundyTint,
    borderWidth: 1,
    borderColor: colors.borderRose,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    ...shadows.xs,
  },
  title: {
    fontSize: 24,
    fontWeight: typography.weights.black,
    color: colors.textPrimary,
    letterSpacing: -0.5,
    marginBottom: 6,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 8,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.errorBg,
    borderWidth: 1,
    borderColor: colors.errorBorder,
    padding: 12,
    borderRadius: radius.lg,
    marginBottom: 16,
  },
  errorText: {
    flex: 1,
    fontSize: typography.sizes.xs,
    color: colors.errorText,
    fontWeight: typography.weights.medium,
  },
  form: {
    gap: 6,
  },
  passwordGroup: {
    marginBottom: 8,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  inputLabel: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  forgotPassword: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.burgundy,
  },
  submitBtn: {
    marginTop: 10,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  footerText: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
  },
  signupLink: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.burgundy,
  },
});
