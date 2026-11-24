import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { bookingService, type MobileBooking } from '../../../src/services/bookingService';
import { colors, typography, radius, shadows } from '../../../src/theme/tokens';
import { Button } from '../../../src/components/Button';
import { Badge } from '../../../src/components/Badge';

export default function BookingDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [booking, setBooking] = useState<MobileBooking | null>(() => bookingService.getMockBookings()[0] || null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function load() {
      if (id) {
        const res = await bookingService.getBookingById(id);
        setBooking(res.booking);
      }
      setLoading(false);
    }
    load();
  }, [id]);

  if (loading || !booking) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.burgundy} />
        <Text style={styles.loadingText}>Loading reservation details...</Text>
      </View>
    );
  }

  const amountInRupees = Math.round(booking.totalAmountPaise / 100);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'confirmed':
        return { variant: 'success' as const, label: 'Confirmed' };
      case 'active':
        return { variant: 'info' as const, label: 'Active Storage' };
      case 'completed':
        return { variant: 'outline' as const, label: 'Completed' };
      case 'pending_host':
        return { variant: 'warning' as const, label: 'Pending Host Approval' };
      case 'cancelled':
      case 'rejected':
        return { variant: 'error' as const, label: status.toUpperCase() };
      default:
        return { variant: 'outline' as const, label: status };
    }
  };

  const statusBadge = getStatusBadge(booking.status);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Space Banner Card */}
      <View style={styles.headerCard}>
        <Image source={{ uri: booking.coverImageUrl }} style={styles.bannerImg} />
        <View style={styles.headerInfo}>
          <Badge label={statusBadge.label} variant={statusBadge.variant} size="sm" />
          <Text style={styles.spaceTitle}>{booking.spaceTitle}</Text>
          <Text style={styles.spaceLocation}>
            <Ionicons name="location" size={13} color={colors.burgundy} /> {booking.spaceCity}
          </Text>
          <Text style={styles.bookingRef}>Ref: {booking.id}</Text>
        </View>
      </View>

      {/* Lifecycle Status Tracker Timeline */}
      <View style={styles.trackerCard}>
        <Text style={styles.sectionTitle}>Reservation Status Lifecycle</Text>

        <View style={styles.timelineRow}>
          <View style={styles.step}>
            <View style={[styles.stepCircle, styles.stepActive]}>
              <Ionicons name="checkmark" size={12} color="#ffffff" />
            </View>
            <Text style={styles.stepText}>Requested</Text>
          </View>
          <View style={[styles.stepLine, styles.stepLineActive]} />

          <View style={styles.step}>
            <View
              style={[
                styles.stepCircle,
                ['confirmed', 'active', 'completed'].includes(booking.status)
                  ? styles.stepActive
                  : styles.stepInactive,
              ]}
            >
              <Ionicons
                name="checkmark"
                size={12}
                color={
                  ['confirmed', 'active', 'completed'].includes(booking.status)
                    ? '#ffffff'
                    : colors.textLight
                }
              />
            </View>
            <Text style={styles.stepText}>Confirmed</Text>
          </View>
          <View
            style={[
              styles.stepLine,
              ['active', 'completed'].includes(booking.status) && styles.stepLineActive,
            ]}
          />

          <View style={styles.step}>
            <View
              style={[
                styles.stepCircle,
                ['active', 'completed'].includes(booking.status)
                  ? styles.stepActive
                  : styles.stepInactive,
              ]}
            >
              <Ionicons
                name="checkmark"
                size={12}
                color={
                  ['active', 'completed'].includes(booking.status)
                    ? '#ffffff'
                    : colors.textLight
                }
              />
            </View>
            <Text style={styles.stepText}>In Storage</Text>
          </View>
          <View
            style={[
              styles.stepLine,
              booking.status === 'completed' && styles.stepLineActive,
            ]}
          />

          <View style={styles.step}>
            <View
              style={[
                styles.stepCircle,
                booking.status === 'completed' ? styles.stepActive : styles.stepInactive,
              ]}
            >
              <Ionicons
                name="checkmark"
                size={12}
                color={booking.status === 'completed' ? '#ffffff' : colors.textLight}
              />
            </View>
            <Text style={styles.stepText}>Returned</Text>
          </View>
        </View>
      </View>

      {/* Reservation Summary */}
      <View style={styles.detailsCard}>
        <Text style={styles.sectionTitle}>Rental Terms & Details</Text>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Rental Duration</Text>
          <Text style={styles.detailVal}>
            {booking.startDate} → {booking.endDate}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Allocated Volume</Text>
          <Text style={styles.detailVal}>{booking.allocatedVolumeCuft} cu.ft</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Total Amount Paid (INR)</Text>
          <Text style={styles.detailValBold}>₹{amountInRupees.toLocaleString('en-IN')}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Protection Plan</Text>
          <Text style={styles.detailValEmerald}>₹50,000 Coverage Active</Text>
        </View>
      </View>

      {/* Action Navigation Cards */}
      <View style={styles.actionsCard}>
        <Text style={styles.sectionTitle}>Digital Custody Actions</Text>

        <TouchableOpacity
          style={styles.actionBtn}
          activeOpacity={0.85}
          onPress={() => router.push(`/inventory/${booking.id}`)}
        >
          <View style={styles.actionIconCircle}>
            <Ionicons name="clipboard-outline" size={20} color={colors.burgundy} />
          </View>
          <View style={styles.actionTextCol}>
            <Text style={styles.actionTitle}>Digital Inventory Manifest</Text>
            <Text style={styles.actionSub}>Declare items, condition photos & manifest values</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
        </TouchableOpacity>

        <View style={styles.actionDivider} />

        <TouchableOpacity
          style={styles.actionBtn}
          activeOpacity={0.85}
          onPress={() => router.push(`/handover/${booking.id}`)}
        >
          <View style={styles.actionIconCircle}>
            <Ionicons name="qr-code-outline" size={20} color={colors.burgundy} />
          </View>
          <View style={styles.actionTextCol}>
            <Text style={styles.actionTitle}>Physical Handover & Verification</Text>
            <Text style={styles.actionSub}>Check-in verification, unit location & custody transfer</Text>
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
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    backgroundColor: colors.background,
  },
  loadingText: {
    marginTop: 12,
    fontSize: typography.sizes.sm,
    color: colors.textMuted,
  },
  headerCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.borderRose,
    ...shadows.card,
  },
  bannerImg: {
    width: '100%',
    height: 140,
    backgroundColor: '#F3F4F6',
  },
  headerInfo: {
    padding: 16,
    gap: 6,
  },
  spaceTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  spaceLocation: {
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
  },
  bookingRef: {
    fontSize: 11,
    color: colors.textLight,
    fontFamily: 'monospace',
  },
  trackerCard: {
    backgroundColor: colors.surface,
    padding: 18,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    ...shadows.xs,
  },
  sectionTitle: {
    fontSize: typography.sizes.base,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: 16,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  step: {
    alignItems: 'center',
    width: 60,
  },
  stepCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  stepActive: {
    backgroundColor: colors.burgundy,
  },
  stepInactive: {
    backgroundColor: '#E2E8F0',
  },
  stepText: {
    fontSize: 10,
    color: colors.textSecondary,
    fontWeight: typography.weights.semibold,
  },
  stepLine: {
    flex: 1,
    height: 2,
    backgroundColor: '#E2E8F0',
    marginBottom: 16,
  },
  stepLineActive: {
    backgroundColor: colors.burgundy,
  },
  detailsCard: {
    backgroundColor: colors.surface,
    padding: 18,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    ...shadows.xs,
    gap: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
  },
  detailVal: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: colors.textPrimary,
  },
  detailValBold: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.black,
    color: colors.burgundy,
  },
  detailValEmerald: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.successText,
  },
  actionsCard: {
    backgroundColor: colors.surface,
    padding: 18,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderRose,
    ...shadows.card,
  },
  actionBtn: {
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
  actionTextCol: {
    flex: 1,
  },
  actionTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  actionSub: {
    fontSize: typography.sizes['2xs'],
    color: colors.textMuted,
    marginTop: 2,
  },
  actionDivider: {
    height: 1,
    backgroundColor: colors.divider,
    marginVertical: 4,
  },
});
