import { Ionicons } from "@expo/vector-icons";
import {
  ActionSheetIOS,
  Alert,
  Pressable,
  StyleSheet,
  View,
} from "react-native";

import { InitialsAvatar } from "@/components/InitialsAvatar";
import { ThemedText } from "@/components/themed-text";
import type { ThemeColors } from "@/constants/palette";
import { useProfile } from "@/context/profile-context";
import { useTheme } from "@/hooks/use-theme";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import { formatCurrency } from "@/utils/format";
import { hapticTap } from "@/utils/haptics";
import { computeSplit } from "@/utils/split";
import { photoKey } from "@db/memberPhotos";
import type { Member } from "@db/schema";
import { memberPhotoUri } from "@/utils/member-photos";

function StatusChip({
  paid,
  name,
  onPress,
}: {
  paid: boolean;
  name: string;
  onPress: () => void;
}) {
  const styles = useThemedStyles(makeStyles);
  const theme = useTheme();
  return (
    <Pressable
      style={({ pressed }) => [
        styles.chip,
        paid ? styles.chipPaid : styles.chipUnpaid,
        pressed && styles.pressed,
      ]}
      onPress={() => {
        hapticTap();
        onPress();
      }}
      hitSlop={8} // chip is ~30pt tall; this brings the target past 44pt
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${paid ? "paid" : "unpaid"}`}
      accessibilityHint={paid ? "Marks as unpaid" : "Marks as paid"}
    >
      <ThemedText
        style={[
          styles.chipText,
          paid ? styles.chipTextPaid : styles.chipTextUnpaid,
        ]}
      >
        {paid ? "Paid" : "Unpaid"}
      </ThemedText>
      <Ionicons
        name={paid ? "checkmark" : "time-outline"}
        size={13}
        color={paid ? theme.greenText : theme.amberText}
      />
    </Pressable>
  );
}

export function FamilySharingSection({
  total,
  currency,
  members,
  photos,
  onChoosePhoto,
  onRemovePhoto,
  onAddPress,
  locked = false,
  onTogglePaid,
  onRemove,
  onReset,
  onHistoryPress,
}: {
  total: number;
  currency: string;
  members: Member[];
  photos: Record<string, string>; // name_key -> file (shared by name)
  onChoosePhoto: (name: string) => void;
  onRemovePhoto: (name: string) => void;
  onAddPress: () => void;
  locked?: boolean; // Family Sharing needs Pro
  onTogglePaid: (member: Member) => void;
  onRemove: (id: number) => void;
  onReset: () => void;
  onHistoryPress: () => void;
}) {
  const styles = useThemedStyles(makeStyles);
  const theme = useTheme();
  const { photoUri: myPhotoUri } = useProfile();
  const split = computeSplit(total, members);
  const progress = total > 0 ? Math.min(split.collected / total, 1) : 0;

  function confirmRemove(m: Member) {
    Alert.alert(m.name, "Remove from this split?", [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => onRemove(m.id) },
    ]);
  }

  // Tap an avatar: set or remove the photo for everyone with this name
  function photoOptions(m: Member, hasPhoto: boolean) {
    const options = hasPhoto
      ? ["Cancel", "Choose Photo", "Remove Photo"]
      : ["Cancel", "Choose Photo"];
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title: m.name,
        message: "Shows on every plan this name is part of.",
        options,
        cancelButtonIndex: 0,
        destructiveButtonIndex: hasPhoto ? 2 : undefined,
      },
      (i) => {
        if (i === 1) onChoosePhoto(m.name);
        if (i === 2 && hasPhoto) onRemovePhoto(m.name);
      },
    );
  }

  function confirmReset() {
    Alert.alert(
      "Reset for next cycle?",
      "Everyone except you will be marked as unpaid. Who paid this cycle is saved to Payment History.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Reset", onPress: onReset },
      ],
    );
  }

  return (
    <View style={styles.wrapper}>
      <View style={styles.headerRow}>
        <ThemedText style={styles.label}>FAMILY SHARING</ThemedText>
        {members.length > 0 && (
          <Pressable
            onPress={onAddPress}
            hitSlop={12}
            style={({ pressed }) => pressed && styles.pressed}
            accessibilityRole="button"
          >
            <ThemedText style={styles.addLink}>
              {locked ? "+ Add member (Pro)" : "+ Add member"}
            </ThemedText>
          </Pressable>
        )}
      </View>

      {members.length === 0 ? (
        <View style={styles.card}>
          <ThemedText style={styles.emptyTitle}>
            Sharing this with others?
          </ThemedText>
          <ThemedText style={styles.emptySub}>
            Split the cost and keep track of who has paid you.
          </ThemedText>
          <Pressable
            style={({ pressed }) => [
              styles.emptyButton,
              pressed && styles.pressed,
            ]}
            onPress={onAddPress}
            accessibilityRole="button"
            accessibilityLabel={locked ? "Add member, needs Pro" : "Add member"}
          >
            <Ionicons
              name="person-add-outline"
              size={16}
              color={theme.accentText}
            />
            <ThemedText style={styles.emptyButtonText}>Add member</ThemedText>
            {locked && (
              <View style={styles.proTag}>
                <ThemedText style={styles.proTagText}>PRO</ThemedText>
              </View>
            )}
          </Pressable>
        </View>
      ) : (
        <>
          <View style={styles.card}>
            <View style={styles.summaryTop}>
              <ThemedText style={styles.summaryTitle}>
                Split {split.count} ways
              </ThemedText>
              <ThemedText style={styles.summaryEach}>
                {formatCurrency(split.eachAmount, currency)} each
              </ThemedText>
            </View>

            <View style={styles.track}>
              <View style={[styles.fill, { width: `${progress * 100}%` }]} />
            </View>

            <View style={styles.summaryBottom}>
              <ThemedText style={styles.paidCount}>
                {split.paidCount} of {split.count} paid
              </ThemedText>
              <ThemedText style={styles.collected}>
                {formatCurrency(split.collected, currency)} collected /{" "}
                {formatCurrency(total, currency)}
              </ThemedText>
            </View>
          </View>

          <View style={[styles.card, styles.listCard]}>
            {members.map((m, i) => (
              <Pressable
                key={m.id}
                style={({ pressed }) => [
                  styles.memberRow,
                  i > 0 && styles.memberDivider,
                  pressed && !m.isManager && styles.rowPressed,
                ]}
                onPress={() => !m.isManager && confirmRemove(m)}
                accessibilityHint={
                  m.isManager ? undefined : "Removes from this split"
                }
              >
                {(() => {
                  // Your own photo is set in Settings > Personal Details
                  if (m.isManager) {
                    return (
                      <InitialsAvatar
                        name={m.name}
                        size={44}
                        photoUri={myPhotoUri}
                      />
                    );
                  }
                  const file = photos[photoKey(m.name)];
                  return (
                    <Pressable
                      onPress={() => photoOptions(m, !!file)}
                      hitSlop={4}
                      accessibilityLabel={`Photo for ${m.name}`}
                    >
                      <InitialsAvatar
                        name={m.name}
                        size={44}
                        photoUri={file ? memberPhotoUri(file) : undefined}
                      />
                      {!file && (
                        <View style={styles.cameraBadge}>
                          <Ionicons
                            name="camera"
                            size={10}
                            color={theme.textSecondary}
                          />
                        </View>
                      )}
                    </Pressable>
                  );
                })()}

                <View style={{ flex: 1 }}>
                  <View style={styles.nameRow}>
                    <ThemedText style={styles.memberName} numberOfLines={1}>
                      {m.isManager ? "You" : m.name}
                    </ThemedText>
                    {m.isManager && (
                      <View style={styles.managerTag}>
                        <ThemedText style={styles.managerTagText}>
                          Manager
                        </ThemedText>
                      </View>
                    )}
                  </View>
                  <ThemedText style={styles.share}>
                    {formatCurrency(split.shares[m.id], currency)}
                  </ThemedText>
                </View>

                <StatusChip
                  paid={m.paid}
                  name={m.isManager ? "You" : m.name}
                  onPress={() => onTogglePaid(m)}
                />
              </Pressable>
            ))}
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.card,
              styles.historyRow,
              pressed && styles.rowPressed,
            ]}
            onPress={onHistoryPress}
            accessibilityRole="button"
            accessibilityLabel="Payment history"
            accessibilityHint="Shows who paid each month this year"
          >
            <View style={styles.historyIcon}>
              <Ionicons
                name="calendar-clear-outline"
                size={18}
                color={theme.accentText}
              />
            </View>
            <View style={{ flex: 1 }}>
              <ThemedText style={styles.historyTitle}>
                Payment history
              </ThemedText>
              <ThemedText style={styles.historySub}>
                See who paid each month
              </ThemedText>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={theme.textTertiary}
            />
          </Pressable>

          <Pressable
            onPress={confirmReset}
            hitSlop={8}
            style={({ pressed }) => [
              styles.resetWrap,
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
          >
            <ThemedText style={styles.reset}>Reset for next cycle</ThemedText>
          </Pressable>
        </>
      )}
    </View>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    wrapper: { marginTop: 28, marginHorizontal: 20 },
    headerRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 10,
    },
    // Matches the info labels on the details card
    label: {
      fontSize: 12,
      fontWeight: "700",
      letterSpacing: 0.5,
      color: c.textSecondary,
    },
    pressed: { opacity: 0.6 },
    rowPressed: { backgroundColor: c.surfaceMuted },
    addLink: { fontSize: 13, fontWeight: "700", color: c.accentText },

    card: {
      backgroundColor: c.surface,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.cardBorder,
      padding: 16,
      marginBottom: 12,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: c.shadowOpacity,
      shadowRadius: 12,
      elevation: c.cardElevation,
    },
    listCard: { padding: 0, overflow: "hidden" },

    emptyTitle: { fontSize: 16, fontWeight: "700", color: c.text },
    emptySub: { fontSize: 13, color: c.textSecondary, marginTop: 4 },
    emptyButton: {
      alignSelf: "stretch",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      marginTop: 14,
      backgroundColor: c.accentSoft,
      paddingHorizontal: 14,
      paddingVertical: 9,
      borderRadius: 18,
    },
    proTag: {
      backgroundColor: c.accent,
      borderRadius: 6,
      paddingHorizontal: 6,
      paddingVertical: 2,
    },
    proTagText: { fontSize: 10, fontWeight: "800", color: c.onAccent },
    emptyButtonText: {
      fontSize: 15,
      fontWeight: "700",
      color: c.accentText,
    },

    summaryTop: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    summaryTitle: { fontSize: 17, fontWeight: "800", color: c.text },
    summaryEach: { fontSize: 13, color: c.textSecondary },
    track: {
      height: 6,
      borderRadius: 3,
      backgroundColor: c.border,
      marginTop: 14,
      overflow: "hidden",
    },
    fill: { height: 6, borderRadius: 3, backgroundColor: c.accent },
    summaryBottom: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginTop: 10,
    },
    paidCount: { fontSize: 12, fontWeight: "700", color: c.accentText },
    collected: { fontSize: 12, color: c.textSecondary },

    // Small camera hint on avatars without a photo
    cameraBadge: {
      position: "absolute",
      right: -2,
      bottom: -2,
      width: 18,
      height: 18,
      borderRadius: 9,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: "center",
      justifyContent: "center",
    },
    memberRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: 14,
    },
    memberDivider: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: c.divider,
    },
    nameRow: { flexDirection: "row", alignItems: "center", gap: 8 },
    memberName: {
      flexShrink: 1,
      fontSize: 15,
      fontWeight: "700",
      color: c.text,
    },
    managerTag: {
      backgroundColor: c.accentSoft,
      paddingHorizontal: 7,
      paddingVertical: 2,
      borderRadius: 8,
    },
    managerTagText: { fontSize: 10, fontWeight: "700", color: c.accentText },
    share: { fontSize: 13, color: c.textSecondary, marginTop: 2 },

    chip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 16,
      borderWidth: 1,
    },
    chipPaid: { backgroundColor: c.greenSoft, borderColor: c.greenBorder },
    chipUnpaid: { backgroundColor: c.amberSoft, borderColor: c.amberBorder },
    chipText: { fontSize: 12, fontWeight: "700" },
    chipTextPaid: { color: c.greenText },
    chipTextUnpaid: { color: c.amberText },

    historyRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingVertical: 14,
    },
    historyIcon: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: c.accentSoft,
      alignItems: "center",
      justifyContent: "center",
    },
    historyTitle: { fontSize: 15, fontWeight: "700", color: c.text },
    historySub: { fontSize: 13, color: c.textSecondary, marginTop: 1 },
    resetWrap: { alignSelf: "center", marginTop: 2, paddingVertical: 10 },
    reset: {
      fontSize: 13,
      color: c.textSecondary,
      textDecorationLine: "underline",
    },
  });
