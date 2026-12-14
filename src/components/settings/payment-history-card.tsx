import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import type { ThemeColors } from "@/constants/palette";
import { useTheme } from "@/hooks/use-theme";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import { hasFamilyData } from "@db/memberPayments";

// Opens Payment History. Hidden until someone shares a plan (or history
// exists), so free users without Family Sharing don't see an empty page.
// Settings re-renders on focus, so this picks up new members.
export function PaymentHistoryCard() {
  const styles = useThemedStyles(makeStyles);
  const theme = useTheme();
  const router = useRouter();

  if (!hasFamilyData()) return null;

  return (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      onPress={() => router.push("/payment-history")}
      accessibilityRole="button"
      accessibilityLabel="Payment history"
      accessibilityHint="Shows who paid each month this year"
    >
      <View style={styles.icon}>
        <Ionicons
          name="calendar-clear-outline"
          size={20}
          color={theme.accentText}
        />
      </View>
      <View style={{ flex: 1 }}>
        <ThemedText style={styles.title}>Payment history</ThemedText>
        <ThemedText style={styles.sub}>
          See which members paid each month
        </ThemedText>
      </View>
      <Ionicons name="chevron-forward" size={18} color={theme.textTertiary} />
    </Pressable>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    card: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      backgroundColor: c.surface,
      borderRadius: 24,
      padding: 18,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.cardBorder,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: c.shadowOpacity,
      shadowRadius: 12,
      elevation: c.cardElevation,
    },
    pressed: { opacity: 0.7 },
    icon: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: c.accentSoft,
      alignItems: "center",
      justifyContent: "center",
    },
    title: { fontSize: 16, lineHeight: 21, fontWeight: "700", color: c.text },
    sub: { fontSize: 13, lineHeight: 18, color: c.textSecondary, marginTop: 1 },
  });
