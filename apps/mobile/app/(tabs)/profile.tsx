import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { APP_NAME } from '@keepspace/shared';
import { colors, typography, radius, shadows } from '../../src/theme/tokens';
import { Badge } from '../../src/components/Badge';

export default function ProfileTabScreen() {
  const router = useRouter();
  const { user, profile, roles, isAuthenticated, isHost, signOut } = useAuth();

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out of KeepSpace?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await signOut();
            router.replace('/(tabs)');
          },
        },
      ]
    );
  };

  const getInitials = (name?: string) => {
    if (!name) return 'KS';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {/* Identity Card matching Web Profile */}
      <View style={styles.profileCard}>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>
            {getInitials(profile?.full_name || user?.email)}
          </Text>
        </View>

        <Text style={styles.userName}>
          {profile?.full_name || (isAuthenticated ? 'KeepSpace User' : 'Guest Explorer')}
        </Text>
        <Text style={styles.userEmail}>
          {user?.email || 'Sign in to access your profile & storage bookings'}
        </Text>

        {isAuthenticated ? (
          <View style={styles.verificationRow}>
            <View style={styles.verifiedBadge}>
              <Ionicons name="shield-checkmark" size={13} color={colors.successText} />
              <Text style={styles.verifiedText}>Verified Member</Text>
            </View>

            <View style={styles.rolesRow}>
              {roles.map((role) => (
                <View key={role} style={styles.roleChip}>
                  <Text style={styles.roleChipText}>{role.replace('_', ' ').toUpperCase()}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : (
          <TouchableOpacity
            style={styles.signInBtn}
            onPress={() => router.push('/(auth)/login')}
            activeOpacity={0.85}
          >
            <Text style={styles.signInBtnText}>Sign In / Register</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Account & Services Menu */}
      <View style={styles.sectionHeader}>
        <View style={styles.indicatorBar} />
        <Text style={styles.sectionTitle}>Account & Services</Text>
      </View>

      <View style={styles.menuContainer}>
        <TouchableOpacity
          style={styles.menuItem}
          activeOpacity={0.8}
          onPress={() => router.push('/(tabs)/bookings')}
        >
          <View style={styles.menuIconWrapper}>
            <Ionicons name="calendar-outline" size={20} color={colors.burgundy} />
          </View>
          <View style={styles.menuTextCol}>
            <Text style={styles.menuLabel}>My Storage Reservations</Text>
            <Text style={styles.menuSub}>Active, pending, and past storage bookings</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
        </TouchableOpacity>

        <View style={styles.divider} />

        <TouchableOpacity
          style={styles.menuItem}
          activeOpacity={0.8}
          onPress={() => router.push('/(tabs)/host')}
        >
          <View style={styles.menuIconWrapper}>
            <Ionicons name="business-outline" size={20} color={colors.burgundy} />
          </View>
          <View style={styles.menuTextCol}>
            <Text style={styles.menuLabel}>Host Workspace & Hub</Text>
            <Text style={styles.menuSub}>Listings, customer requests, and earnings</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
        </TouchableOpacity>

        <View style={styles.divider} />

        <TouchableOpacity
          style={styles.menuItem}
          activeOpacity={0.8}
          onPress={() => router.push('/host/onboarding')}
        >
          <View style={styles.menuIconWrapper}>
            <Ionicons name="shield-checkmark-outline" size={20} color={colors.burgundy} />
          </View>
          <View style={styles.menuTextCol}>
            <Text style={styles.menuLabel}>Host KYC Verification</Text>
            <Text style={styles.menuSub}>Aadhaar & PAN document compliance status</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
        </TouchableOpacity>

        <View style={styles.divider} />

        <TouchableOpacity
          style={styles.menuItem}
          activeOpacity={0.8}
          onPress={() => router.push('/host/create-listing')}
        >
          <View style={styles.menuIconWrapper}>
            <Ionicons name="add-circle-outline" size={20} color={colors.burgundy} />
          </View>
          <View style={styles.menuTextCol}>
            <Text style={styles.menuLabel}>List a New Storage Space</Text>
            <Text style={styles.menuSub}>Earn monthly income from your extra space</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
        </TouchableOpacity>
      </View>

      {/* Security & Sign Out */}
      {isAuthenticated && (
        <TouchableOpacity
          style={styles.signOutBtn}
          activeOpacity={0.8}
          onPress={handleSignOut}
        >
          <Ionicons name="log-out-outline" size={18} color={colors.crimson} />
          <Text style={styles.signOutText}>Sign Out of KeepSpace</Text>
        </TouchableOpacity>
      )}

      {/* App Version Info */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>KeepSpace India Mobile v0.1.0 • Built with Expo</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 20,
    gap: 16,
    paddingBottom: 40,
  },
  profileCard: {
    backgroundColor: colors.surface,
    padding: 24,
    borderRadius: radius.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderRose,
    ...shadows.card,
  },
  avatarCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.burgundyTint,
    borderWidth: 2,
    borderColor: colors.borderRose,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarText: {
    fontSize: 22,
    fontWeight: typography.weights.black,
    color: colors.burgundy,
  },
  userName: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: 2,
  },
  userEmail: {
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
    marginBottom: 12,
  },
  verificationRow: {
    alignItems: 'center',
    gap: 8,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.successBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.successBorder,
  },
  verifiedText: {
    fontSize: typography.sizes['2xs'],
    fontWeight: typography.weights.bold,
    color: colors.successText,
  },
  rolesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    justifyContent: 'center',
  },
  roleChip: {
    backgroundColor: colors.burgundyTint,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.xs,
    borderWidth: 1,
    borderColor: colors.borderRose,
  },
  roleChipText: {
    fontSize: 10,
    fontWeight: typography.weights.bold,
    color: colors.burgundy,
  },
  signInBtn: {
    backgroundColor: colors.burgundy,
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: radius.full,
    marginTop: 4,
  },
  signInBtnText: {
    color: colors.textWhite,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
  },

  // Section Header
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  indicatorBar: {
    width: 3.5,
    height: 16,
    borderRadius: 2,
    backgroundColor: colors.burgundy,
  },
  sectionTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },

  // Menu Container
  menuContainer: {
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    ...shadows.card,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  menuIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.burgundyTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTextCol: {
    flex: 1,
  },
  menuLabel: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  menuSub: {
    fontSize: typography.sizes['2xs'],
    color: colors.textMuted,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.divider,
    marginVertical: 4,
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.errorBorder,
    paddingVertical: 12,
    borderRadius: radius.lg,
  },
  signOutText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.crimson,
  },
  footer: {
    alignItems: 'center',
    marginTop: 10,
  },
  footerText: {
    fontSize: 11,
    color: colors.textLight,
  },
});
