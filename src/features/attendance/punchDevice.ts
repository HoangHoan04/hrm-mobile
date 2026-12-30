import * as Device from "expo-device";
import * as SecureStore from "expo-secure-store";

const DEVICE_KEY = "PUNCH_DEVICE_ID";

/** Mã riêng của lần cài ứng dụng này, gửi kèm lượt chấm công để biết một điện thoại chấm cho nhiều người. */
export async function getPunchDevice(): Promise<{
  deviceId: string;
  deviceName: string | null;
}> {
  let deviceId = await SecureStore.getItemAsync(DEVICE_KEY);
  if (!deviceId) {
    const part = () => Math.random().toString(36).slice(2, 12);
    deviceId = `${Date.now().toString(36)}-${part()}-${part()}`;
    await SecureStore.setItemAsync(DEVICE_KEY, deviceId);
  }
  return { deviceId, deviceName: Device.modelName };
}
