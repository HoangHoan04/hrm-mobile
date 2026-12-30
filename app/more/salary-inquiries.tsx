import { Colors } from "@/constants/common/Colors";
import {
  MoreCard,
  MoreListShell,
} from "@/features/more/components/MoreListShell";
import { useSalaryInquiries } from "@/features/salary/hooks/useSalaryInquiries";
import type { SalaryInquiryDto } from "@/features/salary/types";
import { useLanguageStore } from "@/store/languageStore";
import { useThemeStore } from "@/store/themeStore";
import { useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const STATUS = {
  OPEN: { key: "salary.inquiryOpen", color: "#D97706", bg: "#FEF3C7" },
  ANSWERED: { key: "salary.inquiryAnswered", color: "#2563EB", bg: "#DBEAFE" },
  RESOLVED: { key: "salary.inquiryResolved", color: "#16A34A", bg: "#DCFCE7" },
} as const;

function formatDateTime(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Mở kèm salaryId thì hiện ô gửi thắc mắc mới cho phiếu lương (hoặc dòng lương) đó. */
export default function SalaryInquiriesScreen() {
  const theme = Colors[useThemeStore((s) => s.theme)];
  const { t } = useLanguageStore();
  const params = useLocalSearchParams<{
    salaryId?: string;
    lineItemId?: string;
    itemLabel?: string;
    period?: string;
  }>();
  const { items, loading, refreshing, error, refetch, create, reply, resolve } =
    useSalaryInquiries();
  const [content, setContent] = useState("");
  const [sent, setSent] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");

  const inputStyle = [
    styles.input,
    {
      color: theme.textMain,
      borderColor: theme.border,
      backgroundColor: theme.background,
    },
  ];

  const submit = () => {
    const text = content.trim();
    if (!text || !params.salaryId) return;
    create.mutate(
      {
        salaryId: params.salaryId,
        lineItemId: params.lineItemId || undefined,
        content: text,
      },
      {
        onSuccess: () => {
          setContent("");
          setSent(true);
        },
      },
    );
  };

  const sendAnswer = (item: SalaryInquiryDto) => {
    const text = answer.trim();
    if (!text) return;
    reply.mutate(
      { id: item.id, content: text },
      { onSuccess: () => setAnswer("") },
    );
  };

  return (
    <MoreListShell
      loading={loading}
      refreshing={refreshing}
      onRefresh={() => void refetch()}
      error={error}
      empty={items.length === 0}
      emptyText={t("salary.inquiryEmpty")}
      headerExtra={
        params.salaryId && !sent ? (
          <MoreCard>
            <Text style={[styles.title, { color: theme.textMain }]}>
              {t("salary.inquiryNew")}
            </Text>
            <Text style={[styles.meta, { color: theme.textSecondary }]}>
              {[params.period, params.itemLabel || t("salary.inquiryWhole")]
                .filter(Boolean)
                .join(" · ")}
            </Text>
            <TextInput
              style={[inputStyle, styles.multiline]}
              placeholder={t("salary.inquiryPlaceholder")}
              placeholderTextColor={theme.textSecondary}
              value={content}
              onChangeText={setContent}
              maxLength={2000}
              multiline
            />
            <TouchableOpacity
              style={[
                styles.button,
                {
                  backgroundColor: theme.primary,
                  opacity: content.trim() ? 1 : 0.5,
                },
              ]}
              onPress={submit}
              disabled={create.isPending || !content.trim()}
              activeOpacity={0.8}
            >
              {create.isPending ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>{t("salary.inquirySend")}</Text>
              )}
            </TouchableOpacity>
          </MoreCard>
        ) : null
      }
    >
      {items.map((item) => {
        const status = STATUS[item.status] ?? STATUS.OPEN;
        const open = openId === item.id;
        const last = item.messages[item.messages.length - 1];
        return (
          <MoreCard key={item.id}>
            <TouchableOpacity
              onPress={() => {
                setOpenId(open ? null : item.id);
                setAnswer("");
              }}
              activeOpacity={0.7}
            >
              <View style={styles.header}>
                <Text
                  style={[styles.title, { color: theme.textMain, flex: 1 }]}
                >
                  {item.itemName || t("salary.inquiryWhole")}
                </Text>
                <View style={[styles.badge, { backgroundColor: status.bg }]}>
                  <Text style={[styles.badgeText, { color: status.color }]}>
                    {t(status.key)}
                  </Text>
                </View>
              </View>
              <Text style={[styles.meta, { color: theme.textSecondary }]}>
                {item.periodCode} · {formatDateTime(item.lastMessageAt)}
              </Text>
              {!open && last ? (
                <Text
                  style={[styles.body, { color: theme.textMain }]}
                  numberOfLines={2}
                >
                  {last.content}
                </Text>
              ) : null}
            </TouchableOpacity>

            {open ? (
              <View style={styles.thread}>
                {item.messages.map((m) => (
                  <View
                    key={m.id}
                    style={[
                      styles.bubble,
                      {
                        alignSelf: m.fromEmployee ? "flex-end" : "flex-start",
                        backgroundColor: m.fromEmployee
                          ? theme.primary + "1A"
                          : theme.background,
                      },
                    ]}
                  >
                    <Text style={[styles.meta, { color: theme.textSecondary }]}>
                      {m.senderName} · {formatDateTime(m.createdAt)}
                    </Text>
                    <Text style={[styles.body, { color: theme.textMain }]}>
                      {m.content}
                    </Text>
                  </View>
                ))}
                <TextInput
                  style={inputStyle}
                  placeholder={t("salary.inquiryReplyPlaceholder")}
                  placeholderTextColor={theme.textSecondary}
                  value={answer}
                  onChangeText={setAnswer}
                  maxLength={2000}
                  multiline
                />
                <View style={styles.actions}>
                  {item.status !== "RESOLVED" ? (
                    <TouchableOpacity
                      style={[
                        styles.button,
                        styles.action,
                        { borderWidth: 1, borderColor: theme.border },
                      ]}
                      onPress={() => resolve.mutate(item.id)}
                      disabled={resolve.isPending}
                    >
                      <Text
                        style={[styles.buttonText, { color: theme.textMain }]}
                      >
                        {t("salary.inquiryResolve")}
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                  <TouchableOpacity
                    style={[
                      styles.button,
                      styles.action,
                      {
                        backgroundColor: theme.primary,
                        opacity: answer.trim() ? 1 : 0.5,
                      },
                    ]}
                    onPress={() => sendAnswer(item)}
                    disabled={reply.isPending || !answer.trim()}
                  >
                    <Text style={styles.buttonText}>
                      {t("salary.inquirySend")}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : null}
          </MoreCard>
        );
      })}
    </MoreListShell>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { fontSize: 15, fontWeight: "800" },
  meta: { fontSize: 12, marginTop: 2 },
  body: { fontSize: 13, lineHeight: 18, marginTop: 4 },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  badgeText: { fontSize: 11, fontWeight: "700" },
  thread: { marginTop: 12, gap: 8 },
  bubble: { maxWidth: "88%", padding: 10, borderRadius: 12 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginTop: 8,
  },
  multiline: { minHeight: 80, textAlignVertical: "top" },
  button: {
    minHeight: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  buttonText: { color: "#fff", fontWeight: "800", fontSize: 14 },
  actions: { flexDirection: "row", gap: 8 },
  action: { flex: 1 },
});
