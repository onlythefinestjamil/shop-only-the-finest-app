/**
 * Button — clean premium button for the Only The Finest app.
 * Variants: primary (white), secondary (outline), ghost, danger.
 */

import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../lib/theme';
import { useReducedMotion } from '../lib/useReducedMotion';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export interface ButtonProps {
  label: string;
  onPress?: () => void;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  fullWidth?: boolean;
}

export function Button({
  label,
  onPress,
  icon,
  variant = 'primary',
  disabled = false,
  loading = false,
  style,
  fullWidth = true,
}: ButtonProps) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const s = styles(theme, variant, reduced);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={() => {
        if (disabled || loading) return;
        onPress?.();
      }}
      style={({ pressed }) => [
        s.base,
        fullWidth && { alignSelf: 'stretch' as const },
        pressed && s.pressed,
        disabled && s.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={s.iconColor.color} />
      ) : (
        <View style={s.inner}>
          {icon && <Ionicons name={icon} size={18} color={s.iconColor.color} />}
          <Text style={s.label}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

export default Button;

const styles = (t: ReturnType<typeof useTheme>, variant: ButtonVariant, reduced: boolean) => {
  const isPrimary = variant === 'primary';
  const isDanger = variant === 'danger';
  const isSecondary = variant === 'secondary';
  const isGhost = variant === 'ghost';

  const bgColor = isPrimary ? t.primary : isDanger ? t.error : 'transparent';
  const textColor = isPrimary ? (t.mode === 'dark' ? t.abyss : t.void) : isDanger ? '#ffffff' : t.text;
  const borderColor = isSecondary ? t.text : isGhost ? t.border : 'transparent';

  return StyleSheet.create({
    base: {
      backgroundColor: bgColor,
      borderColor,
      borderWidth: isSecondary ? 1 : 0,
      borderRadius: t.buttonRadius,
      paddingVertical: 15,
      paddingHorizontal: 20,
      opacity: 1,
    },
    pressed: reduced ? { opacity: 0.85 } : { opacity: 0.85, transform: [{ scale: 0.98 }] },
    disabled: {
      opacity: 0.4,
    },
    inner: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    label: {
      color: textColor,
      fontSize: 15,
      fontWeight: '700',
      letterSpacing: 0.3,
      flexShrink: 1,
      textAlign: 'center',
    },
    iconColor: {
      color: textColor,
    },
  });
};
