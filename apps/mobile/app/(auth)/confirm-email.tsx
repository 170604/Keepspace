import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, ImageBackground, Platform } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, typography, radius, shadows } from '../../src/theme/tokens';
import { Button } from '../../src/components/Button';

export default function ConfirmEmailScreen() {
  const router = useRouter();
  const { email } = useLocalSearchParams<{ email: string }>();

  return (
    <SafeAreaView style={styles.safeArea}>
      <ImageBackground
        source={require('../../assets/images/keepspace-hero-bg.jpg')}
        style={styles.backgroundImage}
        imageStyle={styles.bgImageStyle}
      >
        <ScrollView contentContainerStyle={styles.container}>
          <View style={styles.content}>
            <View style={styles.iconCircle}>
              <Ionicons name="mail-unread-outline" size={44} color={colors.burgundy} />
            </View>

            <Text style={styles.title}>Confirm Your Email</Text>
            <Text style={styles.description}>
              We have dispatched a verification link to:
            </Text>

            <View style={styles.emailBadge}>
              <Text style={styles.emailText}>{email || 'your email address'}</Text>
            </View>

            <Text style={styles.instructions}>
              Please check your inbox and tap the activation link to confirm your account. Once verified, return here to sign in.
            </Text>

            <Button
              title="Proceed to Sign In"
              onPress={() => router.replace('/(auth)/login')}
              variant="primary"
              size="lg"
              rounded="full"
              iconRight={<Ionicons name="arrow-forward" size={18} color="#ffffff" />}
              style={styles.signInBtn}
            />

            <TouchableOpacity
              style={styles.homeButton}
              onPress={() => router.replace('/(tabs)')}
              activeOpacity={0.7}
            >
              <Text style={styles.homeButtonText}>Browse Spaces as Guest</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </ImageBackground>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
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
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  content: {
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
    borderRadius: radius['3xl'],
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderRose,
    ...shadows.lg,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: colors.burgundyTint,
    borderWidth: 1,
    borderColor: colors.borderRose,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    ...shadows.xs,
  },
  title: {
    fontSize: 24,
    fontWeight: typography.weights.black,
    color: colors.textPrimary,
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  description: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  emailBadge: {
    backgroundColor: colors.burgundyTint,
    borderWidth: 1,
    borderColor: colors.borderRose,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: radius.md,
    marginVertical: 14,
  },
  emailText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.burgundy,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  instructions: {
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 24,
    paddingHorizontal: 8,
  },
  signInBtn: {
    width: '100%',
    marginBottom: 12,
  },
  homeButton: {
    paddingVertical: 10,
  },
  homeButtonText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
  },
});
