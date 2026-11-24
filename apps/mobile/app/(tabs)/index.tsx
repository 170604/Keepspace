import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  FlatList,
  Image,
  RefreshControl,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { marketplaceService, type SpaceFilters } from '../../src/services/marketplaceService';
import { DEMO_LISTINGS, type DemoListingItem } from '@keepspace/shared';
import { colors, typography, radius, shadows } from '../../src/theme/tokens';
import { Badge } from '../../src/components/Badge';

const CITIES = ['All Cities', 'Bengaluru', 'Mumbai', 'Gurugram', 'Delhi NCR', 'Hyderabad', 'Pune', 'Chennai'];

const STORAGE_TYPES = [
  { label: 'All Spaces', value: '' },
  { label: 'Warehouse', value: 'warehouse' },
  { label: 'Commercial Unit', value: 'commercial_unit' },
  { label: 'Garage Storage', value: 'garage' },
  { label: 'Private Room', value: 'room' },
  { label: 'Basement', value: 'basement' },
  { label: 'Closet / Locker', value: 'closet' },
];

const FEATURED_CATEGORIES = [
  {
    id: 'warehouse',
    title: 'Warehouse Storage',
    subtitle: 'Bulk goods & inventory',
    image: require('../../assets/images/card-warehouse.jpg'),
    badge: '★ Top Rated',
    type: 'warehouse',
  },
  {
    id: 'self_storage',
    title: 'Self Storage Units',
    subtitle: 'Private lockable units',
    image: require('../../assets/images/card-self-storage.jpg'),
    badge: '🔥 Popular',
    type: 'commercial_unit',
  },
  {
    id: 'garage',
    title: 'Garage Storage',
    subtitle: 'Vehicles & equipment',
    image: require('../../assets/images/card-garage.jpg'),
    badge: null,
    type: 'garage',
  },
  {
    id: 'room',
    title: 'Private Rooms',
    subtitle: 'Furniture & study boxes',
    image: require('../../assets/images/card-private-room.jpg'),
    badge: null,
    type: 'room',
  },
];

export default function MarketplaceTabScreen() {
  const router = useRouter();

  const [listings, setListings] = useState<DemoListingItem[]>(() => DEMO_LISTINGS);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState('All Cities');
  const [selectedType, setSelectedType] = useState('');

  const fetchListings = useCallback(async () => {
    const filters: SpaceFilters = {};
    if (searchQuery.trim()) filters.query = searchQuery.trim();
    if (selectedCity !== 'All Cities') filters.city = selectedCity;
    if (selectedType) filters.storageType = selectedType;

    const res = await marketplaceService.getListings(filters);
    setListings(res.listings);
    setLoading(false);
    setRefreshing(false);
  }, [searchQuery, selectedCity, selectedType]);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchListings();
  };

  const handleSelectFeaturedCategory = (type: string) => {
    if (selectedType === type) {
      setSelectedType('');
    } else {
      setSelectedType(type);
    }
  };

  const renderListingCard = ({ item }: { item: DemoListingItem }) => {
    const dailyPriceRupees = Math.round(item.dailyRatePaise / 100);
    const monthlyPriceRupees = Math.round(item.monthlyRatePaise / 100);

    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.92}
        onPress={() => router.push(`/listing/${item.id}`)}
      >
        {/* Cover Photo */}
        <View style={styles.imageContainer}>
          <Image
            source={{ uri: item.coverImageUrl }}
            style={styles.cardImage}
            resizeMode="cover"
          />

          {/* Top Left: Category Badge */}
          <View style={styles.cardBadgeLeft}>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryBadgeText}>
                {item.storageType.replace('_', ' ')}
              </Text>
            </View>
          </View>

          {/* Top Right: Host Rating */}
          {item.host.ratingAverage ? (
            <View style={styles.cardRatingBadge}>
              <Ionicons name="star" size={12} color="#F59E0B" />
              <Text style={styles.ratingText}>
                {item.host.ratingAverage.toFixed(1)}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Card Body */}
        <View style={styles.cardContent}>
          {/* Location row */}
          <View style={styles.locationRow}>
            <Ionicons name="location" size={13} color={colors.burgundy} />
            <Text style={styles.locationText} numberOfLines={1}>
              {item.locality}, {item.city}
            </Text>
            <View style={styles.zonePill}>
              <Text style={styles.zonePillText}>~1km zone</Text>
            </View>
          </View>

          {/* Title */}
          <Text style={styles.cardTitle} numberOfLines={1}>
            {item.title}
          </Text>

          {/* Description */}
          <Text style={styles.cardDesc} numberOfLines={2}>
            {item.description}
          </Text>

          {/* Specs Row */}
          <View style={styles.specsRow}>
            <View style={styles.specItem}>
              <Ionicons name="cube-outline" size={14} color={colors.burgundy} />
              <Text style={styles.specText}>
                <Text style={styles.specBold}>{item.totalVolumeCuft}</Text> cu.ft
              </Text>
            </View>

            <View style={styles.specItem}>
              <Ionicons name="resize-outline" size={14} color={colors.burgundy} />
              <Text style={styles.specText}>
                <Text style={styles.specBold}>{item.totalAreaSqft}</Text> sq.ft
              </Text>
            </View>

            <View style={styles.verifiedHostTag}>
              <Ionicons name="shield-checkmark" size={12} color={colors.success} />
              <Text style={styles.verifiedHostText}>Verified Host</Text>
            </View>
          </View>

          {/* Pricing & CTA Footer */}
          <View style={styles.cardFooter}>
            <View>
              <Text style={styles.priceLabel}>Starting at</Text>
              <Text style={styles.priceMonthly}>
                ₹{monthlyPriceRupees.toLocaleString('en-IN')}
                <Text style={styles.pricePeriod}> / month</Text>
              </Text>
            </View>

            <View style={styles.dailyPriceCol}>
              <Text style={styles.priceDailyLabel}>or per day</Text>
              <Text style={styles.priceDaily}>
                ₹{dailyPriceRupees}
                <Text style={styles.pricePeriod}> / day</Text>
              </Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Floating Combined Search Bar matching Web Design */}
      <View style={styles.searchSection}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={colors.textLight} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search keywords, landmarks, area..."
            placeholderTextColor={colors.textLight}
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
            onSubmitEditing={fetchListings}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={colors.textLight} />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.searchActionBtn}
            onPress={fetchListings}
            activeOpacity={0.85}
          >
            <Ionicons name="search" size={14} color="#ffffff" />
          </TouchableOpacity>
        </View>

        {/* Filter Chips: Cities */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.cityChipsContainer}
        >
          {CITIES.map((city) => (
            <TouchableOpacity
              key={city}
              style={[
                styles.cityChip,
                selectedCity === city && styles.cityChipActive,
              ]}
              onPress={() => setSelectedCity(city)}
            >
              <Text
                style={[
                  styles.cityChipText,
                  selectedCity === city && styles.cityChipTextActive,
                ]}
              >
                {city}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Filter Chips: Storage Types */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.typeChipsContainer}
        >
          {STORAGE_TYPES.map((type) => (
            <TouchableOpacity
              key={type.value}
              style={[
                styles.typeChip,
                selectedType === type.value && styles.typeChipActive,
              ]}
              onPress={() => setSelectedType(type.value)}
            >
              <Text
                style={[
                  styles.typeChipText,
                  selectedType === type.value && styles.typeChipTextActive,
                ]}
              >
                {type.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Featured Categories Carousel */}
      <View style={styles.featuredRowWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.featuredScrollContent}
        >
          {FEATURED_CATEGORIES.map((cat) => {
            const isSelected = selectedType === cat.type;
            return (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.featuredCard,
                  isSelected && styles.featuredCardActive,
                ]}
                activeOpacity={0.88}
                onPress={() => handleSelectFeaturedCategory(cat.type)}
              >
                <Image source={cat.image} style={styles.featuredCardImg} />
                {cat.badge && (
                  <View style={styles.featuredBadge}>
                    <Text style={styles.featuredBadgeText}>{cat.badge}</Text>
                  </View>
                )}
                <View style={styles.featuredCardContent}>
                  <Text style={styles.featuredCardTitle} numberOfLines={1}>
                    {cat.title}
                  </Text>
                  <Text style={styles.featuredCardSub} numberOfLines={1}>
                    {cat.subtitle}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Results Header */}
      <View style={styles.countHeader}>
        <View style={styles.countLeft}>
          <View style={styles.countIndicator} />
          <Text style={styles.countText}>
            Showing <Text style={styles.countBold}>{listings.length}</Text> available spaces
          </Text>
        </View>

        <TouchableOpacity
          style={styles.refreshBtn}
          onPress={fetchListings}
          activeOpacity={0.7}
        >
          <Ionicons name="reload" size={13} color={colors.textSecondary} />
          <Text style={styles.refreshText}>Refresh</Text>
        </TouchableOpacity>
      </View>

      {/* Main Listings */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.burgundy} />
          <Text style={styles.loadingText}>Finding available storage spaces...</Text>
        </View>
      ) : listings.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconCircle}>
            <Ionicons name="cube-outline" size={32} color={colors.burgundy} />
          </View>
          <Text style={styles.emptyTitle}>No Storage Spaces Found</Text>
          <Text style={styles.emptyDesc}>
            Try adjusting your filters, city selection, or search keywords to discover available spaces.
          </Text>
          <TouchableOpacity
            style={styles.resetBtn}
            onPress={() => {
              setSearchQuery('');
              setSelectedCity('All Cities');
              setSelectedType('');
            }}
          >
            <Text style={styles.resetBtnText}>Reset All Filters</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={listings}
          keyExtractor={(item) => item.id}
          renderItem={renderListingCard}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.burgundy]}
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  // Search Section
  searchSection: {
    backgroundColor: '#FFFDFB',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderRose,
    gap: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.full,
    paddingHorizontal: 14,
    height: 46,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: typography.sizes.sm,
    color: colors.textPrimary,
  },
  searchActionBtn: {
    backgroundColor: colors.burgundy,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  cityChipsContainer: {
    gap: 6,
  },
  cityChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cityChipActive: {
    backgroundColor: colors.burgundy,
    borderColor: colors.burgundy,
  },
  cityChipText: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    fontWeight: typography.weights.semibold,
  },
  cityChipTextActive: {
    color: colors.textWhite,
    fontWeight: typography.weights.bold,
  },
  typeChipsContainer: {
    gap: 6,
  },
  typeChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.md,
    backgroundColor: colors.burgundyTint,
    borderWidth: 1,
    borderColor: colors.borderRose,
  },
  typeChipActive: {
    backgroundColor: colors.burgundy,
    borderColor: colors.burgundy,
  },
  typeChipText: {
    fontSize: typography.sizes['2xs'],
    color: colors.burgundy,
    fontWeight: typography.weights.semibold,
  },
  typeChipTextActive: {
    color: colors.textWhite,
    fontWeight: typography.weights.bold,
  },

  // Featured Categories Carousel
  featuredRowWrapper: {
    paddingVertical: 10,
    backgroundColor: colors.background,
  },
  featuredScrollContent: {
    paddingHorizontal: 16,
    gap: 10,
  },
  featuredCard: {
    width: 145,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    ...shadows.xs,
  },
  featuredCardActive: {
    borderColor: colors.burgundy,
    borderWidth: 1.5,
  },
  featuredCardImg: {
    width: '100%',
    height: 75,
  },
  featuredBadge: {
    position: 'absolute',
    top: 5,
    right: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: radius.full,
  },
  featuredBadgeText: {
    fontSize: 9,
    fontWeight: typography.weights.bold,
    color: colors.burgundy,
  },
  featuredCardContent: {
    padding: 8,
  },
  featuredCardTitle: {
    fontSize: 11,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  featuredCardSub: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 1,
  },

  // Results Count Header
  countHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  countLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  countIndicator: {
    width: 3.5,
    height: 14,
    borderRadius: 2,
    backgroundColor: colors.burgundy,
  },
  countText: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    fontWeight: typography.weights.medium,
  },
  countBold: {
    color: colors.burgundy,
    fontWeight: typography.weights.bold,
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  refreshText: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    fontWeight: typography.weights.semibold,
  },

  // Listings List
  listContent: {
    padding: 16,
    gap: 16,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    ...shadows.card,
  },
  imageContainer: {
    position: 'relative',
    width: '100%',
    height: 180,
    backgroundColor: '#F3F4F6',
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  cardBadgeLeft: {
    position: 'absolute',
    top: 10,
    left: 10,
  },
  categoryBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.full,
    ...shadows.xs,
  },
  categoryBadgeText: {
    fontSize: typography.sizes['2xs'],
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    textTransform: 'capitalize',
  },
  cardRatingBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
    ...shadows.xs,
  },
  ratingText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  cardContent: {
    padding: 16,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 6,
  },
  locationText: {
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
    flex: 1,
  },
  zonePill: {
    backgroundColor: colors.blueTint,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radius.xs,
  },
  zonePillText: {
    fontSize: 10,
    color: colors.blue,
    fontWeight: typography.weights.semibold,
  },
  cardTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  cardDesc: {
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
    lineHeight: 18,
    marginBottom: 12,
  },
  specsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    marginBottom: 12,
  },
  specItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  specText: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
  },
  specBold: {
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  verifiedHostTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginLeft: 'auto',
  },
  verifiedHostText: {
    fontSize: typography.sizes['2xs'],
    color: colors.successText,
    fontWeight: typography.weights.bold,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  priceLabel: {
    fontSize: 10,
    color: colors.textMuted,
  },
  priceMonthly: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.black,
    color: colors.textPrimary,
  },
  pricePeriod: {
    fontSize: typography.sizes['2xs'],
    fontWeight: typography.weights.regular,
    color: colors.textMuted,
  },
  dailyPriceCol: {
    alignItems: 'flex-end',
  },
  priceDailyLabel: {
    fontSize: 10,
    color: colors.textMuted,
  },
  priceDaily: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.burgundy,
  },

  // Loading & Empty States
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  loadingText: {
    marginTop: 12,
    fontSize: typography.sizes.sm,
    color: colors.textMuted,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.burgundyTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: 6,
  },
  emptyDesc: {
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
    maxWidth: 280,
  },
  resetBtn: {
    backgroundColor: colors.burgundy,
    paddingVertical: 10,
    paddingHorizontal: 22,
    borderRadius: radius.full,
  },
  resetBtnText: {
    color: colors.textWhite,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
  },
});
