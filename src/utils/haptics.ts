import * as Haptics from "expo-haptics";

// All haptic feedback goes through here so the feel stays consistent.
// Each call is fire-and-forget: it does nothing (and never throws) when the
// phone has System Haptics turned off.

/** Changing tabs: the light "tick" iOS uses for selection changes. */
export function hapticSelection() {
  Haptics.selectionAsync().catch(() => {});
}

/** A small tap for buttons and toggles (+ button, Paid/Unpaid). */
export function hapticTap() {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

/** Something was completed (Renew, Save). */
export function hapticSuccess() {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
    () => {},
  );
}
