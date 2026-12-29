import { Colors } from "@/constants/common/Colors";
import { getApiErrorMessage } from "@/features/common";
import { showToastError } from "@/helper/ToastEventEmitter";
import { rootApi } from "@/services";
import { endpoints } from "@/services/api/endpoints";
import { useLanguageStore } from "@/store/languageStore";
import { useThemeStore } from "@/store/themeStore";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import React from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";

const CHANNELS = ["pushEnabled", "emailEnabled"] as const;
const TYPES = [
  "notifyOnLeave",
  "notifyOnOvertime",
  "notifyOnAttendance",
  "notifyOnPayslip",
  "notifyOnContract",
  "notifyOnRecruitment",
] as const;

type SettingKey = (typeof CHANNELS)[number] | (typeof TYPES)[number];
type Settings = Record<SettingKey, boolean>;

const QUERY_KEY = ["notifications", "settings"];
const quiet = { skipErrorToast: true } as any;

export default function NotificationSettingsScreen() {
  const theme = Colors[useThemeStore((s) => s.theme)];
  const { t } = useLanguageStore();
  const queryClient = useQueryClient();

  const { data: settings, error } = useQuery<Settings>({
    queryKey: QUERY_KEY,
    queryFn: async () =>
      (await rootApi.get(endpoints.notifications.settings, quiet)).data,
  });

  const save = useMutation({
    mutationFn: (next: Settings) =>
      rootApi.post(endpoints.notifications.settings, next, quiet),
    onMutate: (next) => {
      const previous = queryClient.getQueryData<Settings>(QUERY_KEY);
      queryClient.setQueryData(QUERY_KEY, next);
      return previous;
    },
    onError: (err, _next, previous) => {
      queryClient.setQueryData(QUERY_KEY, previous);
      showToastError(getApiErrorMessage(err, "phaseM.security.failed"));
    },
  });

  if (!settings) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        {error ? (
          <Text style={{ color: theme.textSecondary }}>
            {getApiErrorMessage(error, "notifications.loadFailed")}
          </Text>
        ) : (
          <ActivityIndicator color={theme.primary} />
        )}
      </View>
    );
  }

  const renderGroup = (title: string, keys: readonly SettingKey[]) => (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.cardBg, borderColor: theme.border },
      ]}
    >
      <Text style={[styles.title, { color: theme.textSecondary }]}>
        {title}
      </Text>
      {keys.map((key) => (
        <View key={key} style={styles.row}>
          <Text style={[styles.label, { color: theme.textMain }]}>
            {t(`notifications.${key}`)}
          </Text>
          <Switch
            value={settings[key]}
            disabled={save.isPending}
            onValueChange={(value) =>
              save.mutate({ ...settings, [key]: value })
            }
            trackColor={{ false: theme.border, true: theme.primary + "66" }}
          />
        </View>
      ))}
    </View>
  );

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}
    >
      {renderGroup(t("notifications.channels"), CHANNELS)}
      {renderGroup(t("notifications.types"), TYPES)}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { padding: 16, gap: 16 },
  card: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 8 },
  title: { fontSize: 12, fontWeight: "700" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 40,
    gap: 12,
  },
  label: { fontSize: 14, fontWeight: "600", flex: 1 },
});
