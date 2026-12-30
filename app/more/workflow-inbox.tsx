import { Colors } from "@/constants/common/Colors";
import { formatDisplayDate } from "@/features/common";
import { useApiAction, useApiQuery } from "@/features/common/useApi";
import { ActionButton, Field } from "@/features/more/components/FormKit";
import {
  MoreCard,
  MoreListShell,
} from "@/features/more/components/MoreListShell";
import { showToastSuccess } from "@/helper/ToastEventEmitter";
import { endpoints } from "@/services/api/endpoints";
import { useLanguageStore } from "@/store/languageStore";
import { useThemeStore } from "@/store/themeStore";
import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

type Approval = {
  id: string;
  typeName: string;
  title: string;
  submittedAt: string;
  fields: { label: string; value: string }[];
};

/** Mọi đơn đang chờ mình duyệt: nghỉ phép, tăng ca, đổi ca, thanh toán... */
export default function WorkflowInboxScreen() {
  const theme = Colors[useThemeStore((s) => s.theme)];
  const { t } = useLanguageStore();
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const list = useApiQuery<{ items: Approval[] }>(
    endpoints.workflow.approvals,
    { pageIndex: 1, pageSize: 100 },
  );
  const decide = useApiAction<{
    id: string;
    approve: boolean;
    note?: string;
  }>(endpoints.workflow.decide, [endpoints.workflow.approvals]);
  const items = list.data?.items ?? [];

  const send = (id: string, approve: boolean) =>
    decide.mutate(
      { id, approve, note: approve ? undefined : note.trim() },
      {
        onSuccess: () => {
          setRejectingId(null);
          showToastSuccess(
            t(
              approve
                ? "phaseM.workflow.approveSuccess"
                : "phaseM.workflow.rejectSuccess",
            ),
          );
        },
      },
    );

  return (
    <MoreListShell
      loading={list.isLoading}
      refreshing={list.isRefetching}
      onRefresh={() => void list.refetch()}
      error={list.error}
      empty={items.length === 0}
      emptyText={t("phaseM.workflow.empty")}
    >
      {items.map((item) => {
        const acting = decide.isPending && decide.variables?.id === item.id;
        const rejecting = rejectingId === item.id;
        return (
          <MoreCard key={item.id}>
            <Text style={[styles.meta, { color: theme.textSecondary }]}>
              {item.typeName}, {formatDisplayDate(item.submittedAt)}
            </Text>
            <Text style={[styles.title, { color: theme.textMain }]}>
              {item.title}
            </Text>
            {item.fields.map((x) => (
              <Text
                key={x.label}
                style={[styles.meta, { color: theme.textMain }]}
              >
                <Text style={{ color: theme.textSecondary }}>{x.label}: </Text>
                {x.value}
              </Text>
            ))}
            {rejecting ? (
              <View style={styles.note}>
                <Field
                  label={t("phaseM.workflow.reason")}
                  value={note}
                  onChangeText={setNote}
                  multiline
                  autoFocus
                />
              </View>
            ) : null}
            <View style={styles.actions}>
              <ActionButton
                grow
                tone="danger"
                label={t("phaseM.workflow.reject")}
                loading={acting && rejecting}
                disabled={decide.isPending || (rejecting && !note.trim())}
                onPress={() => {
                  if (rejecting) {
                    send(item.id, false);
                  } else {
                    setNote("");
                    setRejectingId(item.id);
                  }
                }}
              />
              {rejecting ? (
                <ActionButton
                  grow
                  tone="plain"
                  label={t("common.close")}
                  onPress={() => setRejectingId(null)}
                />
              ) : (
                <ActionButton
                  grow
                  label={t("phaseM.workflow.approve")}
                  loading={acting}
                  disabled={decide.isPending}
                  onPress={() => send(item.id, true)}
                />
              )}
            </View>
          </MoreCard>
        );
      })}
    </MoreListShell>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 15, fontWeight: "700", marginTop: 4 },
  meta: { fontSize: 13, marginTop: 3, lineHeight: 19 },
  note: { marginTop: 10 },
  actions: { flexDirection: "row", gap: 10, marginTop: 12 },
});
