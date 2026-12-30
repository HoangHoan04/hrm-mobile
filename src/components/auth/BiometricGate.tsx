import { Button } from "@/components/ui/button/Button";
import { Colors } from "@/constants/common/Colors";
import {
  authenticateLocally,
  getBiometricEnabled,
} from "@/features/more/biometric";
import { useAuthStore } from "@/store/authStore";
import { useLanguageStore } from "@/store/languageStore";
import { useThemeStore } from "@/store/themeStore";
import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Modal, StyleSheet, Text, View } from "react-native";

/** Rời ứng dụng lâu hơn mức này thì phải mở khóa lại. */
const RELOCK_AFTER_MS = 60_000;

/**
 * Khóa ứng dụng khi người dùng đã bật mở khóa sinh trắc học.
 * Phiên đăng nhập vẫn là token trong kho an toàn của máy, không lưu mật khẩu.
 */
export function BiometricGate() {
  const theme = Colors[useThemeStore((s) => s.theme)];
  const { t } = useLanguageStore();
  const logout = useAuthStore((s) => s.logout);
  // Mở ứng dụng khi còn phiên cũ thì khóa; vừa nhập mật khẩu xong thì không hỏi lại.
  const [locked, setLocked] = useState(
    () => !useAuthStore.getState().justSignedIn,
  );
  // null: chưa đọc xong tùy chọn, che màn hình nhưng chưa hiện nút mở khóa.
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const prompting = useRef(false);
  const leftAt = useRef<number | null>(null);

  const unlock = useCallback(async () => {
    if (prompting.current) return;
    prompting.current = true;
    setMessage(null);
    try {
      const result = await authenticateLocally(
        t("phaseM.security.prompt"),
        t("common.cancel"),
      );
      if (result === "success") setLocked(false);
      else
        setMessage(
          t(
            result === "unavailable"
              ? "phaseM.security.unavailable"
              : "phaseM.security.unlockFailed",
          ),
        );
    } catch {
      setMessage(t("phaseM.security.unlockFailed"));
    } finally {
      prompting.current = false;
    }
  }, [t]);

  useEffect(() => {
    if (!locked) return;
    void getBiometricEnabled().then((isOn) => {
      setEnabled(isOn);
      if (isOn) void unlock();
      else setLocked(false);
    });
  }, [locked, unlock]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      // Hộp thoại sinh trắc học cũng đổi trạng thái ứng dụng, không tính là rời đi.
      if (prompting.current) return;
      if (state === "background") {
        leftAt.current = Date.now();
      } else if (state === "active" && leftAt.current !== null) {
        const away = Date.now() - leftAt.current;
        leftAt.current = null;
        if (away >= RELOCK_AFTER_MS) setLocked(true);
      }
    });
    return () => subscription.remove();
  }, []);

  return (
    <Modal visible={locked} animationType="none" onRequestClose={() => {}}>
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        {enabled ? (
          <>
            <Ionicons name="lock-closed" size={44} color={theme.primary} />
            <Text style={[styles.title, { color: theme.textMain }]}>
              {t("phaseM.security.lockedTitle")}
            </Text>
            {message ? (
              <Text style={[styles.message, { color: theme.textSecondary }]}>
                {message}
              </Text>
            ) : null}
            <View style={styles.actions}>
              <Button
                label={t("phaseM.security.unlockTitle")}
                onPress={() => void unlock()}
              />
              <Button
                variant="outline"
                label={t("phaseM.security.usePassword")}
                onPress={() => void logout()}
              />
            </View>
          </>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 12,
  },
  title: { fontSize: 20, fontWeight: "700" },
  message: { fontSize: 14, textAlign: "center" },
  actions: { alignSelf: "stretch", gap: 12, marginTop: 24 },
});
