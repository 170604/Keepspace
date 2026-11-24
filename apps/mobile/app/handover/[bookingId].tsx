import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { inventoryService, type MobileManifest } from '../../src/services/inventoryService';
import { colors, typography, radius, shadows } from '../../src/theme/tokens';
import { Button } from '../../src/components/Button';
import { Badge } from '../../src/components/Badge';
import { Input } from '../../src/components/Input';

export default function HandoverScreen() {
  const router = useRouter();
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();

  const [manifest, setManifest] = useState<MobileManifest | null>(() => inventoryService.getMockManifest('demo-booking-1'));
  const [loading, setLoading] = useState(false);
  const [locationRef, setLocationRef] = useState('Shelf A-14, Ground Floor');

  const fetchManifest = useCallback(async () => {
    if (bookingId) {
      const data = await inventoryService.getManifest(bookingId);
      setManifest({ ...data });
      if (data.storageLocationRef) {
        setLocationRef(data.storageLocationRef);
      }
    }
    setLoading(false);
  }, [bookingId]);

  useEffect(() => {
    fetchManifest();
  }, [fetchManifest]);

  const handlePerformCheckIn = async () => {
    if (!locationRef.trim()) {
      Alert.alert('Required', 'Please assign a physical storage unit or shelf reference.');
      return;
    }

    if (bookingId) {
      await inventoryService.performCheckIn(bookingId, locationRef.trim());
      Alert.alert(
        'Check-In Complete',
        'Physical storage custody has been verified and registered. Belongings are now in active KeepSpace custody.'
      );
      fetchManifest();
    }
  };

  const handleAcknowledgeReturn = async () => {
    if (bookingId) {
      await inventoryService.acknowledgeReturn(bookingId);
      Alert.alert(
        'Return Acknowledged',
        'Custody successfully returned to customer. The reservation is marked completed.'
      );
      fetchManifest();
    }
  };

  if (loading || !manifest) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.burgundy} />
        <Text style={styles.loadingText}>Loading handover status...</Text>
      </View>
    );
  }

  const isCheckedIn = !!manifest.checkInDate || manifest.status === 'accepted_for_storage';
  const isCheckedOut = !!manifest.isCustomerAcknowledged;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {/* Page Title */}
      <View style={styles.header}>
        <Text style={styles.title}>Physical Custody Handover</Text>
        <Text style={styles.subtitle}>
          Dual-stage digital custody transfer between customer and host with tamper-proof records.
        </Text>
      </View>

      {/* Stage 1: Storage Arrival Check-In */}
      <View style={[styles.card, isCheckedIn && styles.cardActive]}>
        <View style={styles.cardHeader}>
          <View style={[styles.stepNum, isCheckedIn && styles.stepNumComplete]}>
            <Text style={[styles.stepNumText, isCheckedIn && styles.stepNumTextComplete]}>1</Text>
          </View>
          <View style={styles.headerCol}>
            <Text style={styles.cardTitle}>Storage Arrival Check-In</Text>
            <Badge
              label={isCheckedIn ? 'COMPLETED & ACTIVE' : 'PENDING ARRIVAL'}
              variant={isCheckedIn ? 'success' : 'warning'}
              size="sm"
            />
          </View>
        </View>

        <Text style={styles.cardDesc}>
          Host inspects arrived belongings against declared digital manifest and assigns a physical storage unit location.
        </Text>

        <Input
          label="Assigned Storage Unit / Shelf Reference"
          placeholder="e.g. Shelf A-14, Ground Floor"
          value={locationRef}
          onChangeText={setLocationRef}
          editable={!isCheckedIn}
          icon={<Ionicons name="location-outline" size={18} color={colors.textLight} />}
        />

        {!isCheckedIn ? (
          <Button
            title="Confirm Arrival Check-In"
            onPress={handlePerformCheckIn}
            variant="primary"
            size="lg"
            rounded="full"
            icon={<Ionicons name="checkmark-circle-outline" size={18} color="#ffffff" />}
          />
        ) : (
          <View style={styles.checkedInNotice}>
            <Ionicons name="checkmark-circle" size={18} color={colors.success} />
            <Text style={styles.checkedInText}>
              Check-in completed. Belongings secured at{' '}
              <Text style={styles.checkedInBold}>{manifest.storageLocationRef || locationRef}</Text>
            </Text>
          </View>
        )}
      </View>

      {/* Stage 2: Return Handover & Check-Out */}
      <View style={[styles.card, isCheckedOut && styles.cardActive]}>
        <View style={styles.cardHeader}>
          <View style={[styles.stepNum, isCheckedOut && styles.stepNumComplete]}>
            <Text style={[styles.stepNumText, isCheckedOut && styles.stepNumTextComplete]}>2</Text>
          </View>
          <View style={styles.headerCol}>
            <Text style={styles.cardTitle}>Return Handover & Check-Out</Text>
            <Badge
              label={isCheckedOut ? 'CUSTODY RETURNED' : isCheckedIn ? 'READY FOR RETRIEVAL' : 'AWAITING CHECK-IN'}
              variant={isCheckedOut ? 'success' : isCheckedIn ? 'info' : 'outline'}
              size="sm"
            />
          </View>
        </View>

        <Text style={styles.cardDesc}>
          Customer verifies belonging condition upon retrieval and releases host custody.
        </Text>

        {isCheckedIn && !isCheckedOut && (
          <Button
            title="Acknowledge Return & End Storage"
            onPress={handleAcknowledgeReturn}
            variant="secondary"
            size="lg"
            rounded="full"
            icon={<Ionicons name="shield-checkmark-outline" size={18} color={colors.burgundy} />}
          />
        )}

        {isCheckedOut && (
          <View style={styles.checkedInNotice}>
            <Ionicons name="checkmark-done-circle" size={18} color={colors.success} />
            <Text style={styles.checkedInText}>
              Return completed. Custody has been fully returned to the customer.
            </Text>
          </View>
        )}
      </View>

      {/* Manifest Quick Access */}
      <TouchableOpacity
        style={styles.manifestLinkCard}
        activeOpacity={0.85}
        onPress={() => router.push(`/inventory/${bookingId}`)}
      >
        <Ionicons name="clipboard-outline" size={22} color={colors.burgundy} />
        <View style={styles.manifestLinkTextCol}>
          <Text style={styles.manifestLinkTitle}>View Belongings Inventory Manifest</Text>
          <Text style={styles.manifestLinkSub}>{manifest.items.length} items registered for this booking</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
      </TouchableOpacity>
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
  },
  loadingText: {
    marginTop: 12,
    fontSize: typography.sizes.sm,
    color: colors.textMuted,
  },
  header: {
    marginBottom: 4,
  },
  title: {
    fontSize: typography.sizes['2xl'],
    fontWeight: typography.weights.black,
    color: colors.textPrimary,
    letterSpacing: -0.4,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
    lineHeight: 18,
  },
  card: {
    backgroundColor: colors.surface,
    padding: 20,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    ...shadows.card,
  },
  cardActive: {
    borderColor: colors.borderRose,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  stepNum: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumComplete: {
    backgroundColor: colors.burgundy,
    borderColor: colors.burgundy,
  },
  stepNumText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textSecondary,
  },
  stepNumTextComplete: {
    color: '#ffffff',
  },
  headerCol: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: typography.sizes.base,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  cardDesc: {
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
    lineHeight: 18,
    marginBottom: 16,
  },
  checkedInNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.successBg,
    padding: 12,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.successBorder,
    marginTop: 8,
  },
  checkedInText: {
    flex: 1,
    fontSize: typography.sizes.xs,
    color: colors.successText,
    lineHeight: 16,
  },
  checkedInBold: {
    fontWeight: typography.weights.bold,
  },
  manifestLinkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderRose,
    ...shadows.card,
  },
  manifestLinkTextCol: {
    flex: 1,
  },
  manifestLinkTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  manifestLinkSub: {
    fontSize: typography.sizes['2xs'],
    color: colors.textMuted,
    marginTop: 2,
  },
});
