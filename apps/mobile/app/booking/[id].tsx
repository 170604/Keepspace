import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { marketplaceService } from '../../src/services/marketplaceService';
import { bookingService } from '../../src/services/bookingService';
import { useAuth } from '../../src/context/AuthContext';
import { DEMO_LISTINGS, type DemoListingItem } from '@keepspace/shared';
import { colors, typography, radius, shadows } from '../../src/theme/tokens';
import { Button } from '../../src/components/Button';
import { Input } from '../../src/components/Input';

export default function BookingScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, isAuthenticated } = useAuth();

  const [listing, setListing] = useState<DemoListingItem | null>(() => DEMO_LISTINGS[0] || null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [startDate, setStartDate] = useState('2026-12-01');
  const [endDate, setEndDate] = useState('2026-12-30');
  const [volume, setVolume] = useState('100');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    async function load() {
      if (id) {
        const res = await marketplaceService.getListingById(id);
        setListing(res.listing);
      }
      setLoading(false);
    }
    load();
  }, [id]);

  if (loading || !listing) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.burgundy} />
        <Text style={styles.loadingText}>Preparing booking details...</Text>
      </View>
    );
  }

  // Calculate pricing in INR
  const start = new Date(startDate);
  const end = new Date(endDate);
  const days = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
  const dailyRateRupees = Math.round(listing.dailyRatePaise / 100);
  const basePrice = dailyRateRupees * days;
  const platformFee = Math.round(basePrice * 0.05);
  const gst = Math.round(platformFee * 0.18);
  const totalAmount = basePrice + platformFee + gst;

  const handleConfirmBooking = async () => {
    if (!isAuthenticated) {
      Alert.alert(
        'Sign In Required',
        'Please sign in or create an account to submit your storage booking request.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Sign In', onPress: () => router.push('/(auth)/login') },
        ]
      );
      return;
    }

    setSubmitting(true);
    const res = await bookingService.createBooking(
      listing.id,
      startDate,
      endDate,
      Number(volume) || 100,
      user?.id
    );
    setSubmitting(false);

    if (res.booking) {
      Alert.alert(
        'Booking Requested!',
        'Your storage booking request has been submitted to the host. You can now prepare your digital inventory manifest.',
        [
          {
            text: 'View Booking',
            onPress: () => router.replace(`/booking/detail/${res.booking!.id}`),
          },
        ]
      );
    } else {
      Alert.alert('Error', res.error || 'Failed to submit booking');
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      {/* Space Summary Card */}
      <View style={styles.summaryCard}>
        <Image source={{ uri: listing.coverImageUrl }} style={styles.thumbnail} />
        <View style={styles.summaryInfo}>
          <Text style={styles.spaceTitle} numberOfLines={1}>
            {listing.title}
          </Text>
          <Text style={styles.spaceLocation}>
            <Ionicons name="location" size={13} color={colors.burgundy} /> {listing.locality}, {listing.city}
          </Text>
          <Text style={styles.spaceRate}>
            ₹{dailyRateRupees} / day • Verified Host
          </Text>
        </View>
      </View>

      {/* Date & Volume Selection Card */}
      <View style={styles.formCard}>
        <Text style={styles.sectionHeading}>Storage Reservation Dates</Text>

        <View style={styles.row}>
          <View style={styles.col}>
            <Input
              label="Start Date"
              placeholder="YYYY-MM-DD"
              value={startDate}
              onChangeText={setStartDate}
              icon={<Ionicons name="calendar-outline" size={18} color={colors.textLight} />}
            />
          </View>
          <View style={styles.col}>
            <Input
              label="End Date"
              placeholder="YYYY-MM-DD"
              value={endDate}
              onChangeText={setEndDate}
              icon={<Ionicons name="calendar-outline" size={18} color={colors.textLight} />}
            />
          </View>
        </View>

        <Input
          label={`Estimated Storage Volume (Max ${listing.totalVolumeCuft} cu.ft)`}
          placeholder="e.g. 100"
          value={volume}
          onChangeText={setVolume}
          keyboardType="numeric"
          icon={<Ionicons name="cube-outline" size={18} color={colors.textLight} />}
        />

        <Input
          label="Notes / Belongings Description (Optional)"
          placeholder="e.g. 5 cartons of study books and study table"
          value={notes}
          onChangeText={setNotes}
        />
      </View>

      {/* Transparent Price Summary Card */}
      <View style={styles.priceCard}>
        <Text style={styles.sectionHeading}>Price Summary</Text>

        <View style={styles.priceRow}>
          <Text style={styles.priceRowLabel}>
            Daily Storage Rate (₹{dailyRateRupees} × {days} days)
          </Text>
          <Text style={styles.priceRowVal}>₹{basePrice.toLocaleString('en-IN')}</Text>
        </View>

        <View style={styles.priceRow}>
          <Text style={styles.priceRowLabel}>Platform Service Fee (5%)</Text>
          <Text style={styles.priceRowVal}>₹{platformFee.toLocaleString('en-IN')}</Text>
        </View>

        <View style={styles.priceRow}>
          <Text style={styles.priceRowLabel}>GST on Service Fee (18%)</Text>
          <Text style={styles.priceRowVal}>₹{gst.toLocaleString('en-IN')}</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total Payable</Text>
          <Text style={styles.totalVal}>₹{totalAmount.toLocaleString('en-IN')}</Text>
        </View>

        {/* Protection guarantee trust banner */}
        <View style={styles.trustBanner}>
          <Ionicons name="shield-checkmark" size={16} color={colors.successText} />
          <Text style={styles.trustBannerText}>
            Includes ₹50,000 KeepSpace Protection Guarantee
          </Text>
        </View>
      </View>

      {/* Confirm Button */}
      <Button
        title="Confirm & Request Storage"
        onPress={handleConfirmBooking}
        loading={submitting}
        variant="primary"
        size="lg"
        rounded="full"
        iconRight={<Ionicons name="arrow-forward" size={18} color="#ffffff" />}
        style={styles.confirmBtn}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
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
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    padding: 12,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderRose,
    ...shadows.xs,
  },
  thumbnail: {
    width: 64,
    height: 64,
    borderRadius: radius.lg,
    backgroundColor: '#F3F4F6',
  },
  summaryInfo: {
    flex: 1,
  },
  spaceTitle: {
    fontSize: typography.sizes.base,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: 2,
  },
  spaceLocation: {
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
    marginBottom: 2,
  },
  spaceRate: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.burgundy,
  },
  formCard: {
    backgroundColor: colors.surface,
    padding: 18,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    ...shadows.xs,
  },
  sectionHeading: {
    fontSize: typography.sizes.base,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: 14,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  col: {
    flex: 1,
  },
  priceCard: {
    backgroundColor: colors.surface,
    padding: 18,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderRose,
    ...shadows.xs,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  priceRowLabel: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
  },
  priceRowVal: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: colors.textPrimary,
  },
  divider: {
    height: 1,
    backgroundColor: colors.divider,
    marginVertical: 10,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  totalLabel: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  totalVal: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.black,
    color: colors.burgundy,
  },
  trustBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.successBg,
    padding: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.successBorder,
  },
  trustBannerText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.successText,
    flex: 1,
  },
  confirmBtn: {
    marginTop: 6,
  },
});
