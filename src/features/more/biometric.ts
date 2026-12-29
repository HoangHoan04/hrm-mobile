import AsyncStorage from "@react-native-async-storage/async-storage";
import * as LocalAuthentication from "expo-local-authentication";

const BIOMETRIC_ENABLED_KEY = "BIOMETRIC_UNLOCK_ENABLED";
/** Bản cũ tự bật tùy chọn này khi đăng nhập, nên giá trị cũ không phải do người dùng chọn. */
const OPT_IN_KEY = "BIOMETRIC_UNLOCK_OPT_IN";

export type LocalAuthResult = "success" | "failed" | "unavailable";

export async function getBiometricEnabled(): Promise<boolean> {
  const value = await AsyncStorage.getItem(OPT_IN_KEY);
  return value === "true";
}

export async function setBiometricEnabled(enabled: boolean): Promise<void> {
  await AsyncStorage.setItem(OPT_IN_KEY, enabled ? "true" : "false");
  await AsyncStorage.removeItem(BIOMETRIC_ENABLED_KEY);
}

/** Hỏi vân tay hoặc khuôn mặt; sai nhiều lần thì hệ điều hành cho dùng mã khóa máy. */
export async function authenticateLocally(
  promptMessage: string,
  cancelLabel: string,
): Promise<LocalAuthResult> {
  const [hasHardware, enrolled] = await Promise.all([
    LocalAuthentication.hasHardwareAsync(),
    LocalAuthentication.isEnrolledAsync(),
  ]);
  if (!hasHardware || !enrolled) return "unavailable";

  const result = await LocalAuthentication.authenticateAsync({
    promptMessage,
    cancelLabel,
  });
  return result.success ? "success" : "failed";
}
