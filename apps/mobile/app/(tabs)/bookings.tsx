import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  FlatList,
  Image,
  RefreshControl,
  ActivityIndicator,
  TextInput,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { bookingService, type MobileBooking } from '../../src/services/bookingService';
import { useAuth } from '../../src/context/AuthContext';
import { colors, typography, radius, shadows } from '../../src/theme/tokens';
import { Badge } from '../../src/components/Badge';

const STATUS_TABS = ['All', 'Confirmed', 'Active', 'Pending', 'Completed'];

export default function MyBookingsScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [bookings, setBookings] = useState<MobileBooking[]>([]);
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchBookings = useCallback(async () => {
    const res = await bookingService.getMyBookings(user?.id);
    setBookings(res.bookings);
    setLoading(false);
    setRefreshing(false);
  }, [user]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchBookings();
  };

  const filteredBookings = bookings.filter((b) => {
    // 1. Status Filter
    if (selectedStatus === 'Pending' && b.status !== 'pending_host') return false;
    if (
      selectedStatus !== 'All' &&
      selectedStatus !== 'Pending' &&
      b.status.toLowerCase() !== selectedStatus.toLowerCase()
    ) {
      return false;
    }

    // 2. Query search
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = b.spaceTitle.toLowerCase().includes(q);
      const matchCity = b.spaceCity.toLowerCase().includes(q);
      if (!matchTitle && !matchCity) return false;
    }

    return true;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'confirmed':
        return { variant: 'success' as const, label: 'Confirmed' };
      case 'active':
        return { variant: 'info' as const, label: 'Active Storage' };
      case 'completed':
        return { variant: 'outline' as const, label: 'Completed' };
      case 'pending_host':
        return { variant: 'warning' as const, label: 'Pending Host' };
      case 'rejected':
      case 'cancelled':
        return { variant: 'error' as const, label: status.toUpperCase() };
      default:
        return { variant: 'outline' as const, label: status };
    }
  };

  const renderBookingCard = ({ item }: { item: MobileBooking }) => {
    const badge = getStatusBadge(item.status);
    const amountInRupees = Math.round(item.totalAmountPaise / 100);

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Image
            source={{ uri: item.coverImageUrl }}
            style={styles.thumbnail}
            resizeMode="cover"
          />
          <View style={styles.headerInfo}>
            <Badge label={badge.label} variant={badge.variant} size="sm" />
            <Text style={styles.cardTitle} numberOfLines={1}>
              {item.spaceTitle}
            </Text>
            <Text style={styles.locationText}>
              <Ionicons name="location" size={12} color={colors.burgundy} /> {item.spaceCity}
            </Text>
          </View>
        </View>

        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Reservation Dates</Text>
            <Text style={styles.metaValue}>
              {item.startDate} → {item.endDate}
            </Text>
          </View>
          <View style={styles.metaItemRight}>
            <Text style={styles.metaLabel}>Total Paid</Text>
            <Text style={styles.metaPrice}>₹{amountInRupees.toLocaleString('en-IN')}</Text>
          </View>
        </View>

        {/* Action Buttons Row */}
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.detailsBtn}
            activeOpacity={0.8}
            onPress={() => router.push(`/booking/detail/${item.id}`)}
          >
            <Text style={styles.detailsBtnText}>View Details</Text>
            <Ionicons name="chevron-forward" size={14} color={colors.textPrimary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.inventoryBtn}
            activeOpacity={0.8}
            onPress={() => router.push(`/inventory/${item.id}`)}
          >
            <Ionicons name="clipboard-outline" size={14} color={colors.burgundy} />
            <Text style={styles.inventoryBtnText}>Inventory</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.handoverBtn}
            activeOpacity={0.8}
            onPress={() => router.push(`/handover/${item.id}`)}
          >
            <Ionicons name="qr-code-outline" size={14} color={colors.burgundy} />
            <Text style={styles.handoverBtnText}>Handover</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Search & Filter Header */}
      <View style={styles.headerSection}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={16} color={colors.textLight} />
          <TextInput
            style={styles.searchInput}
            placeholder="Filter reservations by space or city..."
            placeholderTextColor={colors.textLight}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={16} color={colors.textLight} />
            </TouchableOpacity>
          )}
        </View>

        {/* Status Tab Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsContainer}
        >
          {STATUS_TABS.map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[
                styles.tabChip,
                selectedStatus === tab && styles.tabChipActive,
              ]}
              onPress={() => setSelectedStatus(tab)}
            >
              <Text
                style={[
                  styles.tabChipText,
                  selectedStatus === tab && styles.tabChipTextActive,
                ]}
              >
                {tab}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Main List */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.burgundy} />
          <Text style={styles.loadingText}>Loading your reservations...</Text>
        </View>
      ) : filteredBookings.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconCircle}>
            <Ionicons name="calendar-outline" size={32} color={colors.burgundy} />
          </View>
          <Text style={styles.emptyTitle}>No Reservations Found</Text>
          <Text style={styles.emptyDesc}>
            You don't have any bookings matching this filter. Explore available storage spaces to get started.
          </Text>
          <TouchableOpacity
            style={styles.exploreBtn}
            onPress={() => router.push('/(tabs)')}
          >
            <Text style={styles.exploreBtnText}>Browse Storage Spaces</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredBookings}
          keyExtractor={(item) => item.id}
          renderItem={renderBookingCard}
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
  headerSection: {
    backgroundColor: '#FFFDFB',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderRose,
    gap: 10,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingHorizontal: 12,
    height: 42,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: typography.sizes.xs,
    color: colors.textPrimary,
  },
  tabsContainer: {
    gap: 8,
  },
  tabChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabChipActive: {
    backgroundColor: colors.burgundy,
    borderColor: colors.burgundy,
  },
  tabChipText: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    fontWeight: typography.weights.semibold,
  },
  tabChipTextActive: {
    color: colors.textWhite,
    fontWeight: typography.weights.bold,
  },
  listContent: {
    padding: 16,
    gap: 14,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    ...shadows.card,
  },
  cardHeader: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  thumbnail: {
    width: 68,
    height: 68,
    borderRadius: radius.lg,
    backgroundColor: '#F3F4F6',
  },
  headerInfo: {
    flex: 1,
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontSize: typography.sizes.base,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  locationText: {
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    marginBottom: 12,
  },
  metaItem: {
    flex: 1,
  },
  metaItemRight: {
    alignItems: 'flex-end',
  },
  metaLabel: {
    fontSize: 10,
    color: colors.textMuted,
    marginBottom: 2,
  },
  metaValue: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: colors.textPrimary,
  },
  metaPrice: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.black,
    color: colors.burgundy,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  detailsBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 8,
    borderRadius: radius.md,
  },
  detailsBtnText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  inventoryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.burgundyTint,
    borderWidth: 1,
    borderColor: colors.borderRose,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: radius.md,
  },
  inventoryBtnText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.burgundy,
  },
  handoverBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.burgundyTint,
    borderWidth: 1,
    borderColor: colors.borderRose,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: radius.md,
  },
  handoverBtnText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.burgundy,
  },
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
  exploreBtn: {
    backgroundColor: colors.burgundy,
    paddingVertical: 10,
    paddingHorizontal: 22,
    borderRadius: radius.full,
  },
  exploreBtnText: {
    color: colors.textWhite,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
  },
});
