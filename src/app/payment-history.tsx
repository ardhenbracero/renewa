import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { FadeUp, FadeUpGroup } from "@/components/fade-up";
import { MonthCell } from "@/components/payment-history/month-cell";
import { PersonCard } from "@/components/payment-history/person-card";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import type { ThemeColors } from "@/constants/palette";
import { useTheme } from "@/hooks/use-theme";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import { hapticSelection } from "@/utils/haptics";
import { memberPhotoUri } from "@/utils/member-photos";
import { buildPaymentHistory, type MonthStatus } from "@/utils/payment-history";
import {
  getPaymentYears,
  getPaymentsForYear,
  type PaymentRecord,
} from "@db/memberPayments";
import { getMemberPhotos } from "@db/memberPhotos";
import { getAllSharedMembers } from "@db/members";

const LEGEND: { status: MonthStatus; label: string }[] = [
  { status: "paid", label: "Paid" },
  { status: "unpaid", label: "Missed" },
  { status: "partial", label: "Some plans" },
  { status: "pending", label: "This month" },
  { status: "none", label: "No cycle" },
];

export default function PaymentHistoryScreen() {
  const styles = useThemedStyles(makeStyles);
  const theme = useTheme();
  const router = useRouter();

  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);
  const [records, setRecords] = useState<PaymentRecord[]>([]);
  const [live, setLive] = useState<ReturnType<typeof getAllSharedMembers>>([]);
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const [years, setYears] = useState<number[]>([]);

  const load = useCallback(() => {
    setRecords(getPaymentsForYear(year));
    setLive(getAllSharedMembers());
    setPhotos(getMemberPhotos());
    setYears(getPaymentYears());
  }, [year]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const people = useMemo(
    () =>
      buildPaymentHistory(
        year,
        records,
        live.map((m) => ({
          name: m.name,
          paid: m.paid,
          subscriptionId: m.subscriptionId,
          subscriptionName: m.subscriptionName,
        })),
      ),
    [year, records, live],
  );

  const firstYear = Math.min(thisYear, ...years);
  const canGoBack = year > firstYear;
  const canGoForward = year < thisYear;

  function changeYear(delta: number) {
    hapticSelection();
    setYear((y) => y + delta);
  }

  const paid = records.filter((r) => r.paid).length;
  const missed = records.length - paid;
  const rate = records.length ? Math.round((paid / records.length) * 100) : 0;

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
        <View style={styles.header}>
          <Pressable
            style={({ pressed }) => [
              styles.headerBtn,
              pressed && styles.pressed,
            ]}
            // Opened from the widget on a cold start: nothing to go back to
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace("/")
            }
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Back"
          >
            <Ionicons name="chevron-back" size={24} color={theme.text} />
          </Pressable>
          <ThemedText style={styles.headerTitle}>Payment History</ThemedText>
          <View style={styles.headerBtn} />
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <FadeUpGroup step={90}>
            <View style={styles.yearRow}>
              <Pressable
                style={({ pressed }) => [
                  styles.yearBtn,
                  !canGoBack && styles.disabled,
                  pressed && styles.pressed,
                ]}
                onPress={() => changeYear(-1)}
                disabled={!canGoBack}
                accessibilityRole="button"
                accessibilityLabel="Previous year"
                accessibilityState={{ disabled: !canGoBack }}
              >
                <Ionicons name="chevron-back" size={20} color={theme.text} />
              </Pressable>
              <ThemedText style={styles.year} accessibilityRole="header">
                {year}
              </ThemedText>
              <Pressable
                style={({ pressed }) => [
                  styles.yearBtn,
                  !canGoForward && styles.disabled,
                  pressed && styles.pressed,
                ]}
                onPress={() => changeYear(1)}
                disabled={!canGoForward}
                accessibilityRole="button"
                accessibilityLabel="Next year"
                accessibilityState={{ disabled: !canGoForward }}
              >
                <Ionicons name="chevron-forward" size={20} color={theme.text} />
              </Pressable>
            </View>

            {records.length > 0 ? (
              <View style={styles.summary}>
                <View style={styles.stat}>
                  <ThemedText style={styles.statValue}>{rate}%</ThemedText>
                  <ThemedText style={styles.statLabel}>Paid rate</ThemedText>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.stat}>
                  <ThemedText style={styles.statValue}>{paid}</ThemedText>
                  <ThemedText style={styles.statLabel}>Paid</ThemedText>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.stat}>
                  <ThemedText
                    style={[styles.statValue, missed > 0 && styles.statBad]}
                  >
                    {missed}
                  </ThemedText>
                  <ThemedText style={styles.statLabel}>Missed</ThemedText>
                </View>
              </View>
            ) : (
              people.length > 0 && (
                <View style={styles.hint}>
                  <Ionicons
                    name="information-circle-outline"
                    size={20}
                    color={theme.accentText}
                  />
                  <ThemedText style={styles.hintText}>
                    History builds as you go. Each time you tap Renew or Reset
                    for next cycle, who paid is saved here.
                  </ThemedText>
                </View>
              )
            )}
          </FadeUpGroup>

          {people.length === 0 ? (
            <FadeUp delay={200}>
              <View style={styles.empty}>
                <View style={styles.emptyIcon}>
                  <Ionicons
                    name="people-outline"
                    size={28}
                    color={theme.accentText}
                  />
                </View>
                <ThemedText style={styles.emptyTitle}>
                  {year === thisYear
                    ? "No one to track yet"
                    : `Nothing saved in ${year}`}
                </ThemedText>
                <ThemedText style={styles.emptyText}>
                  Add members in a subscription's Family Sharing to see who paid
                  each month.
                </ThemedText>
              </View>
            </FadeUp>
          ) : (
            <View style={styles.list}>
              {people.map((p, i) => {
                const file = photos[p.key];
                return (
                  <FadeUp key={p.key} delay={i < 5 ? 200 + i * 70 : 0}>
                    <PersonCard
                      person={p}
                      photoUri={file ? memberPhotoUri(file) : undefined}
                      currentMonth={
                        year === thisYear ? new Date().getMonth() : -1
                      }
                    />
                  </FadeUp>
                );
              })}

              <View style={styles.legend}>
                {LEGEND.map((l) => (
                  <View key={l.status} style={styles.legendItem}>
                    <MonthCell status={l.status} />
                    <ThemedText style={styles.legendText}>{l.label}</ThemedText>
                  </View>
                ))}
              </View>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    container: { flex: 1 },
    // Same header as Subscription Details
    header: {
      height: 48,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 20,
    },
    headerBtn: { width: 40, height: 40, justifyContent: "center" },
    headerTitle: { fontSize: 17, fontWeight: "700", color: c.text },
    pressed: { opacity: 0.6 },
    disabled: { opacity: 0.3 },
    content: {
      paddingHorizontal: 20,
      paddingTop: 8,
      paddingBottom: 40,
      gap: 16,
    },

    yearRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 16,
    },
    yearBtn: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: c.surfaceMuted,
      alignItems: "center",
      justifyContent: "center",
    },
    year: {
      fontSize: 22,
      lineHeight: 28,
      fontWeight: "800",
      color: c.text,
      minWidth: 64,
      textAlign: "center",
    },

    summary: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: c.surface,
      borderRadius: 24,
      paddingVertical: 16,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.cardBorder,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: c.shadowOpacity,
      shadowRadius: 12,
      elevation: c.cardElevation,
    },
    stat: { flex: 1, alignItems: "center", gap: 2 },
    statValue: {
      fontSize: 22,
      lineHeight: 28,
      fontWeight: "800",
      color: c.text,
    },
    statBad: { color: c.redText },
    statLabel: { fontSize: 12, lineHeight: 16, color: c.textSecondary },
    statDivider: {
      width: StyleSheet.hairlineWidth,
      height: 32,
      backgroundColor: c.border,
    },

    hint: {
      flexDirection: "row",
      gap: 10,
      padding: 14,
      borderRadius: 16,
      backgroundColor: c.accentSoft,
    },
    hintText: {
      flex: 1,
      fontSize: 13,
      lineHeight: 19,
      color: c.text,
    },

    list: { gap: 12, marginTop: 4 },

    legend: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "center",
      columnGap: 14,
      rowGap: 8,
      marginTop: 8,
    },
    legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
    legendText: { fontSize: 12, lineHeight: 16, color: c.textSecondary },

    empty: {
      alignItems: "center",
      paddingVertical: 40,
      paddingHorizontal: 24,
      gap: 8,
    },
    emptyIcon: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: c.accentSoft,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 4,
    },
    emptyTitle: {
      fontSize: 17,
      lineHeight: 22,
      fontWeight: "700",
      color: c.text,
    },
    emptyText: {
      fontSize: 14,
      lineHeight: 20,
      color: c.textSecondary,
      textAlign: "center",
      maxWidth: 280,
    },
  });
