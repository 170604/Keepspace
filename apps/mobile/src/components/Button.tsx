import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
  View,
} from 'react-native';
import { colors, typography, radius, shadows } from '../theme/tokens';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  rounded?: 'full' | 'xl' | 'lg';
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  loading = false,
  disabled = false,
  fullWidth = true,
  rounded = 'full',
  style,
  textStyle,
}: ButtonProps) {
  const getVariantStyles = () => {
    switch (variant) {
      case 'primary':
        return {
          container: styles.primaryContainer,
          text: styles.primaryText,
          spinnerColor: colors.textWhite,
        };
      case 'secondary':
        return {
          container: styles.secondaryContainer,
          text: styles.secondaryText,
          spinnerColor: colors.burgundy,
        };
      case 'outline':
        return {
          container: styles.outlineContainer,
          text: styles.outlineText,
          spinnerColor: colors.textPrimary,
        };
      case 'ghost':
        return {
          container: styles.ghostContainer,
          text: styles.ghostText,
          spinnerColor: colors.burgundy,
        };
      case 'destructive':
        return {
          container: styles.destructiveContainer,
          text: styles.destructiveText,
          spinnerColor: colors.textWhite,
        };
      default:
        return {
          container: styles.primaryContainer,
          text: styles.primaryText,
          spinnerColor: colors.textWhite,
        };
    }
  };

  const getSizeStyles = () => {
    switch (size) {
      case 'sm':
        return { container: styles.sizeSmContainer, text: styles.sizeSmText };
      case 'lg':
        return { container: styles.sizeLgContainer, text: styles.sizeLgText };
      default:
        return { container: styles.sizeMdContainer, text: styles.sizeMdText };
    }
  };

  const v = getVariantStyles();
  const s = getSizeStyles();

  const getBorderRadius = () => {
    if (rounded === 'full') return radius.full;
    if (rounded === 'xl') return radius.xl;
    return radius.lg;
  };

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      disabled={disabled || loading}
      style={[
        styles.baseContainer,
        v.container,
        s.container,
        { borderRadius: getBorderRadius() },
        fullWidth && styles.fullWidth,
        (disabled || loading) && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={v.spinnerColor} />
      ) : (
        <View style={styles.contentRow}>
          {icon && <View style={styles.iconLeft}>{icon}</View>}
          <Text style={[styles.baseText, v.text, s.text, textStyle]}>{title}</Text>
          {iconRight && <View style={styles.iconRight}>{iconRight}</View>}
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  baseContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullWidth: {
    width: '100%',
  },
  disabled: {
    opacity: 0.6,
  },
  baseText: {
    fontWeight: typography.weights.bold,
    textAlign: 'center',
  },
  iconLeft: {
    marginRight: 8,
  },
  iconRight: {
    marginLeft: 8,
  },

  // Variants
  primaryContainer: {
    backgroundColor: colors.burgundy,
    borderWidth: 1,
    borderColor: colors.burgundy,
    ...shadows.sm,
  },
  primaryText: {
    color: colors.textWhite,
  },
  secondaryContainer: {
    backgroundColor: colors.burgundyTint,
    borderWidth: 1,
    borderColor: colors.borderRose,
  },
  secondaryText: {
    color: colors.burgundy,
  },
  outlineContainer: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  outlineText: {
    color: colors.textPrimary,
  },
  ghostContainer: {
    backgroundColor: 'transparent',
    borderWidth: 0,
  },
  ghostText: {
    color: colors.burgundy,
  },
  destructiveContainer: {
    backgroundColor: colors.crimson,
    borderWidth: 1,
    borderColor: colors.crimson,
  },
  destructiveText: {
    color: colors.textWhite,
  },

  // Sizes
  sizeSmContainer: {
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  sizeSmText: {
    fontSize: typography.sizes.xs,
  },
  sizeMdContainer: {
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  sizeMdText: {
    fontSize: typography.sizes.base,
  },
  sizeLgContainer: {
    paddingVertical: 14,
    paddingHorizontal: 24,
  },
  sizeLgText: {
    fontSize: typography.sizes.md,
  },
});
