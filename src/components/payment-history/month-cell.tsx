import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { StyleSheet, View } from "react-native";

import type { ThemeColors } from "@/constants/palette";
import { useTheme } from "@/hooks/use-theme";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import type { MonthStatus } from "@/utils/payment-history";

export const CELL_SIZE = 22;

type IconName = ComponentProps<typeof Ionicons>["name"];

// Each status has its own icon as well as its own color, so the grid can be
// read without telling colors apart.
const ICONS: Record<Exclude<MonthStatus, "none">, IconName> = {
  paid: "checkmark",
  unpaid: "close",
  partial: "remove",
  pending: "time-outline",
};

export function MonthCell({ status }: { status: MonthStatus }) {
  const styles = useThemedStyles(makeStyles);
  const theme = useTheme();

  if (status === "none") {
    return (
      <View style={styles.box}>
        <View style={styles.emptyDot} />
      </View>
    );
  }

  const color = {
    paid: theme.surface,
    unpaid: theme.redText,
    partial: theme.amberText,
    pending: theme.amberText,
  }[status];

  return (
    <View style={[styles.box, styles.circle, styles[status]]}>
      <Ionicons name={ICONS[status]} size={13} color={color} />
    </View>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    box: {
      width: CELL_SIZE,
      height: CELL_SIZE,
      alignItems: "center",
      justifyContent: "center",
    },
    circle: { borderRadius: CELL_SIZE / 2 },
    // accentText (not the lime accent) so the dot passes 3:1 on white cards
    paid: { backgroundColor: c.accentText },
    unpaid: {
      backgroundColor: c.redSoft,
      borderWidth: 1,
      borderColor: c.redBorder,
    },
    partial: {
      backgroundColor: c.amberSoft,
      borderWidth: 1,
      borderColor: c.amberBorder,
    },
    // This month, not saved yet: outline only, so it reads as "in progress"
    pending: { borderWidth: 1.5, borderColor: c.amberText },
    emptyDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: c.border,
    },
  });
