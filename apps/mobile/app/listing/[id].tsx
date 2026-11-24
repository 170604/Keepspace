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
import { marketplaceService } from '../../src/services/marketplaceService';
import { DEMO_LISTINGS, type DemoListingItem } from '@keepspace/shared';
import { colors, typography, radius, shadows } from '../../src/theme/tokens';
import { Button } from '../../src/components/Button';
import { Badge } from '../../src/components/Badge';

export default function ListingDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [listing, setListing] = useState<DemoListingItem | null>(() => DEMO_LISTINGS[0] || null);
  const [loading, setLoading] = useState(false);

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

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.burgundy} />
        <Text style={styles.loadingText}>Loading storage details...</Text>
      </View>
    );
  }

  if (!listing) {
    return (
      <View style={styles.centerContainer}>
        <Ionicons name="alert-circle-outline" size={48} color={colors.error} />
        <Text style={styles.errorTitle}>Listing Unavailable</Text>
        <Text style={styles.errorSubtitle}>The requested storage space could not be found.</Text>
        <Button
          title="Browse Available Spaces"
          onPress={() => router.back()}
          variant="primary"
          size="md"
          rounded="full"
          style={styles.backBtn}
        />
      </View>
    );
  }

  const pricePerDay = Math.round(listing.dailyRatePaise / 100);
  const pricePerMonth = Math.round(listing.monthlyRatePaise / 100);

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Cover Photo */}
        <View style={styles.imageWrapper}>
          <Image
            source={{ uri: listing.coverImageUrl }}
            style={styles.heroImage}
            resizeMode="cover"
          />
          <View style={styles.floatingBadgeRow}>
            <View style={styles.typeBadge}>
              <Text style={styles.typeBadgeText}>
                {listing.storageType.replace('_', ' ')}
              </Text>
            </View>

            <View style={styles.verifiedBadge}>
              <Ionicons name="shield-checkmark" size={13} color={colors.successText} />
              <Text style={styles.verifiedBadgeText}>Verified Space</Text>
            </View>
          </View>
        </View>

        <View style={styles.contentBody}>
          {/* Location row */}
          <View style={styles.locationRow}>
            <Ionicons name="location" size={14} color={colors.burgundy} />
            <Text style={styles.locationText}>
              {listing.locality}, {listing.city}, {listing.state}
            </Text>
          </View>

          {/* Title */}
          <Text style={styles.title}>{listing.title}</Text>

          {/* Key Dimensions Cards Grid */}
          <View style={styles.dimensionsGrid}>
            <View style={styles.dimCard}>
              <View style={styles.dimIconCircle}>
                <Ionicons name="cube-outline" size={18} color={colors.burgundy} />
              </View>
              <Text style={styles.dimValue}>{listing.totalVolumeCuft} cu.ft</Text>
              <Text style={styles.dimLabel}>Total Volume</Text>
            </View>

            <View style={styles.dimCard}>
              <View style={styles.dimIconCircle}>
                <Ionicons name="resize-outline" size={18} color={colors.burgundy} />
              </View>
              <Text style={styles.dimValue}>{listing.totalAreaSqft} sq.ft</Text>
              <Text style={styles.dimLabel}>Floor Area</Text>
            </View>

            <View style={styles.dimCard}>
              <View style={styles.dimIconCircle}>
                <Ionicons name="arrow-up-outline" size={18} color={colors.burgundy} />
              </View>
              <Text style={styles.dimValue}>8.5 ft</Text>
              <Text style={styles.dimLabel}>Ceiling Height</Text>
            </View>
          </View>

          {/* Description Section */}
          <View style={styles.cardSection}>
            <Text style={styles.sectionHeading}>Space Description</Text>
            <Text style={styles.descriptionText}>{listing.description}</Text>
          </View>

          {/* Host Profile Card */}
          <View style={styles.hostCard}>
            <View style={styles.hostAvatar}>
              <Text style={styles.hostAvatarText}>
                {listing.host.fullName.slice(0, 2).toUpperCase()}
              </Text>
            </View>
            <View style={styles.hostInfo}>
              <View style={styles.hostNameRow}>
                <Text style={styles.hostName}>{listing.host.fullName}</Text>
                <View style={styles.hostRatingTag}>
                  <Ionicons name="star" size={12} color="#F59E0B" />
                  <Text style={styles.hostRatingText}>
                    {listing.host.ratingAverage.toFixed(1)}
                  </Text>
                </View>
              </View>
              <Text style={styles.hostMeta}>
                KeepSpace Verified Host • Aadhaar & PAN Cleared
              </Text>
            </View>
          </View>

          {/* Security & Amenities */}
          <View style={styles.cardSection}>
            <Text style={styles.sectionHeading}>Included Security & Amenities</Text>
            <View style={styles.featuresList}>
              {[
                '24/7 CCTV Surveillance',
                'Gated Perimeter Security',
                'Digital Handover & Manifest Protocol',
                '₹50,000 Protection Guarantee',
                'Pest Controlled & Weather-Protected',
              ].map((feat, idx) => (
                <View key={idx} style={styles.featureItem}>
                  <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                  <Text style={styles.featureItemText}>{feat}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Floating Bottom Booking Bar */}
      <View style={styles.bottomBar}>
        <View style={styles.bottomPriceCol}>
          <Text style={styles.bottomPriceLabel}>Starting at</Text>
          <Text style={styles.bottomPriceValue}>
            ₹{pricePerMonth.toLocaleString('en-IN')}
            <Text style={styles.bottomPriceUnit}> / month</Text>
          </Text>
          <Text style={styles.bottomDailyValue}>
            or ₹{pricePerDay} / day
          </Text>
        </View>

        <TouchableOpacity
          style={styles.bookNowBtn}
          activeOpacity={0.88}
          onPress={() => router.push(`/booking/${listing.id}`)}
        >
          <Text style={styles.bookNowBtnText}>Reserve Space</Text>
          <Ionicons name="arrow-forward" size={16} color="#ffffff" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingBottom: 100,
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
  errorTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginTop: 12,
    marginBottom: 4,
  },
  errorSubtitle: {
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: 20,
  },
  backBtn: {
    width: 220,
  },

  // Hero Image
  imageWrapper: {
    position: 'relative',
    width: '100%',
    height: 240,
    backgroundColor: '#F3F4F6',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  floatingBadgeRow: {
    position: 'absolute',
    top: 14,
    left: 14,
    right: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  typeBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.full,
    ...shadows.xs,
  },
  typeBadgeText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.burgundy,
    textTransform: 'capitalize',
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    ...shadows.xs,
  },
  verifiedBadgeText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.successText,
  },

  // Content Body
  contentBody: {
    padding: 20,
    gap: 16,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  locationText: {
    fontSize: typography.sizes.sm,
    color: colors.textMuted,
    fontWeight: typography.weights.medium,
  },
  title: {
    fontSize: typography.sizes['2xl'],
    fontWeight: typography.weights.black,
    color: colors.textPrimary,
    letterSpacing: -0.4,
  },

  // Dimensions Grid
  dimensionsGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  dimCard: {
    flex: 1,
    backgroundColor: colors.surface,
    padding: 12,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: 'center',
    ...shadows.xs,
  },
  dimIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.burgundyTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  dimValue: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  dimLabel: {
    fontSize: typography.sizes['2xs'],
    color: colors.textMuted,
    marginTop: 2,
  },

  // Section
  cardSection: {
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    ...shadows.xs,
  },
  sectionHeading: {
    fontSize: typography.sizes.base,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: 8,
  },
  descriptionText: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    lineHeight: 20,
  },

  // Host Card
  hostCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderRose,
    ...shadows.xs,
  },
  hostAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.burgundyTint,
    borderWidth: 1,
    borderColor: colors.borderRose,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hostAvatarText: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.burgundy,
  },
  hostInfo: {
    flex: 1,
  },
  hostNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  hostName: {
    fontSize: typography.sizes.base,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  hostRatingTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.warningBg,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.xs,
  },
  hostRatingText: {
    fontSize: 11,
    fontWeight: typography.weights.bold,
    color: colors.warningText,
  },
  hostMeta: {
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
  },

  // Features List
  featuresList: {
    gap: 8,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  featureItemText: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    fontWeight: typography.weights.medium,
  },

  // Bottom Floating Bar
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: colors.borderRose,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    ...shadows.lg,
  },
  bottomPriceCol: {
    flex: 1,
  },
  bottomPriceLabel: {
    fontSize: 10,
    color: colors.textMuted,
  },
  bottomPriceValue: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.black,
    color: colors.textPrimary,
  },
  bottomPriceUnit: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.regular,
    color: colors.textMuted,
  },
  bottomDailyValue: {
    fontSize: 11,
    fontWeight: typography.weights.bold,
    color: colors.burgundy,
  },
  bookNowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.burgundy,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: radius.full,
    ...shadows.sm,
  },
  bookNowBtnText: {
    color: '#ffffff',
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
  },
});
