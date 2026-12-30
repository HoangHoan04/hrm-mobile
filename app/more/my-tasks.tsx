import { Colors } from "@/constants/common/Colors";
import { formatDisplayDate } from "@/features/common";
import { useApiAction, useApiQuery } from "@/features/common/useApi";
import {
  MoreCard,
  MoreListShell,
} from "@/features/more/components/MoreListShell";
import { endpoints } from "@/services/api/endpoints";
import { useLanguageStore } from "@/store/languageStore";
import { useThemeStore } from "@/store/themeStore";
import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

type TaskDto = {
  id: string;
  title: string;
  description?: string;
  dueDate: string;
  doneAt?: string;
  isOverdue: boolean;
  employeeName?: string;
  kind?: string;
};

export default function MyTasksScreen() {
  const theme = Colors[useThemeStore((s) => s.theme)];
  const { t } = useLanguageStore();
  const [includeDone, setIncludeDone] = useState(false);
  const tasks = useApiQuery<TaskDto[]>(endpoints.process.myTasks, {
    includeDone,
  });
  const complete = useApiAction<{ id: string; done: boolean }>(
    endpoints.process.completeTask,
    [endpoints.process.myTasks],
  );
  const items = tasks.data ?? [];

  return (
    <MoreListShell
      loading={tasks.isLoading}
      refreshing={tasks.isRefetching}
      onRefresh={() => void tasks.refetch()}
      error={tasks.error}
      empty={items.length === 0}
      emptyText={t("tasks.empty")}
      headerExtra={
        <TouchableOpacity
          style={styles.toggle}
          onPress={() => setIncludeDone((v) => !v)}
        >
          <Text style={{ color: theme.primary, fontWeight: "700" }}>
            {t(includeDone ? "tasks.hideDone" : "tasks.showDone")}
          </Text>
        </TouchableOpacity>
      }
    >
      {items.map((item) => (
        <MoreCard key={item.id}>
          <View style={styles.row}>
            <TouchableOpacity
              accessibilityRole="checkbox"
              accessibilityState={{ checked: !!item.doneAt }}
              accessibilityLabel={t(
                item.doneAt ? "tasks.markOpen" : "tasks.markDone",
              )}
              hitSlop={12}
              disabled={complete.isPending}
              onPress={() =>
                complete.mutate({ id: item.id, done: !item.doneAt })
              }
            >
              <Ionicons
                name={item.doneAt ? "checkbox" : "square-outline"}
                size={26}
                color={item.doneAt ? theme.primary : theme.textSecondary}
              />
            </TouchableOpacity>
            <View style={styles.text}>
              <Text style={[styles.title, { color: theme.textMain }]}>
                {item.title}
              </Text>
              {item.description ? (
                <Text style={[styles.meta, { color: theme.textMain }]}>
                  {item.description}
                </Text>
              ) : null}
              <Text style={[styles.meta, { color: theme.textSecondary }]}>
                {[
                  item.kind ? t(`tasks.${item.kind}`) : "",
                  item.employeeName,
                  t("tasks.due", { d: formatDisplayDate(item.dueDate) }),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
              {item.isOverdue ? (
                <Text style={styles.overdue}>{t("tasks.overdue")}</Text>
              ) : null}
            </View>
          </View>
        </MoreCard>
      ))}
    </MoreListShell>
  );
}

const styles = StyleSheet.create({
  toggle: { alignSelf: "flex-end", paddingVertical: 8, marginBottom: 6 },
  row: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  text: { flex: 1 },
  title: { fontSize: 15, fontWeight: "700" },
  meta: { fontSize: 13, marginTop: 3, lineHeight: 18 },
  overdue: { fontSize: 12, fontWeight: "700", color: "#DC2626", marginTop: 4 },
});
