import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { colors, typography, radius, shadows } from '../../src/theme/tokens';
import { Button } from '../../src/components/Button';
import { Input } from '../../src/components/Input';

const STORAGE_TYPES = ['room', 'garage', 'warehouse', 'commercial_unit'];

export default function CreateListingScreen() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();

  const [title, setTitle] = useState('');
  const [storageType, setStorageType] = useState('room');
  const [city, setCity] = useState('Bengaluru');
  const [locality, setLocality] = useState('Indiranagar');
  const [volume, setVolume] = useState('120');
  const [area, setArea] = useState('80');
  const [dailyRate, setDailyRate] = useState('300');
  const [monthlyRate, setMonthlyRate] = useState('6500');
  const [description, setDescription] = useState('');

  const handlePublish = () => {
    if (!title.trim()) {
      Alert.alert('Required', 'Please enter a title for your space.');
      return;
    }
    if (!dailyRate.trim() || Number(dailyRate) <= 0) {
      Alert.alert('Invalid Price', 'Please enter a valid daily rental rate.');
      return;
    }

    Alert.alert(
      'Listing Published!',
      `"${title}" has been successfully published to KeepSpace. Once your host KYC is approved, it will be visible on the public marketplace.`,
      [
        {
          text: 'View Host Hub',
          onPress: () => router.replace('/(tabs)/host'),
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.pageTitle}>List a Storage Space</Text>
        <Text style={styles.pageSubtitle}>
          Share your unused residential or commercial space with verified renters in India.
        </Text>
      </View>

      {/* Basic Space Info */}
      <View style={styles.card}>
        <Text style={styles.sectionHeading}>Basic Space Details</Text>

        <Input
          label="Listing Title"
          placeholder="e.g. Ground Floor Climate-Controlled Room"
          value={title}
          onChangeText={setTitle}
        />

        <Text style={styles.fieldLabel}>Storage Space Type</Text>
        <View style={styles.typeRow}>
          {STORAGE_TYPES.map((t) => (
            <TouchableOpacity
              key={t}
              style={[styles.typeBtn, storageType === t && styles.typeBtnActive]}
              onPress={() => setStorageType(t)}
            >
              <Text style={[styles.typeBtnText, storageType === t && styles.typeBtnTextActive]}>
                {t.replace('_', ' ').toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Input
          label="Description & Access Instructions"
          placeholder="Describe your space, security features, and how renters can access it..."
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={3}
          inputStyle={styles.textArea}
        />
      </View>

      {/* Location Details */}
      <View style={styles.card}>
        <Text style={styles.sectionHeading}>Physical Location</Text>

        <View style={styles.row}>
          <View style={styles.col}>
            <Input
              label="City"
              placeholder="Bengaluru"
              value={city}
              onChangeText={setCity}
            />
          </View>
          <View style={styles.col}>
            <Input
              label="Locality / Neighborhood"
              placeholder="Indiranagar"
              value={locality}
              onChangeText={setLocality}
            />
          </View>
        </View>
      </View>

      {/* Dimensions & Capacity */}
      <View style={styles.card}>
        <Text style={styles.sectionHeading}>Dimensions & Capacity</Text>

        <View style={styles.row}>
          <View style={styles.col}>
            <Input
              label="Total Volume (cu.ft)"
              placeholder="120"
              value={volume}
              onChangeText={setVolume}
              keyboardType="numeric"
              icon={<Ionicons name="cube-outline" size={16} color={colors.textLight} />}
            />
          </View>
          <View style={styles.col}>
            <Input
              label="Floor Area (sq.ft)"
              placeholder="80"
              value={area}
              onChangeText={setArea}
              keyboardType="numeric"
              icon={<Ionicons name="resize-outline" size={16} color={colors.textLight} />}
            />
          </View>
        </View>
      </View>

      {/* Rates in Indian Rupees */}
      <View style={styles.card}>
        <Text style={styles.sectionHeading}>Rates & Pricing (INR)</Text>

        <View style={styles.row}>
          <View style={styles.col}>
            <Input
              label="Daily Rate (₹)"
              placeholder="300"
              value={dailyRate}
              onChangeText={setDailyRate}
              keyboardType="numeric"
            />
          </View>
          <View style={styles.col}>
            <Input
              label="Monthly Rate (₹)"
              placeholder="6500"
              value={monthlyRate}
              onChangeText={setMonthlyRate}
              keyboardType="numeric"
            />
          </View>
        </View>
      </View>

      <Button
        title="Publish Storage Listing"
        onPress={handlePublish}
        variant="primary"
        size="lg"
        rounded="full"
        iconRight={<Ionicons name="arrow-forward" size={18} color="#ffffff" />}
        style={styles.publishBtn}
      />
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
  header: {
    marginBottom: 4,
  },
  pageTitle: {
    fontSize: typography.sizes['2xl'],
    fontWeight: typography.weights.black,
    color: colors.textPrimary,
    letterSpacing: -0.4,
    marginBottom: 4,
  },
  pageSubtitle: {
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
    lineHeight: 18,
  },
  card: {
    backgroundColor: colors.surface,
    padding: 18,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    ...shadows.card,
  },
  sectionHeading: {
    fontSize: typography.sizes.base,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: 12,
  },
  fieldLabel: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.textSecondary,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  typeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  typeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  typeBtnActive: {
    backgroundColor: colors.burgundyTint,
    borderColor: colors.burgundy,
    borderWidth: 1.5,
  },
  typeBtnText: {
    fontSize: 11,
    fontWeight: typography.weights.semibold,
    color: colors.textSecondary,
  },
  typeBtnTextActive: {
    color: colors.burgundy,
    fontWeight: typography.weights.bold,
  },
  textArea: {
    height: 70,
    textAlignVertical: 'top',
    paddingTop: 8,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  col: {
    flex: 1,
  },
  publishBtn: {
    marginTop: 8,
  },
});
