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
import { authService } from '../../src/services/authService';
import { colors, typography, radius, shadows } from '../../src/theme/tokens';
import { KeepSpaceLogo } from '../../src/components/KeepSpaceLogo';
import { Input } from '../../src/components/Input';
import { Button } from '../../src/components/Button';

export default function ForgotPasswordScreen() {
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleResetRequest = async () => {
    if (!email.trim()) {
      setErrorMessage('Please enter your account email address.');
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    const res = await authService.requestPasswordReset(email.trim());
    setLoading(false);

    if (res.error) {
      setErrorMessage(res.error);
    } else {
      setSuccess(true);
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
                {success ? (
                  <Ionicons name="checkmark-circle" size={32} color={colors.success} />
                ) : (
                  <KeepSpaceLogo size={32} color={colors.burgundy} />
                )}
              </View>
              <Text style={styles.title}>
                {success ? 'Recovery Link Dispatched' : 'Reset Password'}
              </Text>
              <Text style={styles.subtitle}>
                {success
                  ? `If an account exists for ${email}, you will receive a secure password recovery link shortly.`
                  : 'Enter your account email to receive a password recovery link'}
              </Text>
            </View>

            {success ? (
              <View style={styles.successActions}>
                <Button
                  title="Return to Sign In"
                  onPress={() => router.replace('/(auth)/login')}
                  variant="primary"
                  size="lg"
                  rounded="full"
                />
              </View>
            ) : (
              <View style={styles.form}>
                {errorMessage && (
                  <View style={styles.errorBanner}>
                    <Ionicons name="alert-circle" size={18} color={colors.error} />
                    <Text style={styles.errorText}>{errorMessage}</Text>
                  </View>
                )}

                <Input
                  label="Account Email"
                  placeholder="user@keepspace.in"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  icon={<Ionicons name="mail-outline" size={18} color={colors.textLight} />}
                />

                <Button
                  title="Send Recovery Link"
                  onPress={handleResetRequest}
                  loading={loading}
                  variant="primary"
                  size="lg"
                  rounded="full"
                  iconRight={<Ionicons name="arrow-forward" size={18} color="#ffffff" />}
                  style={styles.submitBtn}
                />

                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => router.back()}
                  activeOpacity={0.7}
                >
                  <Text style={styles.cancelButtonText}>Back to Sign In</Text>
                </TouchableOpacity>
              </View>
            )}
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
  submitBtn: {
    marginTop: 10,
  },
  cancelButton: {
    alignItems: 'center',
    paddingVertical: 14,
  },
  cancelButtonText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: colors.textSecondary,
  },
  successActions: {
    marginTop: 12,
  },
});
