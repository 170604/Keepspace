import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { colors, typography, radius, shadows } from '../../src/theme/tokens';
import { Button } from '../../src/components/Button';
import { Badge } from '../../src/components/Badge';

export default function HostTabScreen() {
  const router = useRouter();
  const { isAuthenticated, isHost, hostProfile } = useAuth();

  const kycStatus = hostProfile?.kyc_status || 'not_applied';

  const isVerified = kycStatus === 'verified';
  const isPending = kycStatus === 'pending';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {/* KYC Verification Status Banner */}
      <View
        style={[
          styles.kycCard,
          isVerified
            ? styles.kycCardVerified
            : isPending
            ? styles.kycCardPending
            : styles.kycCardRequired,
        ]}
      >
        <View style={styles.kycTopRow}>
          <View
            style={[
              styles.kycIconWrapper,
              isVerified
                ? styles.iconWrapperVerified
                : isPending
                ? styles.iconWrapperPending
                : styles.iconWrapperRequired,
            ]}
          >
            <Ionicons
              name={
                isVerified
                  ? 'shield-checkmark'
                  : isPending
                  ? 'time-outline'
                  : 'shield-outline'
              }
              size={24}
              color={
                isVerified
                  ? colors.successText
                  : isPending
                  ? colors.warningText
                  : colors.burgundy
              }
            />
          </View>
          <View style={styles.kycDetails}>
            <Text style={styles.kycTitle}>Host KYC Verification</Text>
            <View style={styles.badgeWrapper}>
              <Badge
                label={
                  isVerified
                    ? 'VERIFIED HOST'
                    : isPending
                    ? 'UNDER COMPLIANCE REVIEW'
                    : 'VERIFICATION REQUIRED'
                }
                variant={isVerified ? 'success' : isPending ? 'warning' : 'secondary'}
                size="sm"
              />
            </View>
          </View>
        </View>

        <Text style={styles.kycDesc}>
          {isVerified
            ? 'Your Govt ID & address documents are approved. You are authorized to publish storage spaces and receive monthly payouts.'
            : isPending
            ? 'Your identification documents are currently under review by our Trust & Safety admin team.'
            : 'To list space and accept customer bookings on KeepSpace, Indian regulations require government ID verification.'}
        </Text>

        {!isVerified && (
          <Button
            title={isPending ? 'Update KYC Details' : 'Complete Host Verification'}
            onPress={() => router.push('/host/onboarding')}
            variant={isPending ? 'outline' : 'primary'}
            size="md"
            rounded="full"
            iconRight={<Ionicons name="arrow-forward" size={16} color={isPending ? colors.textPrimary : '#ffffff'} />}
            style={styles.kycActionBtn}
          />
        )}
      </View>

      {/* Host Metrics Overview */}
      <View style={styles.sectionHeader}>
        <View style={styles.indicatorBar} />
        <Text style={styles.sectionTitle}>Host Performance Overview</Text>
      </View>

      <View style={styles.metricsGrid}>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>Active Listings</Text>
          <Text style={styles.metricValue}>2</Text>
          <Text style={styles.metricSub}>Published Spaces</Text>
        </View>

        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>Pending Requests</Text>
          <Text style={styles.metricValue}>1</Text>
          <Text style={styles.metricSub}>Requires Action</Text>
        </View>

        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>Total Bookings</Text>
          <Text style={styles.metricValue}>8</Text>
          <Text style={styles.metricSub}>All-Time Customers</Text>
        </View>

        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>Monthly Revenue</Text>
          <Text style={styles.metricValueBurgundy}>₹28,500</Text>
          <Text style={styles.metricSub}>Estimated Earnings</Text>
        </View>
      </View>

      {/* Host Actions */}
      <View style={styles.sectionHeader}>
        <View style={styles.indicatorBar} />
        <Text style={styles.sectionTitle}>Host Management Actions</Text>
      </View>

      <View style={styles.actionsCard}>
        <TouchableOpacity
          style={styles.actionItem}
          activeOpacity={0.85}
          onPress={() => router.push('/host/create-listing')}
        >
          <View style={styles.actionIconCircle}>
            <Ionicons name="add-circle-outline" size={22} color={colors.burgundy} />
          </View>
          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>List a Storage Space</Text>
            <Text style={styles.actionDesc}>
              Publish a new warehouse, room, garage, or lockable unit
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
        </TouchableOpacity>

        <View style={styles.divider} />

        <TouchableOpacity
          style={styles.actionItem}
          activeOpacity={0.85}
          onPress={() => router.push('/(tabs)/bookings')}
        >
          <View style={styles.actionIconCircle}>
            <Ionicons name="file-tray-outline" size={22} color={colors.burgundy} />
          </View>
          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>Customer Booking Requests</Text>
            <Text style={styles.actionDesc}>
              Review pending reservations, confirm spaces, or coordinate access
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
        </TouchableOpacity>

        <View style={styles.divider} />

        <TouchableOpacity
          style={styles.actionItem}
          activeOpacity={0.85}
          onPress={() => router.push('/host/onboarding')}
        >
          <View style={styles.actionIconCircle}>
            <Ionicons name="shield-checkmark-outline" size={22} color={colors.burgundy} />
          </View>
          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>KYC & Payout Details</Text>
            <Text style={styles.actionDesc}>
              Manage bank details, Aadhaar, PAN, and host verification status
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
        </TouchableOpacity>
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
  kycCard: {
    borderRadius: radius.xl,
    padding: 18,
    borderWidth: 1,
    ...shadows.card,
  },
  kycCardVerified: {
    backgroundColor: colors.successBg,
    borderColor: colors.successBorder,
  },
  kycCardPending: {
    backgroundColor: colors.warningBg,
    borderColor: colors.warningBorder,
  },
  kycCardRequired: {
    backgroundColor: colors.surface,
    borderColor: colors.borderRose,
  },
  kycTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  kycIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapperVerified: {
    backgroundColor: '#D1FAE5',
  },
  iconWrapperPending: {
    backgroundColor: '#FEF3C7',
  },
  iconWrapperRequired: {
    backgroundColor: colors.burgundyTint,
    borderWidth: 1,
    borderColor: colors.borderRose,
  },
  kycDetails: {
    flex: 1,
  },
  kycTitle: {
    fontSize: typography.sizes.base,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  badgeWrapper: {
    alignSelf: 'flex-start',
  },
  kycDesc: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    lineHeight: 18,
    marginBottom: 14,
  },
  kycActionBtn: {
    marginTop: 4,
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

  // Metrics Grid
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metricCard: {
    width: '48%',
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    ...shadows.xs,
  },
  metricLabel: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: typography.weights.semibold,
    marginBottom: 4,
  },
  metricValue: {
    fontSize: typography.sizes['2xl'],
    fontWeight: typography.weights.black,
    color: colors.textPrimary,
  },
  metricValueBurgundy: {
    fontSize: typography.sizes['2xl'],
    fontWeight: typography.weights.black,
    color: colors.burgundy,
  },
  metricSub: {
    fontSize: 10,
    color: colors.textLight,
    marginTop: 2,
  },

  // Actions Card
  actionsCard: {
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderRose,
    ...shadows.card,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  actionIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.burgundyTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionContent: {
    flex: 1,
  },
  actionTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  actionDesc: {
    fontSize: typography.sizes['2xs'],
    color: colors.textMuted,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.divider,
    marginVertical: 4,
  },
});
