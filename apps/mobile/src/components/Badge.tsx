import React from 'react';
import { StyleSheet, Text, View, ViewStyle, TextStyle } from 'react-native';
import { colors, typography, radius } from '../theme/tokens';

export type BadgeVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'success'
  | 'warning'
  | 'error'
  | 'info'
  | 'glass'
  | 'cream';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  icon?: React.ReactNode;
  size?: 'sm' | 'md';
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export function Badge({
  label,
  variant = 'secondary',
  icon,
  size = 'md',
  style,
  textStyle,
}: BadgeProps) {
  const getVariantStyles = () => {
    switch (variant) {
      case 'primary':
        return {
          container: { backgroundColor: colors.burgundy, borderColor: colors.burgundy },
          text: { color: colors.textWhite },
        };
      case 'secondary':
        return {
          container: { backgroundColor: colors.burgundyTint, borderColor: colors.borderRose },
          text: { color: colors.burgundy },
        };
      case 'cream':
        return {
          container: { backgroundColor: colors.cream, borderColor: '#F5DEB3' },
          text: { color: colors.burgundy },
        };
      case 'glass':
        return {
          container: {
            backgroundColor: 'rgba(255, 255, 255, 0.95)',
            borderColor: 'rgba(255, 255, 255, 0.8)',
          },
          text: { color: colors.textPrimary },
        };
      case 'outline':
        return {
          container: { backgroundColor: colors.surface, borderColor: colors.border },
          text: { color: colors.textSecondary },
        };
      case 'success':
        return {
          container: { backgroundColor: colors.successBg, borderColor: colors.successBorder },
          text: { color: colors.successText },
        };
      case 'warning':
        return {
          container: { backgroundColor: colors.warningBg, borderColor: colors.warningBorder },
          text: { color: colors.warningText },
        };
      case 'error':
        return {
          container: { backgroundColor: colors.errorBg, borderColor: colors.errorBorder },
          text: { color: colors.errorText },
        };
      case 'info':
        return {
          container: { backgroundColor: colors.infoBg, borderColor: colors.infoBorder },
          text: { color: colors.infoText },
        };
      default:
        return {
          container: { backgroundColor: colors.burgundyTint, borderColor: colors.borderRose },
          text: { color: colors.burgundy },
        };
    }
  };

  const v = getVariantStyles();
  const isSm = size === 'sm';

  return (
    <View
      style={[
        styles.base,
        isSm ? styles.sizeSm : styles.sizeMd,
        v.container,
        style,
      ]}
    >
      {icon && <View style={styles.iconContainer}>{icon}</View>}
      <Text
        style={[
          styles.text,
          isSm ? styles.textSm : styles.textMd,
          v.text,
          textStyle,
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: radius.full,
    borderWidth: 1,
  },
  sizeSm: {
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  sizeMd: {
    paddingHorizontal: 10,
    paddingVertical: 3.5,
  },
  iconContainer: {
    marginRight: 4,
  },
  text: {
    fontWeight: typography.weights.bold,
    textTransform: 'none',
  },
  textSm: {
    fontSize: typography.sizes['2xs'],
  },
  textMd: {
    fontSize: typography.sizes.xs,
  },
});
