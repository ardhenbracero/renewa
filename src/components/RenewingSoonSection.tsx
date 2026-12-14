import { ServiceIcon } from "@/components/service-icon";
import { ThemedText } from "@/components/themed-text";
import type { ThemeColors } from "@/constants/palette";
import { daysUntil } from "@/hooks/use-subscriptions";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import { formatCurrency } from "@/utils/format";
import { getUpcomingRenewalDate } from "@db/dateLogic";
import { router } from "expo-router";

import { FlatList, Pressable, StyleSheet, View } from "react-native";

export function RenewingSoonSection({ renewingSoon }: { renewingSoon: any[] }) {
  const styles = useThemedStyles(makeStyles);

  return (
    <View style={styles.wrapper}>
      <View style={styles.headerRow}>
        <ThemedText style={styles.sectionTitle}>Renewing soon</ThemedText>
        {renewingSoon.length > 0 && (
          <View style={styles.countPill}>
            <ThemedText style={styles.countPillText}>
              {renewingSoon.length} this week
            </ThemedText>
          </View>
        )}
      </View>

      {renewingSoon.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          Nothing renews in the next 7 days.
        </ThemedText>
      ) : (
        <FlatList
          data={renewingSoon}
          keyExtractor={(item) => String(item.id)}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.row}
          // Room for the card shadow, which the horizontal list would clip
          style={styles.list}
          renderItem={({ item }) => {
            const days = daysUntil(getUpcomingRenewalDate(item));
            const isUrgent = days <= 0;
            const dueLabel =
              days <= 0 ? "Today" : days === 1 ? "1 day" : `${days} days`;
            const price = formatCurrency(item.amount, item.currency);

            return (
              <Pressable
                style={({ pressed }) => [
                  styles.card,
                  pressed && styles.pressed,
                ]}
                onPress={() =>
                  router.push(`/subscription-details?id=${item.id}`)
                }
                accessibilityRole="button"
                accessibilityLabel={`${item.name}, ${price}, renews ${
                  isUrgent ? "today" : `in ${dueLabel}`
                }`}
              >
                <View style={styles.titleRow}>
                  <ServiceIcon
                    name={item.name}
                    iconSlug={item.iconSlug}
                    size={36}
                  />
                  <View
                    style={[styles.duePill, isUrgent && styles.duePillUrgent]}
                  >
                    <ThemedText
                      style={[
                        styles.duePillText,
                        isUrgent && styles.duePillTextUrgent,
                      ]}
                    >
                      {dueLabel}
                    </ThemedText>
                  </View>
                </View>

                <View style={styles.info}>
                  <ThemedText style={styles.name} numberOfLines={1}>
                    {item.name}
                  </ThemedText>
                  <ThemedText style={styles.nameCategory} numberOfLines={1}>
                    {item.category}
                  </ThemedText>
                  <ThemedText style={styles.amount} numberOfLines={1}>
                    {price}
                  </ThemedText>
                </View>
              </Pressable>
            );
          }}
        />
      )}
    </View>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    wrapper: { marginBottom: 24 },
    headerRow: {
      flexDirection: "row",
      gap: 12,
      alignItems: "center",
      marginBottom: 12,
    },
    // Same style as "All subscriptions" in index.tsx
    sectionTitle: {
      fontSize: 16,
      lineHeight: 22,
      fontWeight: "700",
      color: c.text,
    },
    list: { marginBottom: -12 },
    row: {
      gap: 12,
      paddingBottom: 12,
    },
    card: {
      width: 140,
      minHeight: 140, // grows with larger text sizes instead of clipping
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.cardBorder,
      backgroundColor: c.surface,
      borderRadius: 24,
      padding: 14,
      gap: 12,
      justifyContent: "space-between",
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: c.shadowOpacity,
      shadowRadius: 10,
      elevation: c.cardElevation,
    },
    pressed: { opacity: 0.7 },
    countPill: {
      backgroundColor: c.accentSoft,
      borderRadius: 30,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    countPillText: {
      color: c.accentText,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: "600",
    },
    info: { gap: 2 },
    name: {
      fontSize: 14,
      lineHeight: 18,
      fontWeight: "700",
      color: c.text,
    },
    nameCategory: {
      fontSize: 12,
      lineHeight: 16,
      color: c.textSecondary,
    },
    amount: {
      fontSize: 14,
      lineHeight: 18,
      fontWeight: "600",
      color: c.text,
      marginTop: 4,
    },
    duePill: {
      alignSelf: "flex-start",
      backgroundColor: c.amberSoft,
      borderWidth: 1,
      borderColor: c.amberBorder,
      borderRadius: 30,
      paddingHorizontal: 8,
      paddingVertical: 2,
    },
    duePillUrgent: {
      backgroundColor: c.redSoft,
      borderColor: c.redBorder,
    },
    duePillText: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: "600",
      color: c.amberText,
    },
    duePillTextUrgent: {
      color: c.redText,
    },
    titleRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
    },
  });
