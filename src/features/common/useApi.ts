import { showToastError } from "@/helper/ToastEventEmitter";
import { rootApi } from "@/services/api/rootApi";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getApiErrorMessage } from "./index";

const silent = { skipErrorToast: true } as any;

/** Đọc một API bằng POST. Đường dẫn là khóa cache nên useApiAction làm mới được theo đường dẫn. */
export function useApiQuery<T>(
  path: string,
  body: object = {},
  enabled = true,
) {
  return useQuery<T>({
    queryKey: ["api", path, body],
    enabled,
    queryFn: async () => (await rootApi.post(path, body, silent)).data as T,
  });
}

/** Gọi một API có thay đổi dữ liệu, xong thì làm mới các đường dẫn trong refresh. */
export function useApiAction<TBody extends object, TResult = unknown>(
  path: string,
  refresh: string[] = [],
) {
  const client = useQueryClient();
  return useMutation<TResult, unknown, TBody>({
    mutationFn: async (body) =>
      (await rootApi.post(path, body, silent)).data as TResult,
    onSuccess: () => {
      for (const p of refresh)
        void client.invalidateQueries({ queryKey: ["api", p] });
    },
    onError: (err) =>
      showToastError(getApiErrorMessage(err, "phaseM.actionFailed")),
  });
}
