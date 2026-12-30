import { getApiErrorMessage } from "@/features/common";
import { showToastError } from "@/helper/ToastEventEmitter";
import { endpoints } from "@/services/api/endpoints";
import { rootApi } from "@/services/api/rootApi";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SalaryInquiryDto } from "../types";

const KEY = ["salary", "inquiries"];
const silent = { skipErrorToast: true } as any;

export function useSalaryInquiries() {
  const client = useQueryClient();
  const query = useQuery<SalaryInquiryDto[]>({
    queryKey: KEY,
    queryFn: async () => {
      const { data } = await rootApi.post(
        endpoints.salaryInquiry.myList,
        {},
        silent,
      );
      return Array.isArray(data) ? data : [];
    },
  });

  const options = {
    onSuccess: () => client.invalidateQueries({ queryKey: KEY }),
    onError: (err: unknown) =>
      showToastError(getApiErrorMessage(err, "salary.inquiryFailed")),
  };

  const create = useMutation({
    mutationFn: (body: {
      salaryId: string;
      lineItemId?: string;
      content: string;
    }) => rootApi.post(endpoints.salaryInquiry.create, body, silent),
    ...options,
  });
  const reply = useMutation({
    mutationFn: (body: { id: string; content: string }) =>
      rootApi.post(endpoints.salaryInquiry.reply, body, silent),
    ...options,
  });
  const resolve = useMutation({
    mutationFn: (id: string) =>
      rootApi.post(endpoints.salaryInquiry.resolve, { id }, silent),
    ...options,
  });

  return {
    items: query.data ?? [],
    loading: query.isLoading,
    refreshing: query.isRefetching,
    error: query.error,
    refetch: query.refetch,
    create,
    reply,
    resolve,
  };
}
