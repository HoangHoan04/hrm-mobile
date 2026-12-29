import { t } from "@/features/common";
import { registerPushToken } from "@/services/push/pushToken";
import * as Notifications from "expo-notifications";
import { useRouter, type Href } from "expo-router";
import { useEffect } from "react";
import { Platform } from "react-native";

const SCREEN_BY_TYPE: Record<string, Href> = {
  LEAVE: "/(tabs)/leave",
  OVERTIME: "/more/ot",
  ATTENDANCE: "/(tabs)/checkin",
  PAYSLIP: "/(tabs)/salary",
  CONTRACT: "/more/contracts",
  RECRUITMENT: "/more/interviews",
  PERFORMANCE: "/more/performance",
  ANNOUNCEMENT: "/more/announcements",
};

if (Platform.OS !== "web") {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/** Đăng ký nhận thông báo đẩy và mở đúng màn hình khi người dùng bấm vào thông báo. */
export function usePushNotifications(): void {
  const router = useRouter();

  useEffect(() => {
    if (Platform.OS === "web") return;

    const register = () =>
      registerPushToken(t("notifications.channelName")).catch((error) =>
        console.warn("[Push] register failed:", error?.message),
      );
    const open = (response: Notifications.NotificationResponse | null) => {
      if (!response) return;
      const type = response.notification.request.content.data?.type;
      const screen = SCREEN_BY_TYPE[String(type)];
      Notifications.clearLastNotificationResponse();
      if (screen) router.push(screen);
    };

    void register();
    // Ứng dụng được mở từ thông báo khi đang tắt.
    open(Notifications.getLastNotificationResponse());
    const tapped = Notifications.addNotificationResponseReceivedListener(open);
    const rolled = Notifications.addPushTokenListener(() => void register());
    return () => {
      tapped.remove();
      rolled.remove();
    };
  }, [router]);
}
