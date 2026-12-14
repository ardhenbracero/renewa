import { useState } from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";

import { InitialsAvatar } from "@/components/InitialsAvatar";
import { MonthCell } from "@/components/payment-history/month-cell";
import { ThemedText } from "@/components/themed-text";
import type { ThemeColors } from "@/constants/palette";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import {
  MONTH_NAMES,
  MONTH_SHORT,
  MONTH_TINY,
  type PersonHistory,
} from "@/utils/payment-history";

// Short status under the name: the answer to "does this person always pay?"
function verdict(p: PersonHistory) {
  if (p.recordedCount === 0)
    return { text: "No history yet", tone: "muted" as const };
  if (p.missedMonths.length === 0)
    return { text: "Always paid", tone: "good" as const };
  const n = p.missedMonths.length;
  return {
    text: `${n} ${n === 1 ? "month" : "months"} missed`,
    tone: "bad" as const,
  };
}

export function PersonCard({
  person,
  photoUri,
  currentMonth, // 0-11 to highlight, or -1 when viewing another year
}: {
  person: PersonHistory;
  photoUri?: string;
  currentMonth: number;
}) {
  const styles = useThemedStyles(makeStyles);
  const v = verdict(person);

  // "Jan" needs about 23pt at 11px. Standard iPhones give each month ~26pt;
  // the mini/SE give ~25pt or less, so fall back to "Ja" below the threshold.
  const [columnWidth, setColumnWidth] = useState(0);
  const labels =
    columnWidth === 0 || columnWidth >= 25 ? MONTH_SHORT : MONTH_TINY;
  function onStripLayout(e: LayoutChangeEvent) {
    setColumnWidth(e.nativeEvent.layout.width / 12);
  }

  const missedNames = person.missedMonths.map((m) => MONTH_NAMES[m]).join(", ");
  const a11yLabel = [
    person.name,
    person.plans.join(", "),
    person.recordedCount > 0
      ? `${person.paidCount} of ${person.recordedCount} paid`
      : "No history yet",
    missedNames ? `Missed: ${missedNames}` : "",
  ]
    .filter(Boolean)
    .join(". ");

  return (
    <View style={styles.card} accessible accessibilityLabel={a11yLabel}>
      <View style={styles.topRow}>
        <InitialsAvatar name={person.name} size={44} photoUri={photoUri} />
        <View style={styles.titleBlock}>
          <ThemedText style={styles.name} numberOfLines={1}>
            {person.name}
          </ThemedText>
          <ThemedText style={styles.plans} numberOfLines={1}>
            {person.plans.join(" · ")}
          </ThemedText>
        </View>
        <View style={styles.rightCol}>
          <View
            style={[
              styles.pill,
              v.tone === "good" && styles.pillGood,
              v.tone === "bad" && styles.pillBad,
            ]}
          >
            <ThemedText
              style={[
                styles.pillText,
                v.tone === "good" && styles.pillTextGood,
                v.tone === "bad" && styles.pillTextBad,
              ]}
            >
              {v.text}
            </ThemedText>
          </View>
          {person.recordedCount > 0 && (
            <ThemedText style={styles.count}>
              {person.paidCount} of {person.recordedCount} paid
            </ThemedText>
          )}
        </View>
      </View>

      <View style={styles.strip} onLayout={onStripLayout}>
        {person.months.map((status, i) => (
          <View key={i} style={styles.column}>
            <ThemedText
              style={[styles.letter, i === currentMonth && styles.letterNow]}
              numberOfLines={1}
              // Larger iOS text sizes would push labels into each other
              maxFontSizeMultiplier={1.15}
            >
              {labels[i]}
            </ThemedText>
            <MonthCell status={status} />
          </View>
        ))}
      </View>
    </View>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    card: {
      backgroundColor: c.surface,
      borderRadius: 24,
      padding: 18,
      gap: 16,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.cardBorder,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: c.shadowOpacity,
      shadowRadius: 12,
      elevation: c.cardElevation,
    },
    topRow: { flexDirection: "row", alignItems: "center", gap: 12 },
    titleBlock: { flex: 1, gap: 2 },
    name: { fontSize: 16, lineHeight: 21, fontWeight: "700", color: c.text },
    plans: { fontSize: 13, lineHeight: 18, color: c.textSecondary },
    rightCol: { alignItems: "flex-end", gap: 4 },
    pill: {
      backgroundColor: c.surfaceMuted,
      borderRadius: 20,
      paddingHorizontal: 10,
      paddingVertical: 3,
    },
    pillGood: { backgroundColor: c.greenSoft },
    pillBad: { backgroundColor: c.redSoft },
    pillText: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: "700",
      color: c.textSecondary,
    },
    pillTextGood: { color: c.greenText },
    pillTextBad: { color: c.redText },
    count: { fontSize: 12, lineHeight: 16, color: c.textSecondary },
    strip: { flexDirection: "row", justifyContent: "space-between" },
    // flex: 1 gives each label the full 1/12 width, not just the 22pt dot
    column: { flex: 1, alignItems: "center", gap: 6 },
    letter: {
      fontSize: 11,
      lineHeight: 14,
      fontWeight: "600",
      color: c.textSecondary,
    },
    letterNow: { color: c.accentText, fontWeight: "800" },
  });
