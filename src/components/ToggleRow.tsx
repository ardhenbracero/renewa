import { ThemedText } from "@/components/themed-text";
import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { StyleSheet, Switch, View } from "react-native";

import type { ThemeColors } from "@/constants/palette";
import { useTheme } from "@/hooks/use-theme";
import { useThemedStyles } from "@/hooks/use-themed-styles";

export function ToggleRow({
  icon,
  label,
  subtitle,
  value,
  onValueChange,
  disabled = false,
}: {
  icon: ComponentProps<typeof Ionicons>["name"];
  label: string;
  subtitle?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  const styles = useThemedStyles(makeStyles);
  const theme = useTheme();

  return (
    <View style={[styles.row, disabled && styles.disabled]}>
      <View style={styles.badge}>
        <Ionicons name={icon} size={16} color={theme.accentText} />
      </View>

      <View style={{ flex: 1 }}>
        <ThemedText style={styles.label}>{label}</ThemedText>
        {subtitle && (
          <ThemedText style={styles.subtitle}>{subtitle}</ThemedText>
        )}
      </View>

      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ false: theme.border, true: theme.accent }}
        thumbColor={theme.onAccent}
        ios_backgroundColor={theme.border}
      />
    </View>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center", gap: 12 },
    disabled: { opacity: 0.45 },
    badge: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: c.accentSoft,
      justifyContent: "center",
      alignItems: "center",
    },
    label: { fontSize: 14, fontWeight: "600", color: c.text },
    subtitle: { fontSize: 12, color: c.textTertiary, marginTop: 1 },
  });
