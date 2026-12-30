import { getApiErrorMessage } from "@/features/common";
import { showToastError } from "@/helper/ToastEventEmitter";
import {
  mapSalaryDtoToPeriod,
  SalaryDto,
  SalaryPeriodView,
} from "@/features/salary/types";
import { getApiBaseUrl } from "@/services/api/apiConfig";
import { endpoints } from "@/services/api/endpoints";
import { rootApi } from "@/services/api/rootApi";
import { useCallback, useState } from "react";

export function useSalaryDetail() {
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState<SalaryPeriodView | null>(null);

  const fetchDetail = useCallback(async (id: string) => {
    if (!id) return null;
    setLoading(true);
    try {
      const { data } = await rootApi.post<SalaryDto>(
        endpoints.salary.detail,
        { id },
        { skipErrorToast: true } as any,
      );
      const mapped = data ? mapSalaryDtoToPeriod(data) : null;
      setDetail(mapped);
      return mapped;
    } catch (err) {
      showToastError(getApiErrorMessage(err, "salary.loadFailed"));
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  /** Địa chỉ tải PDF chỉ sống vài phút nên xin mới mỗi lần mở. */
  const fetchPayslipUrl = useCallback(async (id: string) => {
    const { data } = await rootApi.post<{ path: string }>(
      endpoints.salary.payslipLink,
      { id },
      { skipErrorToast: true } as any,
    );
    return `${getApiBaseUrl()}${data.path}`;
  }, []);

  return { detail, loading, fetchDetail, fetchPayslipUrl };
}
