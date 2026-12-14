import { Ionicons } from "@expo/vector-icons";
import { useRef, type ComponentRef } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import type { ConfettiOrigin } from "@/components/confetti";
import { ThemedText } from "@/components/themed-text";
import type { ThemeColors } from "@/constants/palette";
import { useTheme } from "@/hooks/use-theme";
import { useThemedStyles } from "@/hooks/use-themed-styles";

// Fill for the "Renewed" state: the deepest gradient green, a step darker than
// the lime Renew button, and still readable under the dark onAccent text.
const SUCCESS = "#7ACC4A";

export function RenewButton({
  nextDateLabel,
  renewed,
  onPress,
}: {
  nextDateLabel: string;
  renewed: boolean;
  // Receives the button's center on screen, used as the confetti origin
  onPress: (origin: ConfettiOrigin) => void;
}) {
  const styles = useThemedStyles(makeStyles);
  const theme = useTheme();
  const buttonRef = useRef<ComponentRef<typeof View>>(null);

  function handlePress() {
    buttonRef.current?.measureInWindow((x, y, width, height) =>
      onPress({ x: x + width / 2, y: y + height / 2 }),
    );
  }

  return (
    <View style={styles.wrapper}>
      <Pressable
        ref={buttonRef}
        style={({ pressed }) => [
          styles.button,
          renewed && styles.buttonSuccess,
          pressed && styles.pressed,
        ]}
        onPress={handlePress}
        disabled={renewed}
        accessibilityRole="button"
        accessibilityLabel={renewed ? "Renewed" : "Renew"}
        accessibilityHint={
          renewed ? undefined : `Moves next renewal to ${nextDateLabel}`
        }
        accessibilityState={{ disabled: renewed }}
      >
        <Ionicons
          name={renewed ? "checkmark-circle" : "refresh"}
          size={20}
          color={theme.onAccent}
        />
        <ThemedText style={styles.label}>
          {renewed ? "Renewed" : "Renew"}
        </ThemedText>
      </Pressable>

      <ThemedText style={styles.helper}>
        {renewed ? (
          "Next renewal updated"
        ) : (
          <>
            Moves next renewal to{" "}
            <ThemedText style={styles.helperDate}>{nextDateLabel}</ThemedText>
          </>
        )}
      </ThemedText>
    </View>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    wrapper: {
      marginTop: 20,
      marginHorizontal: 20,
      alignItems: "center",
      gap: 10,
    },
    button: {
      alignSelf: "stretch",
      height: 56,
      borderRadius: 28,
      backgroundColor: c.accent,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      shadowColor: c.accent,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.3,
      shadowRadius: 12,
      elevation: 4,
    },
    buttonSuccess: { backgroundColor: SUCCESS, shadowColor: SUCCESS },
    pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
    label: { color: c.onAccent, fontSize: 16, fontWeight: "700" },
    helper: { fontSize: 13, color: c.textSecondary },
    helperDate: { fontSize: 13, fontWeight: "700", color: c.text },
  });
