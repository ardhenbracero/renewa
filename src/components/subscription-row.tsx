import { useRouter } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import { ServiceIcon } from "@/components/service-icon";
import { ThemedText } from "@/components/themed-text";
import type { ThemeColors } from "@/constants/palette";
import { Spacing } from "@/constants/theme";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import { cycleLabel, formatCurrency, formatShortDate } from "@/utils/format";
import { getUpcomingRenewalDate } from "@db/dateLogic";
import { Subscription } from "@db/schema";

export function SubscriptionRow({
  subscription,
}: {
  subscription: Subscription;
}) {
  const styles = useThemedStyles(makeStyles);
  const router = useRouter();
  const renewalDate = getUpcomingRenewalDate(subscription);
  const price = formatCurrency(subscription.amount, subscription.currency);

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      onPress={() => router.push(`/subscription-details?id=${subscription.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`${subscription.name}, ${price} ${cycleLabel(
        subscription.billingCycle,
      )}, renews ${formatShortDate(renewalDate)}`}
    >
      <ServiceIcon name={subscription.name} iconSlug={subscription.iconSlug} />
      <View style={styles.meta}>
        <ThemedText type="default" numberOfLines={1}>
          {subscription.name}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {subscription.category} · {formatShortDate(renewalDate)}
        </ThemedText>
      </View>
      <View style={styles.pricing}>
        <ThemedText type="default">{price}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {cycleLabel(subscription.billingCycle)}
        </ThemedText>
      </View>
    </Pressable>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    // Each row is its own card, same look as the Settings cards
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.three,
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
    meta: {
      flex: 1,
      gap: 2,
    },
    pricing: {
      alignItems: "flex-end",
      flexDirection: "row",
      gap: 2,
    },
  });
