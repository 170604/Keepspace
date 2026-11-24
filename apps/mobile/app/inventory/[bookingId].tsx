import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Modal,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  inventoryService,
  type MobileManifest,
  type MobileInventoryItem,
} from '../../src/services/inventoryService';
import { colors, typography, radius, shadows } from '../../src/theme/tokens';
import { Button } from '../../src/components/Button';
import { Badge } from '../../src/components/Badge';
import { Input } from '../../src/components/Input';

const CONDITIONS = [
  { label: 'Brand New', value: 'brand_new' },
  { label: 'Excellent', value: 'excellent' },
  { label: 'Good', value: 'good' },
  { label: 'Fair', value: 'fair' },
  { label: 'Fragile / Delicate', value: 'fragile' },
] as const;

export default function InventoryScreen() {
  const router = useRouter();
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();

  const [manifest, setManifest] = useState<MobileManifest | null>(() => inventoryService.getMockManifest('demo-booking-1'));
  const [loading, setLoading] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);

  // New Item State
  const [itemName, setItemName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [category, setCategory] = useState('Household Goods');
  const [condition, setCondition] = useState<'brand_new' | 'excellent' | 'good' | 'fair' | 'fragile'>('good');

  const fetchManifest = useCallback(async () => {
    if (bookingId) {
      const data = await inventoryService.getManifest(bookingId);
      setManifest({ ...data });
    }
    setLoading(false);
  }, [bookingId]);

  useEffect(() => {
    fetchManifest();
  }, [fetchManifest]);

  const handleAddItem = async () => {
    if (!itemName.trim()) {
      Alert.alert('Required', 'Please enter an item name.');
      return;
    }

    if (bookingId) {
      await inventoryService.addItem(bookingId, {
        name: itemName.trim(),
        declaredQuantity: Math.max(1, parseInt(quantity, 10) || 1),
        declaredCondition: condition,
        category,
      });

      setItemName('');
      setQuantity('1');
      setShowAddModal(false);
      fetchManifest();
    }
  };

  const handleSubmitManifest = async () => {
    if (!manifest || manifest.items.length === 0) {
      Alert.alert('Empty Manifest', 'Please add at least one item to declare before submitting.');
      return;
    }

    if (bookingId) {
      await inventoryService.submitManifest(bookingId);
      Alert.alert(
        'Manifest Submitted',
        'Your digital inventory list has been submitted to the host for physical arrival verification.'
      );
      fetchManifest();
    }
  };

  if (loading || !manifest) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.burgundy} />
        <Text style={styles.loadingText}>Loading inventory manifest...</Text>
      </View>
    );
  }

  const getManifestBadge = (status: string) => {
    switch (status) {
      case 'accepted_for_storage':
        return { variant: 'success' as const, label: 'Accepted in Storage' };
      case 'under_inspection':
        return { variant: 'warning' as const, label: 'Inspection In Progress' };
      case 'inspection_completed':
        return { variant: 'info' as const, label: 'Inspection Completed' };
      case 'submitted':
        return { variant: 'info' as const, label: 'Submitted to Host' };
      case 'disputed':
        return { variant: 'error' as const, label: 'Discrepancy Reported' };
      default:
        return { variant: 'secondary' as const, label: 'Draft Manifest' };
    }
  };

  const getConditionBadgeVariant = (cond: string) => {
    switch (cond) {
      case 'brand_new':
      case 'excellent':
        return 'success' as const;
      case 'good':
        return 'info' as const;
      case 'fair':
        return 'warning' as const;
      case 'fragile':
        return 'error' as const;
      default:
        return 'outline' as const;
    }
  };

  const manifestBadge = getManifestBadge(manifest.status);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {/* Manifest Header Card */}
      <View style={styles.headerCard}>
        <View style={styles.headerTop}>
          <View style={styles.manifestTitleCol}>
            <Text style={styles.pageTitle}>Digital Inventory Manifest</Text>
            <Text style={styles.pageSubtitle}>
              Itemized belongings declaration & condition tracking
            </Text>
          </View>
          <Badge label={manifestBadge.label} variant={manifestBadge.variant} size="sm" />
        </View>

        <View style={styles.summaryBar}>
          <View style={styles.summaryCol}>
            <Text style={styles.summaryLabel}>Total Items Declared</Text>
            <Text style={styles.summaryVal}>{manifest.items.length}</Text>
          </View>
          <View style={styles.summaryColRight}>
            <Text style={styles.summaryLabel}>Booking Reference</Text>
            <Text style={styles.summaryRef}>{manifest.bookingId}</Text>
          </View>
        </View>

        {manifest.status === 'draft' && (
          <Button
            title="Add Belonging Item"
            onPress={() => setShowAddModal(true)}
            variant="secondary"
            size="md"
            icon={<Ionicons name="add" size={18} color={colors.burgundy} />}
            style={styles.addItemBtn}
          />
        )}
      </View>

      {/* Declared Items List */}
      <View style={styles.sectionHeader}>
        <View style={styles.indicatorBar} />
        <Text style={styles.sectionTitle}>Manifest Belongings ({manifest.items.length})</Text>
      </View>

      {manifest.items.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="clipboard-outline" size={40} color={colors.burgundy} />
          <Text style={styles.emptyCardTitle}>No Items Added Yet</Text>
          <Text style={styles.emptyCardDesc}>
            Add boxes, furniture, or equipment to your digital manifest before check-in.
          </Text>
          <Button
            title="Add First Item"
            onPress={() => setShowAddModal(true)}
            variant="primary"
            size="md"
            rounded="full"
            style={styles.emptyBtn}
          />
        </View>
      ) : (
        <View style={styles.itemsList}>
          {manifest.items.map((item, idx) => (
            <View key={item.id || idx} style={styles.itemCard}>
              <View style={styles.itemTopRow}>
                <View style={styles.itemNameCol}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  <Text style={styles.itemCategory}>{item.category}</Text>
                </View>
                <Badge
                  label={item.declaredCondition.replace('_', ' ').toUpperCase()}
                  variant={getConditionBadgeVariant(item.declaredCondition)}
                  size="sm"
                />
              </View>

              <View style={styles.itemQuantitiesRow}>
                <View style={styles.qtyBlock}>
                  <Text style={styles.qtyLabel}>Declared Qty</Text>
                  <Text style={styles.qtyVal}>{item.declaredQuantity} units</Text>
                </View>

                {item.inspectedQuantity !== undefined && (
                  <View style={styles.qtyBlock}>
                    <Text style={styles.qtyLabel}>Verified Qty</Text>
                    <Text style={styles.qtyValVerified}>{item.inspectedQuantity} units</Text>
                  </View>
                )}

                {item.inspectedCondition && (
                  <View style={styles.qtyBlock}>
                    <Text style={styles.qtyLabel}>Host Inspection</Text>
                    <Text style={styles.qtyValVerified}>
                      {item.inspectedCondition.replace('_', ' ').toUpperCase()}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Submit Manifest Bar */}
      {manifest.status === 'draft' && manifest.items.length > 0 && (
        <Button
          title="Submit Manifest to Host"
          onPress={handleSubmitManifest}
          variant="primary"
          size="lg"
          rounded="full"
          iconRight={<Ionicons name="arrow-forward" size={18} color="#ffffff" />}
          style={styles.submitManifestBtn}
        />
      )}

      {/* Quick Navigation to Handover */}
      <TouchableOpacity
        style={styles.handoverNavCard}
        activeOpacity={0.85}
        onPress={() => router.push(`/handover/${manifest.bookingId}`)}
      >
        <Ionicons name="qr-code-outline" size={24} color={colors.burgundy} />
        <View style={styles.handoverNavText}>
          <Text style={styles.handoverNavTitle}>Proceed to Physical Handover</Text>
          <Text style={styles.handoverNavSub}>Check-in code, shelf allocation & custody confirmation</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
      </TouchableOpacity>

      {/* Add Item Modal */}
      <Modal visible={showAddModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Declare Belonging Item</Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <Input
              label="Item Name & Identification"
              placeholder="e.g. Master Bedroom Study Table"
              value={itemName}
              onChangeText={setItemName}
            />

            <Input
              label="Quantity"
              placeholder="1"
              value={quantity}
              onChangeText={setQuantity}
              keyboardType="numeric"
            />

            <Input
              label="Category"
              placeholder="e.g. Furniture / Cartons / Appliances"
              value={category}
              onChangeText={setCategory}
            />

            <Text style={styles.fieldLabel}>Condition at Departure</Text>
            <View style={styles.conditionChipsRow}>
              {CONDITIONS.map((c) => (
                <TouchableOpacity
                  key={c.value}
                  style={[
                    styles.conditionChip,
                    condition === c.value && styles.conditionChipActive,
                  ]}
                  onPress={() => setCondition(c.value)}
                >
                  <Text
                    style={[
                      styles.conditionChipText,
                      condition === c.value && styles.conditionChipTextActive,
                    ]}
                  >
                    {c.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Button
              title="Save to Manifest"
              onPress={handleAddItem}
              variant="primary"
              size="lg"
              rounded="full"
              style={styles.modalSubmitBtn}
            />
          </View>
        </View>
      </Modal>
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
  headerCard: {
    backgroundColor: colors.surface,
    padding: 18,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderRose,
    ...shadows.card,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  manifestTitleCol: {
    flex: 1,
    paddingRight: 8,
  },
  pageTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.black,
    color: colors.textPrimary,
  },
  pageSubtitle: {
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
    marginTop: 2,
  },
  summaryBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceSubtle,
    padding: 12,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  summaryCol: {
    gap: 2,
  },
  summaryColRight: {
    alignItems: 'flex-end',
    gap: 2,
  },
  summaryLabel: {
    fontSize: 10,
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  summaryVal: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  summaryRef: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.burgundy,
    fontFamily: 'monospace',
  },
  addItemBtn: {
    marginTop: 14,
  },

  // Section Header
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  indicatorBar: {
    width: 3.5,
    height: 16,
    borderRadius: 2,
    backgroundColor: colors.burgundy,
  },
  sectionTitle: {
    fontSize: typography.sizes.base,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },

  // Empty State
  emptyCard: {
    backgroundColor: colors.surface,
    padding: 32,
    borderRadius: radius.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    ...shadows.xs,
  },
  emptyCardTitle: {
    fontSize: typography.sizes.base,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginTop: 12,
    marginBottom: 4,
  },
  emptyCardDesc: {
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 18,
    maxWidth: 260,
  },
  emptyBtn: {
    width: 180,
  },

  // Items List
  itemsList: {
    gap: 10,
  },
  itemCard: {
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    ...shadows.xs,
  },
  itemTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  itemNameCol: {
    flex: 1,
    paddingRight: 8,
  },
  itemName: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  itemCategory: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  itemQuantitiesRow: {
    flexDirection: 'row',
    gap: 16,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  qtyBlock: {
    gap: 2,
  },
  qtyLabel: {
    fontSize: 10,
    color: colors.textMuted,
  },
  qtyVal: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: colors.textPrimary,
  },
  qtyValVerified: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.successText,
  },
  submitManifestBtn: {
    marginTop: 6,
  },
  handoverNavCard: {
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
  handoverNavText: {
    flex: 1,
  },
  handoverNavTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  handoverNavSub: {
    fontSize: typography.sizes['2xs'],
    color: colors.textMuted,
    marginTop: 2,
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius['3xl'],
    borderTopRightRadius: radius['3xl'],
    padding: 24,
    gap: 12,
    ...shadows.floating,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  fieldLabel: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.textSecondary,
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  conditionChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  conditionChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  conditionChipActive: {
    backgroundColor: colors.burgundyTint,
    borderColor: colors.burgundy,
    borderWidth: 1.5,
  },
  conditionChipText: {
    fontSize: 11,
    fontWeight: typography.weights.semibold,
    color: colors.textSecondary,
  },
  conditionChipTextActive: {
    color: colors.burgundy,
    fontWeight: typography.weights.bold,
  },
  modalSubmitBtn: {
    marginTop: 6,
  },
});
