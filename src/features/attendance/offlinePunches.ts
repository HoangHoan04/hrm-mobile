import { MobileTodayDto } from "@/features/attendance/types";
import {
  getApiErrorMessage,
  isNetworkError,
  t,
  toDateOnly,
} from "@/features/common";
import { showToastError, showToastSuccess } from "@/helper/ToastEventEmitter";
import { endpoints } from "@/services/api/endpoints";
import { rootApi } from "@/services/api/rootApi";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";

export type PunchAction = "checkIn" | "checkOut";

export interface PendingPunch {
  userId: string;
  action: PunchAction;
  latitude: number;
  longitude: number;
  /** Giờ bấm chấm công (UTC). Máy chủ nhận gửi bù trong 24 giờ và không ghi trùng. */
  punchedAt: string;
  deviceId?: string;
  deviceName?: string | null;
  isMocked?: boolean;
  accuracyMeters?: number | null;
}

const QUEUE_KEY = "OFFLINE_PUNCHES";
const TODAY_KEY = "ATTENDANCE_TODAY";
/** Hai giờ chấm lệch nhau dưới mức này được coi là cùng một lượt bấm. */
const SAME_PUNCH_MS = 2 * 60_000;
const quiet = { skipErrorToast: true } as any;

export const usePendingPunches = create<{ items: PendingPunch[] }>(() => ({
  items: [],
}));

let loaded: Promise<void> | null = null;
let flushing: Promise<boolean> | null = null;

export function loadPendingPunches(): Promise<void> {
  loaded ??= AsyncStorage.getItem(QUEUE_KEY).then((raw) => {
    if (raw) usePendingPunches.setState({ items: JSON.parse(raw) });
  });
  return loaded;
}

async function save(items: PendingPunch[]): Promise<void> {
  usePendingPunches.setState({ items });
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(items));
}

export async function queuePunch(punch: PendingPunch): Promise<void> {
  await loadPendingPunches();
  await save([...usePendingPunches.getState().items, punch]);
}

/**
 * Mạng rớt sau khi máy chủ đã ghi nhận nhưng trước khi trả lời: lượt đó nằm trong hàng chờ
 * và bị từ chối vì "đã chấm". Đối chiếu giờ đã lưu để không báo lỗi oan.
 */
async function alreadyRecorded(punch: PendingPunch): Promise<boolean> {
  const { data } = await rootApi.post<MobileTodayDto>(
    endpoints.timekeeping.today,
    {},
    quiet,
  );
  const saved = punch.action === "checkIn" ? data?.checkInAt : data?.checkOutAt;
  if (!saved) return false;
  const gap = Math.abs(
    new Date(saved).getTime() - new Date(punch.punchedAt).getTime(),
  );
  return gap < SAME_PUNCH_MS;
}

async function send(userId: string): Promise<boolean> {
  await loadPendingPunches();
  let changed = false;
  for (;;) {
    const punch = usePendingPunches
      .getState()
      .items.find((x) => x.userId === userId);
    if (!punch) return changed;

    const { userId: _, action, ...body } = punch;
    let rejection: string | null = null;
    try {
      await rootApi.post(endpoints.timekeeping[action], body, quiet);
    } catch (error: any) {
      const status = error?.response?.status;
      const isRejected =
        !isNetworkError(error) && [400, 404, 409, 422].includes(status);
      // Lỗi mạng, hết phiên hoặc máy chủ hỏng: giữ lại, lần sau gửi tiếp.
      if (!isRejected) return changed;
      try {
        if (!(await alreadyRecorded(punch))) {
          rejection = getApiErrorMessage(error, "attendance.genericError");
        }
      } catch {
        return changed;
      }
    }

    await save(usePendingPunches.getState().items.filter((x) => x !== punch));
    changed = true;
    if (rejection) {
      showToastError(t("attendance.offlineRejected", { reason: rejection }));
    } else {
      showToastSuccess(t("attendance.offlineSent"));
    }
  }
}

/** Gửi các lượt đang chờ theo thứ tự bấm. Trả về true nếu bảng công cần tải lại. */
export function flushPendingPunches(userId: string): Promise<boolean> {
  flushing ??= send(userId).finally(() => {
    flushing = null;
  });
  return flushing;
}

export async function rememberToday(
  userId: string,
  today: MobileTodayDto,
): Promise<void> {
  await AsyncStorage.setItem(TODAY_KEY, JSON.stringify({ userId, today }));
}

/** Trạng thái hôm nay khi không gọi được máy chủ: bản đã tải trong ngày, hoặc coi như chưa chấm. */
export async function offlineToday(userId: string): Promise<MobileTodayDto> {
  const workDate = toDateOnly(new Date());
  const raw = await AsyncStorage.getItem(TODAY_KEY);
  if (raw) {
    const cached = JSON.parse(raw) as { userId: string; today: MobileTodayDto };
    if (
      cached.userId === userId &&
      cached.today.workDate?.slice(0, 10) === workDate
    ) {
      return cached.today;
    }
  }
  return {
    workDate,
    status: "INCOMPLETE",
    canCheckIn: true,
    canCheckOut: false,
    onLeave: false,
  };
}

/** Áp các lượt đang chờ lên trạng thái hôm nay để màn hình không cho bấm lại. */
export function applyPending(
  today: MobileTodayDto | null,
  pending: PendingPunch[],
): MobileTodayDto | null {
  if (!today) return today;
  return pending
    .filter(
      (x) => toDateOnly(new Date(x.punchedAt)) === today.workDate?.slice(0, 10),
    )
    .reduce<MobileTodayDto>(
      (day, x) =>
        x.action === "checkIn"
          ? {
              ...day,
              checkInAt: x.punchedAt,
              canCheckIn: false,
              canCheckOut: true,
            }
          : {
              ...day,
              checkOutAt: x.punchedAt,
              canCheckIn: false,
              canCheckOut: false,
            },
      today,
    );
}
