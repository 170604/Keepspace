import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '../theme/tokens';

interface KeepSpaceLogoProps {
  size?: number;
  color?: string;
  badgeSize?: number;
  showBadge?: boolean;
  style?: ViewStyle;
}

/**
 * KeepSpace Brand Isometric Cube Logo
 * Faithful mobile representation of the web 3D isometric storage cube logo.
 */
export function KeepSpaceLogo({
  size = 28,
  color = colors.burgundy,
  badgeSize,
  showBadge = false,
  style,
}: KeepSpaceLogoProps) {
  const icon = <Ionicons name="cube" size={size} color={color} />;

  if (!showBadge) {
    return <View style={style}>{icon}</View>;
  }

  const calculatedBadge = badgeSize || size * 1.7;

  return (
    <View
      style={[
        styles.badge,
        {
          width: calculatedBadge,
          height: calculatedBadge,
          borderRadius: Math.round(calculatedBadge * 0.32),
        },
        style,
      ]}
    >
      {icon}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    backgroundColor: colors.burgundyTint,
    borderWidth: 1,
    borderColor: colors.borderRose,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
});
