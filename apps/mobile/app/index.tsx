import React, { useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Image,
  ImageBackground,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { APP_NAME, APP_TAGLINE } from '@keepspace/shared';
import { useAuth } from '../src/context/AuthContext';
import { colors, typography, radius, shadows, spacing } from '../src/theme/tokens';
import { KeepSpaceLogo } from '../src/components/KeepSpaceLogo';
import { Badge } from '../src/components/Badge';
import { Button } from '../src/components/Button';
import { Card } from '../src/components/Card';

// Featured categories matching web exactly
const FEATURED_CATEGORIES = [
  {
    id: 'warehouse',
    title: 'Warehouse Storage',
    subtitle: 'Store bulk goods, commercial pallets & business inventory in secure industrial hubs.',
    image: require('../assets/images/card-warehouse.jpg'),
    badge: '★ Top Rated',
    icon: 'business' as const,
    metric: 'Industrial & B2B',
    storageType: 'warehouse',
  },
  {
    id: 'self_storage',
    title: 'Self Storage Units',
    subtitle: 'Safe, private, and flexible lockable units for household items and personal belongings.',
    image: require('../assets/images/card-self-storage.jpg'),
    badge: '🔥 Popular',
    icon: 'cube' as const,
    metric: 'Household & Personal',
    storageType: 'commercial_unit',
  },
  {
    id: 'garage',
    title: 'Garage Storage',
    subtitle: 'Covered and lockable vehicle parking, seasonal gear, sports equipment, and tools.',
    image: require('../assets/images/card-garage.jpg'),
    badge: null,
    icon: 'car' as const,
    metric: 'Vehicles & Equipment',
    storageType: 'garage',
  },
  {
    id: 'room',
    title: 'Private Rooms',
    subtitle: 'Clean, lockable residential rooms for excess furniture, study boxes, and luggage.',
    image: require('../assets/images/card-private-room.jpg'),
    badge: null,
    icon: 'home' as const,
    metric: 'Furniture & Boxes',
    storageType: 'room',
  },
];

const HOW_IT_WORKS = [
  {
    number: '01',
    title: 'Search & Choose',
    description:
      'Select city, storage type, and dimensions. Discover verified spaces right in your neighborhood.',
    icon: 'search-outline' as const,
  },
  {
    number: '02',
    title: 'Reserve & Pay in INR',
    description:
      'Instant bookings with transparent daily & monthly rates in Indian Rupees. Zero hidden fees.',
    icon: 'card-outline' as const,
  },
  {
    number: '03',
    title: 'Digital QR Handover',
    description:
      'Itemized photo inventory manifests and tamper-proof check-in protocol with your verified host.',
    icon: 'qr-code-outline' as const,
  },
];

const TRUST_PILLARS = [
  {
    title: '100% Identity-Verified Hosts',
    description:
      'Every host undergoes mandatory government Aadhaar & PAN verification before listing physical premises.',
    icon: 'shield-checkmark' as const,
  },
  {
    title: '₹50,000 Protection Guarantee',
    description:
      'Every KeepSpace booking is backed by comprehensive damage protection for total peace of mind.',
    icon: 'ribbon-outline' as const,
  },
  {
    title: 'Tamper-Proof QR Handover',
    description:
      'Digital arrival condition manifests and dual-stage check-in ensure full custody transparency.',
    icon: 'checkmark-circle-outline' as const,
  },
];

export default function WelcomeScreen() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace('/(tabs)');
    }
  }, [isAuthenticated, isLoading, router]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Navbar Bar */}
        <View style={styles.topNavbar}>
          <View style={styles.brandGroup}>
            <KeepSpaceLogo size={24} color={colors.burgundy} />
            <Text style={styles.brandName}>{APP_NAME}</Text>
          </View>

          <TouchableOpacity
            style={styles.navSignInBtn}
            onPress={() => router.push('/(auth)/login')}
            activeOpacity={0.8}
          >
            <Text style={styles.navSignInText}>Sign In</Text>
          </TouchableOpacity>
        </View>

        {/* Hero Section with Warm Artwork Backdrop */}
        <ImageBackground
          source={require('../assets/images/keepspace-hero-bg.jpg')}
          style={styles.heroBackground}
          imageStyle={styles.heroImage}
        >
          <View style={styles.heroOverlay}>
            <View style={styles.heroContent}>
              {/* Verified Marketplace Pill */}
              <View style={styles.heroPill}>
                <Ionicons name="shield-checkmark" size={14} color={colors.burgundy} />
                <Text style={styles.heroPillText}>Verified Marketplace</Text>
              </View>

              {/* Main Headline */}
              <Text style={styles.headline}>
                Find Storage Space{'\n'}
                <Text style={styles.headlineSub}>Near You</Text>
              </Text>

              {/* Subtitle */}
              <Text style={styles.tagline}>
                Discover secure, hyper-local storage units, warehouses, garages, and private rooms across India.
              </Text>

              {/* Primary Call to Action */}
              <View style={styles.heroActionGroup}>
                <Button
                  title="Browse Storage Spaces"
                  onPress={() => router.push('/(tabs)')}
                  variant="primary"
                  size="lg"
                  iconRight={<Ionicons name="arrow-forward" size={18} color="#ffffff" />}
                />

                <TouchableOpacity
                  style={styles.heroSecondaryAction}
                  onPress={() => router.push('/(auth)/register')}
                  activeOpacity={0.8}
                >
                  <Text style={styles.heroSecondaryText}>
                    Don't have an account? <Text style={styles.heroSecondaryBold}>Sign Up</Text>
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </ImageBackground>

        {/* Featured Storage Categories Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.indicatorBar} />
            <View>
              <Text style={styles.sectionTitle}>Featured Storage Spaces</Text>
              <Text style={styles.sectionSubtitle}>
                Choose from verified options tailored to your personal or business storage needs
              </Text>
            </View>
          </View>

          <View style={styles.categoriesGrid}>
            {FEATURED_CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={styles.categoryCard}
                activeOpacity={0.9}
                onPress={() => router.push('/(tabs)')}
              >
                <View style={styles.catImageWrapper}>
                  <Image source={cat.image} style={styles.catImage} resizeMode="cover" />
                  {cat.badge && (
                    <View style={styles.catBadgeWrapper}>
                      <Badge label={cat.badge} variant="glass" size="sm" />
                    </View>
                  )}
                  <View style={styles.catMetricPill}>
                    <Text style={styles.catMetricText}>{cat.metric}</Text>
                  </View>
                </View>

                <View style={styles.catBody}>
                  <View style={styles.catTitleRow}>
                    <View style={styles.catIconCircle}>
                      <Ionicons name={cat.icon} size={16} color={colors.burgundy} />
                    </View>
                    <Text style={styles.catTitle}>{cat.title}</Text>
                  </View>

                  <Text style={styles.catSubtitle} numberOfLines={2}>
                    {cat.subtitle}
                  </Text>

                  <View style={styles.catFooter}>
                    <Text style={styles.exploreText}>Explore Spaces</Text>
                    <Ionicons name="arrow-forward" size={14} color={colors.burgundy} />
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* How KeepSpace Works Section */}
        <View style={[styles.section, styles.howItWorksSection]}>
          <View style={styles.sectionHeader}>
            <View style={styles.indicatorBar} />
            <View>
              <Text style={styles.sectionTitle}>How KeepSpace Works</Text>
              <Text style={styles.sectionSubtitle}>
                Three transparent steps from search to physical storage custody
              </Text>
            </View>
          </View>

          <View style={styles.stepsList}>
            {HOW_IT_WORKS.map((step) => (
              <Card key={step.number} style={styles.stepCard} padding={16}>
                <View style={styles.stepTopRow}>
                  <View style={styles.stepNumberBadge}>
                    <Text style={styles.stepNumberText}>{step.number}</Text>
                  </View>
                  <View style={styles.stepIconWrapper}>
                    <Ionicons name={step.icon} size={20} color={colors.burgundy} />
                  </View>
                </View>
                <Text style={styles.stepTitle}>{step.title}</Text>
                <Text style={styles.stepDesc}>{step.description}</Text>
              </Card>
            ))}
          </View>
        </View>

        {/* Trust & Safety Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.indicatorBar} />
            <View>
              <Text style={styles.sectionTitle}>Built on Trust & Verification</Text>
              <Text style={styles.sectionSubtitle}>
                Bank-grade trust protocols protecting both customers and hosts
              </Text>
            </View>
          </View>

          <View style={styles.trustGrid}>
            {TRUST_PILLARS.map((pillar, idx) => (
              <View key={idx} style={styles.trustCard}>
                <View style={styles.trustIconWrapper}>
                  <Ionicons name={pillar.icon} size={22} color={colors.burgundy} />
                </View>
                <Text style={styles.trustTitle}>{pillar.title}</Text>
                <Text style={styles.trustDesc}>{pillar.description}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Become a Host CTA Card */}
        <View style={styles.section}>
          <View style={styles.hostBanner}>
            <View style={styles.hostBannerBadge}>
              <Ionicons name="sparkles" size={14} color="#B45309" />
              <Text style={styles.hostBannerBadgeText}>Host Opportunity</Text>
            </View>

            <Text style={styles.hostBannerTitle}>
              Earn Up to ₹35,000 / Month with Empty Space
            </Text>
            <Text style={styles.hostBannerDesc}>
              Monetize spare garages, empty rooms, or vacant warehouses with verified renters & guaranteed monthly payouts in INR.
            </Text>

            <Button
              title="Become a Host"
              onPress={() => router.push('/(auth)/register')}
              variant="primary"
              size="md"
              iconRight={<Ionicons name="arrow-forward" size={16} color="#ffffff" />}
            />
          </View>
        </View>

        {/* Footer Brand Info */}
        <View style={styles.footer}>
          <View style={styles.footerBrandRow}>
            <KeepSpaceLogo size={20} color={colors.burgundy} />
            <Text style={styles.footerBrandName}>{APP_NAME}</Text>
          </View>
          <Text style={styles.footerTagline}>{APP_TAGLINE}</Text>
          <Text style={styles.footerCopyright}>
            India-First Storage Rental Marketplace • © 2026 KeepSpace
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 32,
  },

  // Navbar
  topNavbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#FFFDFB',
    borderBottomWidth: 1,
    borderBottomColor: colors.borderRose,
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandName: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.black,
    color: colors.burgundy,
    letterSpacing: -0.5,
  },
  navSignInBtn: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.borderRose,
    backgroundColor: colors.burgundyTint,
  },
  navSignInText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.burgundy,
  },

  // Hero Section
  heroBackground: {
    width: '100%',
    minHeight: 400,
  },
  heroImage: {
    opacity: 0.18,
    resizeMode: 'cover',
  },
  heroOverlay: {
    flex: 1,
    backgroundColor: 'rgba(254, 249, 246, 0.88)',
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 36,
  },
  heroContent: {
    maxWidth: 480,
  },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: colors.borderRose,
    marginBottom: 16,
    ...shadows.xs,
  },
  heroPillText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.burgundy,
  },
  headline: {
    fontSize: 32,
    fontWeight: typography.weights.black,
    color: colors.textPrimary,
    lineHeight: 38,
    letterSpacing: -0.8,
    marginBottom: 10,
  },
  headlineSub: {
    color: colors.burgundy,
  },
  tagline: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: 24,
  },
  heroActionGroup: {
    gap: 12,
  },
  heroSecondaryAction: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  heroSecondaryText: {
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
  },
  heroSecondaryBold: {
    color: colors.burgundy,
    fontWeight: typography.weights.bold,
  },

  // Common Section Styling
  section: {
    paddingHorizontal: 20,
    marginTop: 32,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 18,
  },
  indicatorBar: {
    width: 4,
    height: 22,
    borderRadius: 2,
    backgroundColor: colors.burgundy,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.extrabold,
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  sectionSubtitle: {
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
    marginTop: 2,
    lineHeight: 18,
    maxWidth: 320,
  },

  // Category Cards Grid
  categoriesGrid: {
    gap: 16,
  },
  categoryCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    ...shadows.card,
  },
  catImageWrapper: {
    position: 'relative',
    height: 150,
    width: '100%',
    backgroundColor: '#f1f5f9',
  },
  catImage: {
    width: '100%',
    height: '100%',
  },
  catBadgeWrapper: {
    position: 'absolute',
    top: 10,
    right: 10,
  },
  catMetricPill: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  catMetricText: {
    color: '#ffffff',
    fontSize: typography.sizes['2xs'],
    fontWeight: typography.weights.bold,
  },
  catBody: {
    padding: 16,
  },
  catTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  catIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: colors.burgundyTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  catSubtitle: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    lineHeight: 18,
    marginBottom: 12,
  },
  catFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    paddingTop: 10,
  },
  exploreText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.burgundy,
  },

  // How it works
  howItWorksSection: {
    backgroundColor: '#FFFDFB',
    paddingVertical: 24,
    borderRadius: radius['2xl'],
    borderWidth: 1,
    borderColor: colors.borderRose,
  },
  stepsList: {
    gap: 12,
  },
  stepCard: {
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  stepTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  stepNumberBadge: {
    backgroundColor: colors.burgundyTint,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  stepNumberText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.black,
    color: colors.burgundy,
  },
  stepIconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.burgundyTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTitle: {
    fontSize: typography.sizes.base,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  stepDesc: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    lineHeight: 18,
  },

  // Trust Grid
  trustGrid: {
    gap: 12,
  },
  trustCard: {
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    ...shadows.xs,
  },
  trustIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.burgundyTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  trustTitle: {
    fontSize: typography.sizes.base,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  trustDesc: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    lineHeight: 18,
  },

  // Host Banner
  hostBanner: {
    backgroundColor: '#FFFDFB',
    borderRadius: radius['2xl'],
    borderWidth: 1,
    borderColor: colors.borderRose,
    padding: 20,
    ...shadows.card,
  },
  hostBannerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    backgroundColor: colors.warningBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.warningBorder,
    marginBottom: 12,
  },
  hostBannerBadgeText: {
    fontSize: typography.sizes['2xs'],
    fontWeight: typography.weights.bold,
    color: colors.warningText,
  },
  hostBannerTitle: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.black,
    color: colors.textPrimary,
    letterSpacing: -0.4,
    marginBottom: 8,
    lineHeight: 24,
  },
  hostBannerDesc: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    lineHeight: 18,
    marginBottom: 18,
  },

  // Footer
  footer: {
    marginTop: 40,
    paddingTop: 24,
    paddingHorizontal: 20,
    borderTopWidth: 1,
    borderTopColor: colors.borderRose,
    alignItems: 'center',
  },
  footerBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  footerBrandName: {
    fontSize: typography.sizes.base,
    fontWeight: typography.weights.black,
    color: colors.burgundy,
  },
  footerTagline: {
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
    marginBottom: 12,
  },
  footerCopyright: {
    fontSize: typography.sizes['2xs'],
    color: colors.textLight,
    textAlign: 'center',
  },
});
