import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { profileService } from '../../src/services/profileService';
import { useAuth } from '../../src/context/AuthContext';
import { colors, typography, radius, shadows } from '../../src/theme/tokens';
import { Button } from '../../src/components/Button';
import { Input } from '../../src/components/Input';

const ID_TYPES = [
  { label: 'Aadhaar Card', value: 'aadhaar' },
  { label: 'PAN Card', value: 'pan' },
  { label: 'Driving License', value: 'driving_license' },
  { label: 'Passport', value: 'passport' },
];

export default function HostOnboardingScreen() {
  const router = useRouter();
  const { user, refreshProfile } = useAuth();

  const [idType, setIdType] = useState('aadhaar');
  const [idNumber, setIdNumber] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = async () => {
    if (!idNumber.trim()) {
      Alert.alert('Required', 'Please enter your government document identification number.');
      return;
    }

    if (!user) {
      Alert.alert('Sign In', 'Please sign in to complete host verification.');
      return;
    }

    setSubmitting(true);
    const res = await profileService.submitHostKYC(user.id, idType, idNumber.trim());
    setSubmitting(false);

    if (res.success) {
      await refreshProfile();
      setIsSuccess(true);
    } else {
      Alert.alert('Submission Error', res.error || 'Failed to submit verification request.');
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View style={styles.iconCircle}>
          <Ionicons name="shield-checkmark" size={32} color={colors.burgundy} />
        </View>
        <Text style={styles.title}>Host Identity Verification</Text>
        <Text style={styles.subtitle}>
          KeepSpace requires government ID verification for all hosts before spaces can be listed or rented.
        </Text>
      </View>

      {isSuccess ? (
        <View style={styles.successCard}>
          <Ionicons name="checkmark-circle" size={48} color={colors.success} />
          <Text style={styles.successTitle}>KYC Submitted for Review</Text>
          <Text style={styles.successDesc}>
            Our compliance team will review your identification within 24 hours. Once verified, you can publish storage spaces.
          </Text>
          <Button
            title="Return to Host Hub"
            onPress={() => router.replace('/(tabs)/host')}
            variant="primary"
            size="md"
            rounded="full"
            style={styles.doneBtn}
          />
        </View>
      ) : (
        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>Government Identification Document</Text>

          <Text style={styles.label}>Select Document Type</Text>
          <View style={styles.idTypesGrid}>
            {ID_TYPES.map((type) => (
              <TouchableOpacity
                key={type.value}
                style={[
                  styles.idTypeButton,
                  idType === type.value && styles.idTypeButtonActive,
                ]}
                onPress={() => setIdType(type.value)}
              >
                <Text
                  style={[
                    styles.idTypeButtonText,
                    idType === type.value && styles.idTypeButtonTextActive,
                  ]}
                >
                  {type.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Input
            label={`${idType.toUpperCase()} Number`}
            placeholder={
              idType === 'aadhaar'
                ? 'XXXX XXXX XXXX'
                : idType === 'pan'
                ? 'ABCDE1234F'
                : 'Enter document number'
            }
            value={idNumber}
            onChangeText={setIdNumber}
            autoCapitalize="characters"
            icon={<Ionicons name="card-outline" size={18} color={colors.textLight} />}
          />

          {/* Compliance Info Banner */}
          <View style={styles.infoBanner}>
            <Ionicons name="information-circle-outline" size={18} color={colors.infoText} />
            <Text style={styles.infoBannerText}>
              Your information is encrypted and securely processed under Indian digital data protection standards.
            </Text>
          </View>

          <Button
            title="Submit for Verification"
            onPress={handleSubmit}
            loading={submitting}
            variant="primary"
            size="lg"
            rounded="full"
            iconRight={<Ionicons name="arrow-forward" size={18} color="#ffffff" />}
            style={styles.submitBtn}
          />
        </View>
      )}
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
    alignItems: 'center',
    marginBottom: 8,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: colors.burgundyTint,
    borderWidth: 1,
    borderColor: colors.borderRose,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    ...shadows.xs,
  },
  title: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.black,
    color: colors.textPrimary,
    letterSpacing: -0.4,
    marginBottom: 4,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 12,
  },
  formCard: {
    backgroundColor: colors.surface,
    padding: 20,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderRose,
    ...shadows.card,
  },
  sectionTitle: {
    fontSize: typography.sizes.base,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: 14,
  },
  label: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.textSecondary,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  idTypesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  idTypeButton: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radius.lg,
    alignItems: 'center',
  },
  idTypeButtonActive: {
    backgroundColor: colors.burgundyTint,
    borderColor: colors.burgundy,
    borderWidth: 1.5,
  },
  idTypeButtonText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: colors.textSecondary,
  },
  idTypeButtonTextActive: {
    color: colors.burgundy,
    fontWeight: typography.weights.bold,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.infoBg,
    padding: 12,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.infoBorder,
    marginBottom: 18,
  },
  infoBannerText: {
    flex: 1,
    fontSize: typography.sizes['2xs'],
    color: colors.infoText,
    lineHeight: 16,
  },
  submitBtn: {
    marginTop: 4,
  },
  successCard: {
    backgroundColor: colors.surface,
    padding: 28,
    borderRadius: radius.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.successBorder,
    ...shadows.card,
  },
  successTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginTop: 12,
    marginBottom: 6,
  },
  successDesc: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  doneBtn: {
    width: '100%',
  },
});
