import { TAB_BAR_SPACE } from "@/components/bottom-tab-bar";
import { FadeUp, FadeUpGroup } from "@/components/fade-up";
import { RenewingSoonSection } from "@/components/RenewingSoonSection";
import { ScreenHeader } from "@/components/screen-header";
import { SubscriptionRow } from "@/components/subscription-row";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import type { ThemeColors } from "@/constants/palette";
import { BRAND_GRADIENT, ON_BRAND, onBrand } from "@/constants/palette";
import { Spacing } from "@/constants/theme";
import { usePro } from "@/context/pro-context";
import { useProfile } from "@/context/profile-context";
import { useSubscriptions } from "@/hooks/use-subscriptions";
import { useTheme } from "@/hooks/use-theme";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import { formatCurrency } from "@/utils/format";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback } from "react";
import { FlatList, Pressable, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function VaultScreen() {
  const styles = useThemedStyles(makeStyles);
  const theme = useTheme();
  const router = useRouter();
  const { subscriptions, renewingSoon, monthlyTotal, yearlyTotal, refresh } =
    useSubscriptions();
  const { name } = useProfile();
  const { canAddSubscription } = usePro();
  const hasSubscriptions = subscriptions.length > 0;

  const activeCount = subscriptions.filter((s) => s.status === "active").length;

  const getGreeting = () => {
    const hour = new Date().getHours();

    if (hour >= 5 && hour < 12) return "Good morning";
    if (hour >= 12 && hour < 18) return "Good afternoon";
    return "Good evening";
  };

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <FlatList
          data={subscriptions}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            // Each section is a direct child so FadeUpGroup can stagger them
            <FadeUpGroup step={90}>
              <View style={styles.header}>
                <ScreenHeader
                  title={`${getGreeting()}, ${name || "there"}`}
                  subtitle="Here's what's coming up"
                />
              </View>

              <LinearGradient
                colors={BRAND_GRADIENT}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.summaryCard}
              >
                {/* Decorative background icon */}
                <Ionicons
                  name="reload-outline"
                  size={140}
                  color="#FFFFFF"
                  style={styles.bgIcon}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  pointerEvents="none"
                />
                <View style={styles.activeSub}>
                  <ThemedText type="small" themeColor="onAccent">
                    MONTHLY RECURRING
                  </ThemedText>
                  <View style={styles.activePill}>
                    <View style={styles.activeDot} />
                    <ThemedText type="smallBold" themeColor="onAccent">
                      {activeCount} active
                    </ThemedText>
                  </View>
                </View>
                <ThemedText type="title" style={styles.totalText}>
                  {formatCurrency(monthlyTotal)}{" "}
                  <ThemedText themeColor="onAccent">/ month</ThemedText>
                </ThemedText>
                <View style={styles.divider} />
                <View style={styles.yearlyRow}>
                  <ThemedText type="small" themeColor="onAccent">
                    Estimated yearly outlay
                  </ThemedText>
                  <ThemedText type="smallBold" themeColor="onAccent">
                    {formatCurrency(yearlyTotal)}
                  </ThemedText>
                </View>
              </LinearGradient>

              {hasSubscriptions && (
                <RenewingSoonSection renewingSoon={renewingSoon} />
              )}
              {hasSubscriptions && (
                <ThemedText style={styles.sectionTitle}>
                  All subscriptions
                </ThemedText>
              )}
            </FadeUpGroup>
          }
          renderItem={({ item, index }) => (
            <FadeUp delay={index < 6 ? 400 + index * 70 : 0}>
              <SubscriptionRow subscription={item} />
            </FadeUp>
          )}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          ListEmptyComponent={
            <FadeUp delay={300}>
              <View style={styles.empty}>
                <View style={styles.emptyIcon}>
                  <Ionicons
                    name="receipt-outline"
                    size={28}
                    color={theme.accentText}
                  />
                </View>
                <ThemedText style={styles.emptyTitle}>
                  No subscriptions yet
                </ThemedText>
                <ThemedText
                  type="small"
                  themeColor="textSecondary"
                  style={styles.emptyText}
                >
                  Add the services you pay for to see your monthly total and
                  what renews next.
                </ThemedText>
                <Pressable
                  style={({ pressed }) => [
                    styles.emptyButton,
                    pressed && styles.pressed,
                  ]}
                  onPress={() =>
                    router.push(
                      canAddSubscription()
                        ? "/add-subscription"
                        : "/pro?reason=limit",
                    )
                  }
                  accessibilityRole="button"
                >
                  <Ionicons name="add" size={20} color={theme.onAccent} />
                  <ThemedText type="smallBold" themeColor="onAccent">
                    Add subscription
                  </ThemedText>
                </Pressable>
              </View>
            </FadeUp>
          }
        />
      </SafeAreaView>
    </ThemedView>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    container: { flex: 1 },
    safeArea: { flex: 1 },
    bgIcon: {
      position: "absolute",
      right: -10,
      opacity: 0.12,
      transform: [{ rotate: "-15deg" }],
    },
    listContent: {
      paddingHorizontal: 20, // same side margin as Timeline/Insights/Settings
      paddingBottom: TAB_BAR_SPACE,
    },
    // ScreenHeader brings its own top padding; keep 16px below like other pages
    header: { paddingBottom: Spacing.three },
    summaryCard: {
      borderRadius: Spacing.four,
      padding: Spacing.four,
      gap: Spacing.two,
      marginBottom: Spacing.four,
      overflow: "hidden",
    },
    totalText: {
      fontSize: 36,
      lineHeight: 40,
      fontWeight: "800",
      color: c.onAccent,
    },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: onBrand(0.25), // faint line on the gradient card
      marginVertical: Spacing.two,
    },
    activePill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: "rgba(255,255,255,0.45)", // chip on the gradient
      borderRadius: 20,
      paddingVertical: Spacing.one,
      paddingHorizontal: 10,
    },
    activeDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: ON_BRAND,
    },
    activeSub: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    yearlyRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    // Same style as "Renewing soon" in RenewingSoonSection.tsx
    sectionTitle: {
      fontSize: 16,
      lineHeight: 22,
      fontWeight: "700",
      color: c.text,
      marginBottom: 12,
    },
    // Space between the subscription cards
    separator: { height: 12 },
    empty: {
      alignItems: "center",
      paddingVertical: Spacing.five,
      paddingHorizontal: Spacing.four,
      gap: Spacing.two,
    },
    emptyIcon: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: c.accentSoft,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: Spacing.one,
    },
    emptyTitle: {
      fontSize: 17,
      lineHeight: 22,
      fontWeight: "700",
      color: c.text,
    },
    emptyText: { textAlign: "center", maxWidth: 280 },
    emptyButton: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      minHeight: 44,
      paddingHorizontal: 20,
      borderRadius: 22,
      backgroundColor: c.accent,
      marginTop: Spacing.two,
    },
    pressed: { opacity: 0.7 },
  });
