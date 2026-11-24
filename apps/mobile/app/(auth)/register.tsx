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
import { colors, typography, radius, shadows } from '../../src/theme/tokens';
import { KeepSpaceLogo } from '../../src/components/KeepSpaceLogo';
import { Input } from '../../src/components/Input';
import { Button } from '../../src/components/Button';

export default function RegisterScreen() {
  const router = useRouter();
  const { signUp } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [roleIntent, setRoleIntent] = useState<'renter' | 'host'>('renter');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleRegister = async () => {
    if (!fullName.trim()) {
      setErrorMessage('Please enter your full name.');
      return;
    }
    if (!email.trim()) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setErrorMessage('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    const result = await signUp(email.trim(), password, fullName.trim(), phone.trim());
    setLoading(false);

    if (result.success) {
      router.push({
        pathname: '/(auth)/confirm-email',
        params: { email: email.trim().toLowerCase() },
      });
    } else {
      setErrorMessage(result.error || 'Registration failed. Please try again.');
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
              <Text style={styles.title}>Join KeepSpace</Text>
              <Text style={styles.subtitle}>
                Rent flexible physical storage or earn by hosting
              </Text>
            </View>

            {/* Role Intent Selector Tabs */}
            <View style={styles.roleTabs}>
              <TouchableOpacity
                style={[styles.roleTab, roleIntent === 'renter' && styles.roleTabActive]}
                onPress={() => setRoleIntent('renter')}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="cube-outline"
                  size={16}
                  color={roleIntent === 'renter' ? colors.burgundy : colors.textMuted}
                />
                <Text style={[styles.roleTabText, roleIntent === 'renter' && styles.roleTabTextActive]}>
                  I need Storage
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.roleTab, roleIntent === 'host' && styles.roleTabActive]}
                onPress={() => setRoleIntent('host')}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="business-outline"
                  size={16}
                  color={roleIntent === 'host' ? colors.burgundy : colors.textMuted}
                />
                <Text style={[styles.roleTabText, roleIntent === 'host' && styles.roleTabTextActive]}>
                  I want to Host
                </Text>
              </TouchableOpacity>
            </View>

            {/* Error Banner */}
            {errorMessage && (
              <View style={styles.errorBanner}>
                <Ionicons name="alert-circle" size={18} color={colors.error} />
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            )}

            {/* Form Fields */}
            <View style={styles.form}>
              <Input
                label="Full Name"
                placeholder="Ramesh Kumar"
                value={fullName}
                onChangeText={setFullName}
                autoCapitalize="words"
                icon={<Ionicons name="person-outline" size={18} color={colors.textLight} />}
              />

              <Input
                label="Account Email"
                placeholder="user@keepspace.in"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                icon={<Ionicons name="mail-outline" size={18} color={colors.textLight} />}
              />

              <Input
                label="Mobile Phone Number (Optional)"
                placeholder="+91 98765 43210"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                icon={<Ionicons name="call-outline" size={18} color={colors.textLight} />}
              />

              <Input
                label="Password (min. 8 characters)"
                placeholder="Create a strong password"
                value={password}
                onChangeText={setPassword}
                isPassword
                icon={<Ionicons name="lock-closed-outline" size={18} color={colors.textLight} />}
              />

              <Input
                label="Confirm Password"
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                isPassword
                icon={<Ionicons name="lock-closed-outline" size={18} color={colors.textLight} />}
              />

              <Button
                title="Create Account"
                onPress={handleRegister}
                loading={loading}
                variant="primary"
                size="lg"
                rounded="full"
                iconRight={<Ionicons name="arrow-forward" size={18} color="#ffffff" />}
                style={styles.submitBtn}
              />

              <View style={styles.footerRow}>
                <Text style={styles.footerText}>Already have an account? </Text>
                <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
                  <Text style={styles.signinLink}>Sign In</Text>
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
    paddingVertical: 32,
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
    marginBottom: 20,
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
    marginBottom: 14,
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
  },
  roleTabs: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
    backgroundColor: colors.background,
    padding: 4,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  roleTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radius.lg,
  },
  roleTabActive: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderRose,
    ...shadows.xs,
  },
  roleTabText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: colors.textSecondary,
  },
  roleTabTextActive: {
    fontWeight: typography.weights.bold,
    color: colors.burgundy,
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
    gap: 4,
  },
  submitBtn: {
    marginTop: 12,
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
  signinLink: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.burgundy,
  },
});
