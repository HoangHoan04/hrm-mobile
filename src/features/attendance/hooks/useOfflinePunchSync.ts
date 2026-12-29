import {
  flushPendingPunches,
  usePendingPunches,
} from "@/features/attendance/offlinePunches";
import { useAuthStore } from "@/store/authStore";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { AppState } from "react-native";

const RETRY_INTERVAL_MS = 30_000;

/** Tự gửi các lượt chấm công còn chờ khi mở ứng dụng, quay lại ứng dụng và mỗi 30 giây. */
export function useOfflinePunchSync(): void {
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.username as string | undefined);
  const hasPending = usePendingPunches((s) =>
    s.items.some((x) => x.userId === userId),
  );

  useEffect(() => {
    if (!userId) return;
    const flush = () =>
      void flushPendingPunches(userId)
        .then((changed) => {
          if (changed) {
            void queryClient.invalidateQueries({ queryKey: ["attendance"] });
          }
        })
        .catch(() => undefined);

    flush();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") flush();
    });
    const timer = hasPending ? setInterval(flush, RETRY_INTERVAL_MS) : null;
    return () => {
      subscription.remove();
      if (timer) clearInterval(timer);
    };
  }, [userId, hasPending, queryClient]);
}
