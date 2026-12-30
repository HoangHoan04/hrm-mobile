import { endpoints } from "@/services/api/endpoints";
import { rootApi } from "@/services/api/rootApi";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

const PUSH_TOKEN_KEY = "EXPO_PUSH_TOKEN";
const quiet = { skipErrorToast: true, timeout: 5000 } as any;

/** Xin quyền, lấy mã nhận thông báo của máy và báo cho máy chủ. */
export async function registerPushToken(channelName: string): Promise<void> {
  const projectId = Constants.expoConfig?.extra?.eas?.projectId;
  // Máy ảo không nhận được thông báo đẩy; chưa có dự án EAS thì không lấy được mã.
  if (Platform.OS === "web" || !Device.isDevice || !projectId) return;

  if (Platform.OS === "android") {
    // Android 13 trở lên chỉ hỏi quyền khi đã có kênh thông báo.
    await Notifications.setNotificationChannelAsync("default", {
      name: channelName,
      importance: Notifications.AndroidImportance.HIGH,
    });
  }

  let { granted } = await Notifications.getPermissionsAsync();
  if (!granted) {
    ({ granted } = await Notifications.requestPermissionsAsync());
  }
  if (!granted) return;

  const { data: token } = await Notifications.getExpoPushTokenAsync({
    projectId,
  });
  await rootApi.post(
    endpoints.notifications.registerDevice,
    {
      token,
      platform: Platform.OS === "ios" ? "IOS" : "ANDROID",
      deviceName: Device.deviceName ?? Device.modelName,
    },
    quiet,
  );
  await AsyncStorage.setItem(PUSH_TOKEN_KEY, token);
}

/** Gọi trước khi đăng xuất, để người dùng sau trên máy này không nhận thông báo của người trước. */
export async function unregisterPushToken(): Promise<void> {
  const token = await AsyncStorage.getItem(PUSH_TOKEN_KEY);
  if (!token) return;
  await AsyncStorage.removeItem(PUSH_TOKEN_KEY);
  // API nhận thân yêu cầu là một chuỗi JSON.
  await rootApi.post(
    endpoints.notifications.unregisterDevice,
    JSON.stringify(token),
    quiet,
  );
}
