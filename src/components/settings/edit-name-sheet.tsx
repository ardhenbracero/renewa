import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
    ActionSheetIOS,
    Image,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    StyleSheet,
    TextInput,
    View,
} from "react-native";

import { ThemedText } from "@/components/themed-text";
import type { ThemeColors } from "@/constants/palette";
import { useAppTheme } from "@/context/theme-context";
import { useTheme } from "@/hooks/use-theme";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import { getInitials } from "@/utils/initials";

export function EditNameSheet({
  visible,
  currentName,
  onClose,
  onSave,
  photoUri,
  onChoosePhoto,
  onRemovePhoto,
}: {
  visible: boolean;
  currentName: string;
  onClose: () => void;
  onSave: (name: string) => void;
  photoUri?: string;
  onChoosePhoto: () => void;
  onRemovePhoto: () => void;
}) {
  const theme = useTheme();
  const { scheme } = useAppTheme();
  const styles = useThemedStyles(makeStyles);
  const [name, setName] = useState(currentName);

  useEffect(() => {
    if (visible) setName(currentName);
  }, [visible, currentName]);

  const canSave = name.trim().length > 0;

  function submit() {
    if (canSave) onSave(name);
  }

  // Your photo is saved right away (not with Save), like member photos
  function photoOptions() {
    const options = photoUri
      ? ["Cancel", "Choose Photo", "Remove Photo"]
      : ["Cancel", "Choose Photo"];
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title: "Your photo",
        message: "Also shows as you in Family Sharing.",
        options,
        cancelButtonIndex: 0,
        destructiveButtonIndex: photoUri ? 2 : undefined,
      },
      (i) => {
        if (i === 1) onChoosePhoto();
        if (i === 2 && photoUri) onRemovePhoto();
      },
    );
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable style={styles.backdrop} onPress={onClose} />

        <View style={styles.sheet}>
          <View style={styles.handle} />
          <ThemedText style={styles.title}>Personal details</ThemedText>
          <ThemedText style={styles.sub}>
            Used for your greeting and as you in Family Sharing. Stays on
            this phone.
          </ThemedText>

          <Pressable
            style={({ pressed }) => [
              styles.photoWrap,
              pressed && styles.pressed,
            ]}
            onPress={photoOptions}
            accessibilityRole="button"
            accessibilityLabel={photoUri ? "Change your photo" : "Add your photo"}
          >
            {photoUri ? (
              <Image source={{ uri: photoUri }} style={styles.photo} />
            ) : (
              <View style={[styles.photo, styles.avatar]}>
                <ThemedText style={styles.avatarText}>
                  {getInitials(name) || "?"}
                </ThemedText>
              </View>
            )}
            <View style={styles.cameraBadge}>
              <Ionicons name="camera" size={13} color={theme.onAccent} />
            </View>
          </Pressable>
          <ThemedText style={styles.photoLabel}>
            {photoUri ? "Change photo" : "Add photo"}
          </ThemedText>

          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Your first name"
              placeholderTextColor={theme.textTertiary}
              keyboardAppearance={scheme}
              autoFocus
              autoCapitalize="words"
              autoCorrect={false}
              maxLength={30}
              returnKeyType="done"
              onSubmitEditing={submit}
            />
          </View>

          <Pressable
            style={[styles.button, !canSave && styles.buttonDisabled]}
            disabled={!canSave}
            onPress={submit}
          >
            <ThemedText style={styles.buttonText}>Save</ThemedText>
          </Pressable>

          <Pressable onPress={onClose} hitSlop={8} style={styles.cancelWrap}>
            <ThemedText style={styles.cancel}>Cancel</ThemedText>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    root: { flex: 1, justifyContent: "flex-end" },
    backdrop: { ...StyleSheet.absoluteFill, backgroundColor: c.overlay },
    sheet: {
      backgroundColor: c.surface,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      paddingHorizontal: 20,
      paddingTop: 10,
      paddingBottom: 28,
    },
    handle: {
      alignSelf: "center",
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: c.border,
      marginBottom: 14,
    },
    title: { fontSize: 20, fontWeight: "800", color: c.text },
    sub: { fontSize: 13, color: c.textSecondary, marginTop: 4 },
    inputRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      marginTop: 16,
      backgroundColor: c.surfaceMuted,
      borderRadius: 16,
      paddingHorizontal: 14,
      height: 56,
    },
    photoWrap: { alignSelf: "center", marginTop: 18 },
    pressed: { opacity: 0.7 },
    photo: { width: 76, height: 76, borderRadius: 38 },
    avatar: {
      backgroundColor: c.accent,
      alignItems: "center",
      justifyContent: "center",
    },
    avatarText: { fontSize: 24, fontWeight: "800", color: c.onAccent },
    cameraBadge: {
      position: "absolute",
      right: -2,
      bottom: -2,
      width: 26,
      height: 26,
      borderRadius: 13,
      backgroundColor: c.accent,
      borderWidth: 2,
      borderColor: c.surface,
      alignItems: "center",
      justifyContent: "center",
    },
    photoLabel: {
      alignSelf: "center",
      marginTop: 8,
      fontSize: 13,
      fontWeight: "600",
      color: c.accentText,
    },
    input: {
      flex: 1,
      fontSize: 16,
      fontWeight: "600",
      color: c.text,
      padding: 0,
    },
    button: {
      marginTop: 18,
      height: 54,
      borderRadius: 27,
      backgroundColor: c.accent,
      alignItems: "center",
      justifyContent: "center",
    },
    buttonDisabled: { opacity: 0.45 },
    buttonText: { color: c.onAccent, fontSize: 16, fontWeight: "700" },
    cancelWrap: { alignSelf: "center", marginTop: 14 },
    cancel: { fontSize: 14, color: c.textSecondary },
  });
