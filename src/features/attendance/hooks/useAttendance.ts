import { showAlert, showConfirm } from "@/components/ui/confirm";
import {
  applyPending,
  offlineToday,
  queuePunch,
  rememberToday,
  usePendingPunches,
  type PunchAction,
} from "@/features/attendance/offlinePunches";
import { getPunchDevice } from "@/features/attendance/punchDevice";
import { MobileMonthDto, MobileTodayDto } from "@/features/attendance/types";
import { getApiErrorMessage, isNetworkError, t } from "@/features/common";
import {
  showToastError,
  showToastInfo,
  showToastSuccess,
} from "@/helper/ToastEventEmitter";
import { rootApi } from "@/services";
import { endpoints } from "@/services/api/endpoints";
import { useAuthStore } from "@/store/authStore";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Location from "expo-location";
import { useCallback, useMemo, useState } from "react";
import { Linking, Platform } from "react-native";

export async function ensureLocationPermission(): Promise<boolean> {
  const current = await Location.getForegroundPermissionsAsync();
  let status = current.status;

  if (status !== Location.PermissionStatus.GRANTED) {
    const requested = await Location.requestForegroundPermissionsAsync();
    status = requested.status;
  }

  return status === Location.PermissionStatus.GRANTED;
}

async function getPunchCoordinates() {
  const services = await Location.hasServicesEnabledAsync();
  if (!services) {
    throw new Error(t("attendance.gpsDisabled"));
  }

  const granted = await ensureLocationPermission();
  if (!granted) {
    throw new Error(t("attendance.locationPermissionRequired"));
  }

  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.High,
  });

  return {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    accuracyMeters: position.coords.accuracy,
    isMocked: position.mocked ?? false,
    ...(await getPunchDevice()),
  };
}

function isLocationSetupError(message: string): boolean {
  const gps = t("attendance.gpsDisabled");
  const permission = t("attendance.locationPermissionRequired");
  const lower = message.toLowerCase();
  return (
    message === gps ||
    message === permission ||
    lower.includes("gps") ||
    lower.includes("location") ||
    lower.includes("cài đặt") ||
    lower.includes("settings")
  );
}

export function useAttendance() {
  const queryClient = useQueryClient();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const userId = useAuthStore((s) => (s.user?.username as string) ?? "");
  const allPending = usePendingPunches((s) => s.items);
  const pending = useMemo(
    () => allPending.filter((x) => x.userId === userId),
    [allPending, userId],
  );
  const [selectedYear, setSelectedYear] = useState(() =>
    new Date().getFullYear(),
  );
  const [selectedMonth, setSelectedMonth] = useState(
    () => new Date().getMonth() + 1,
  );

  const {
    data: serverToday = null,
    isLoading: loadingToday,
    error: todayError,
    refetch: fetchToday,
  } = useQuery<MobileTodayDto | null>({
    queryKey: ["attendance", "today"],
    enabled: isAuthenticated,
    networkMode: "always",
    queryFn: async () => {
      try {
        const { data } = await rootApi.post(endpoints.timekeeping.today, {}, {
          skipErrorToast: true,
        } as any);
        if (data) await rememberToday(userId, data);
        return data;
      } catch (err: unknown) {
        if (isNetworkError(err)) return offlineToday(userId);
        const status = (err as { response?: { status?: number } })?.response
          ?.status;
        if (status !== 401 && status !== 403) {
          showToastError(getApiErrorMessage(err, "attendance.loadTodayFailed"));
        }
        throw err;
      }
    },
  });

  const today = useMemo(
    () => applyPending(serverToday, pending),
    [serverToday, pending],
  );

  const {
    data: month = null,
    isLoading: loadingMonth,
    error: monthError,
  } = useQuery<MobileMonthDto | null>({
    queryKey: ["attendance", "month", selectedYear, selectedMonth],
    enabled: isAuthenticated && !loadingToday,
    staleTime: 60_000,
    queryFn: async () => {
      try {
        const { data } = await rootApi.post(
          endpoints.timekeeping.month,
          { year: selectedYear, month: selectedMonth },
          { skipErrorToast: true } as any,
        );
        return data;
      } catch (err: unknown) {
        const status = (err as { response?: { status?: number } })?.response
          ?.status;
        if (status !== 401 && status !== 403) {
          showToastError(getApiErrorMessage(err, "attendance.loadMonthFailed"));
        }
        throw err;
      }
    },
  });

  const punchMutation = useMutation({
    // Vẫn chạy khi mất mạng để lưu lượt chấm công vào hàng chờ.
    networkMode: "always",
    mutationFn: async (action: PunchAction) => {
      const coords = await getPunchCoordinates();
      const punchedAt = new Date().toISOString();
      const endpoint =
        action === "checkIn"
          ? endpoints.timekeeping.checkIn
          : endpoints.timekeeping.checkOut;
      // Còn lượt chưa gửi thì xếp sau, để vào ca luôn tới máy chủ trước ra ca.
      if (pending.length > 0) {
        await queuePunch({ userId, action, ...coords, punchedAt });
        return { data: null, action };
      }
      try {
        const { data } = await rootApi.post(endpoint, coords, {
          skipErrorToast: true,
        } as any);
        return { data, action };
      } catch (err) {
        if (!isNetworkError(err)) throw err;
        await queuePunch({ userId, action, ...coords, punchedAt });
        return { data: null, action };
      }
    },
    onSuccess: ({ data, action }) => {
      if (!data) {
        showToastInfo(t("attendance.offlineSaved"));
        return;
      }
      queryClient.setQueryData(["attendance", "today"], data);
      queryClient.invalidateQueries({ queryKey: ["attendance"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      showToastSuccess(
        action === "checkIn"
          ? t("attendance.checkInSuccess")
          : t("attendance.checkOutSuccess"),
      );
    },
    onError: (err: unknown, action) => {
      const message = getApiErrorMessage(
        err,
        action === "checkIn"
          ? "attendance.checkInFailed"
          : "attendance.checkOutFailed",
      );
      if (isLocationSetupError(message)) {
        showConfirm({
          title: t("attendance.punchFailedTitle"),
          message,
          variant: "error",
          buttons: [
            { text: t("common.close"), style: "cancel" },
            {
              text: t("attendance.openSettings"),
              style: "default",
              onPress: () => {
                if (Platform.OS === "ios") Linking.openURL("app-settings:");
                else Linking.openSettings();
              },
            },
          ],
        });
      } else {
        showAlert(t("attendance.punchFailedTitle"), message, {
          variant: "error",
        });
      }
      showToastError(message);
    },
  });

  const fetchMonth = useCallback(
    async (year: number, monthNum: number) => {
      setSelectedYear(year);
      setSelectedMonth(monthNum);
      const result = await queryClient.fetchQuery({
        queryKey: ["attendance", "month", year, monthNum],
        queryFn: async () => {
          const { data } = await rootApi.post(
            endpoints.timekeeping.month,
            { year, month: monthNum },
            { skipErrorToast: true } as any,
          );
          return data as MobileMonthDto;
        },
      });
      return result;
    },
    [queryClient],
  );

  const checkIn = useCallback(
    () => punchMutation.mutateAsync("checkIn"),
    [punchMutation],
  );
  const checkOut = useCallback(
    () => punchMutation.mutateAsync("checkOut"),
    [punchMutation],
  );

  return {
    today,
    pendingPunches: pending.length,
    month,
    loadingToday,
    loadingMonth,
    punching: punchMutation.isPending,
    error:
      todayError || monthError
        ? getApiErrorMessage(
            todayError || monthError,
            "attendance.genericError",
          )
        : null,
    fetchToday,
    fetchMonth,
    checkIn,
    checkOut,
    ensureLocationPermission,
  };
}
