import { ThemedText } from "@/components/themed-text";
import type { ThemeColors } from "@/constants/palette";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import type { BillingCycle } from "@db/schema";
import { Pressable, StyleSheet, View } from "react-native";

export type { BillingCycle };

// Five fit in one row at 12px ("2 Weeks" rather than "Bi-weekly", which
// would be cut off on smaller iPhones)
const CYCLES: { value: BillingCycle; label: string; a11y?: string }[] = [
  { value: "weekly", label: "Weekly" },
  { value: "biweekly", label: "2 Weeks", a11y: "Every 2 weeks" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
  { value: "custom", label: "Custom" },
];

export function BillingFrequencySection({
  value,
  onChange,
}: {
  value: BillingCycle;
  onChange: (cycle: BillingCycle) => void;
}) {
  const styles = useThemedStyles(makeStyles);

  return (
    <View style={styles.wrapper}>
      <ThemedText style={styles.labelText}>BILLING FREQUENCY</ThemedText>

      <View style={styles.track}>
        {CYCLES.map((c) => {
          const selected = value === c.value;
          return (
            <Pressable
              key={c.value}
              style={[styles.segment, selected && styles.segmentSelected]}
              onPress={() => onChange(c.value)}
              accessibilityRole="button"
              accessibilityLabel={c.a11y ?? c.label}
              accessibilityState={{ selected }}
            >
              <ThemedText
                numberOfLines={1}
                adjustsFontSizeToFit // shrinks a little rather than cutting off
                minimumFontScale={0.85}
                style={[
                  styles.segmentText,
                  selected && styles.segmentTextSelected,
                ]}
              >
                {c.label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    wrapper: { gap: 10 },
    labelText: {
      fontSize: 11,
      fontWeight: "700",
      letterSpacing: 0.5,
      color: c.textTertiary,
    },
    track: {
      flexDirection: "row",
      backgroundColor: c.surfaceMuted,
      borderRadius: 12,
      padding: 4,
      gap: 4,
    },
    segment: {
      flex: 1,
      paddingVertical: 8,
      paddingHorizontal: 2,
      borderRadius: 9,
      alignItems: "center",
    },
    segmentSelected: {
      backgroundColor: c.accent,
      shadowColor: c.accent,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.3,
      shadowRadius: 6,
      elevation: 3,
    },
    segmentText: {
      fontSize: 12,
      fontWeight: "600",
      color: c.textSecondary,
    },
    segmentTextSelected: {
      color: c.onAccent,
    },
  });
