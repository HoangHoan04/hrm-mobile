import { Colors } from "@/constants/common/Colors";
import { formatDisplayDate, toDateOnly } from "@/features/common";
import { useApiAction, useApiQuery } from "@/features/common/useApi";
import {
  ActionButton,
  Chips,
  DateField,
  Field,
  FormBox,
  Label,
  StatusTag,
} from "@/features/more/components/FormKit";
import {
  MoreCard,
  MoreListShell,
} from "@/features/more/components/MoreListShell";
import { showToastSuccess } from "@/helper/ToastEventEmitter";
import { useUpload } from "@/hooks/useUpload";
import { endpoints } from "@/services/api/endpoints";
import { useLanguageStore } from "@/store/languageStore";
import { useThemeStore } from "@/store/themeStore";
import { formatNumber } from "@/utils/formatters";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

type Item = {
  category: string;
  spentOn: string;
  description?: string | null;
  amount: number;
  invoiceNumber?: string | null;
  invoiceUrl?: string | null;
};
type Claim = {
  id: string;
  code: string;
  title: string;
  isTrip: boolean;
  destination?: string | null;
  fromDate: string;
  toDate: string;
  totalAmount: number;
  approvedAmount?: number | null;
  status: string;
  payYear?: number | null;
  payMonth?: number | null;
  reviewNote?: string | null;
};
type Draft = {
  id?: string;
  title: string;
  isTrip: boolean;
  destination: string;
  fromDate: string;
  toDate: string;
  items: DraftItem[];
};
type DraftItem = {
  category: string;
  spentOn: string;
  description: string;
  amount: string;
  invoiceNumber: string;
  invoiceUrl: string | null;
};

const CATEGORIES = [
  "TRANSPORT",
  "HOTEL",
  "MEAL",
  "PER_DIEM",
  "CLIENT",
  "OTHER",
];
const paths = endpoints.expense;

const newItem = (spentOn: string): DraftItem => ({
  category: "TRANSPORT",
  spentOn,
  description: "",
  amount: "",
  invoiceNumber: "",
  invoiceUrl: null,
});

const toNumber = (text: string) => Number(text.replace(/\D/g, "")) || 0;
const money = (value: number) => `${formatNumber(value)} đ`;

export default function ExpensesScreen() {
  const theme = Colors[useThemeStore((s) => s.theme)];
  const { t } = useLanguageStore();
  const [draft, setDraft] = useState<Draft | null>(null);
  const list = useApiQuery<{ items: Claim[] }>(paths.mine, {
    pageIndex: 1,
    pageSize: 50,
  });
  const detail = useApiAction<{ id: string }, { claim: Claim; items: Item[] }>(
    paths.detail,
  );
  const cancel = useApiAction<{ id: string }>(paths.cancel, [paths.mine]);
  const claims = list.data?.items ?? [];

  const add = () => {
    const today = toDateOnly(new Date());
    setDraft({
      title: "",
      isTrip: false,
      destination: "",
      fromDate: today,
      toDate: today,
      items: [newItem(today)],
    });
  };

  const edit = (id: string) =>
    detail.mutate(
      { id },
      {
        onSuccess: ({ claim, items }) =>
          setDraft({
            id,
            title: claim.title,
            isTrip: claim.isTrip,
            destination: claim.destination ?? "",
            fromDate: claim.fromDate,
            toDate: claim.toDate,
            items: items.map((x) => ({
              category: x.category,
              spentOn: x.spentOn,
              description: x.description ?? "",
              amount: formatNumber(x.amount),
              invoiceNumber: x.invoiceNumber ?? "",
              invoiceUrl: x.invoiceUrl ?? null,
            })),
          }),
      },
    );

  return (
    <MoreListShell
      loading={list.isLoading}
      refreshing={list.isRefetching}
      onRefresh={() => void list.refetch()}
      error={list.error}
      empty={!draft && claims.length === 0}
      emptyText={t("expense.empty")}
      headerExtra={
        <View style={styles.header}>
          {draft ? (
            <ClaimForm
              key={draft.id ?? "new"}
              initial={draft}
              onClose={() => setDraft(null)}
            />
          ) : (
            <ActionButton
              icon="add-circle-outline"
              label={t("expense.add")}
              onPress={add}
            />
          )}
        </View>
      }
    >
      {claims.map((x) => (
        <MoreCard key={x.id}>
          <View style={styles.row}>
            <Text style={[styles.title, { color: theme.textMain }]}>
              {x.title}
            </Text>
            <StatusTag
              status={x.status}
              label={t(`expense.status_${x.status}`)}
            />
          </View>
          <Text style={[styles.meta, { color: theme.textSecondary }]}>
            {[
              x.destination,
              x.fromDate === x.toDate
                ? formatDisplayDate(x.fromDate)
                : `${formatDisplayDate(x.fromDate)} - ${formatDisplayDate(x.toDate)}`,
            ]
              .filter(Boolean)
              .join(", ")}
          </Text>
          <Text style={[styles.amount, { color: theme.textMain }]}>
            {money(x.approvedAmount ?? x.totalAmount)}
          </Text>
          {x.approvedAmount && x.approvedAmount !== x.totalAmount ? (
            <Text style={[styles.meta, { color: theme.textSecondary }]}>
              {t("expense.requested", { x: money(x.totalAmount) })}
            </Text>
          ) : null}
          {x.status === "APPROVED" && x.payMonth ? (
            <Text style={[styles.meta, { color: theme.textSecondary }]}>
              {t("expense.withSalary", { m: `${x.payMonth}/${x.payYear}` })}
            </Text>
          ) : null}
          {x.reviewNote ? (
            <Text style={[styles.meta, { color: theme.textMain }]}>
              {x.reviewNote}
            </Text>
          ) : null}
          {["DRAFT", "REJECTED", "SUBMITTED"].includes(x.status) ? (
            <View style={styles.actions}>
              <ActionButton
                grow
                tone="danger"
                label={t("expense.cancel")}
                disabled={cancel.isPending}
                onPress={() => cancel.mutate({ id: x.id })}
              />
              {x.status !== "SUBMITTED" ? (
                <ActionButton
                  grow
                  label={t("expense.edit")}
                  loading={detail.isPending}
                  onPress={() => edit(x.id)}
                />
              ) : null}
            </View>
          ) : null}
        </MoreCard>
      ))}
    </MoreListShell>
  );
}

function ClaimForm({
  initial,
  onClose,
}: {
  initial: Draft;
  onClose: () => void;
}) {
  const theme = Colors[useThemeStore((s) => s.theme)];
  const { t } = useLanguageStore();
  const [form, setForm] = useState(initial);
  const [uploading, setUploading] = useState<number | null>(null);
  const { upload } = useUpload();
  const save = useApiAction(paths.save, [paths.mine]);
  const total = form.items.reduce((sum, x) => sum + toNumber(x.amount), 0);
  const valid =
    !!form.title.trim() &&
    (!form.isTrip || !!form.destination.trim()) &&
    form.items.every((x) => toNumber(x.amount) > 0);

  const change = (patch: Partial<Draft>) =>
    setForm((old) => ({ ...old, ...patch }));
  const changeItem = (index: number, patch: Partial<DraftItem>) =>
    setForm((old) => ({
      ...old,
      items: old.items.map((x, i) => (i === index ? { ...x, ...patch } : x)),
    }));

  const attach = async (index: number, source: "camera" | "file") => {
    let file: { uri: string; name: string; mimeType: string } | null = null;
    if (source === "camera") {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) return;
      const shot = await ImagePicker.launchCameraAsync({ quality: 0.7 });
      const asset = shot.canceled ? null : shot.assets[0];
      file = asset && {
        uri: asset.uri,
        name: asset.fileName ?? `hoa-don-${Date.now()}.jpg`,
        mimeType: asset.mimeType ?? "image/jpeg",
      };
    } else {
      const picked = await DocumentPicker.getDocumentAsync({
        type: ["image/*", "application/pdf"],
        copyToCacheDirectory: true,
      });
      const asset = picked.canceled ? null : picked.assets[0];
      file = asset && {
        uri: asset.uri,
        name: asset.name,
        mimeType: asset.mimeType ?? "application/octet-stream",
      };
    }
    if (!file) return;
    setUploading(index);
    try {
      const result = await upload(
        file,
        file.mimeType.startsWith("image/") ? "image" : "document",
      );
      changeItem(index, { invoiceUrl: result.fileUrl });
    } catch {
      // useUpload đã báo lỗi
    } finally {
      setUploading(null);
    }
  };

  const send = (submit: boolean) =>
    save.mutate(
      {
        ...form,
        destination: form.isTrip ? form.destination : null,
        items: form.items.map((x) => ({ ...x, amount: toNumber(x.amount) })),
        submit,
      },
      {
        onSuccess: () => {
          showToastSuccess(t(submit ? "expense.sent" : "expense.saved"));
          onClose();
        },
      },
    );

  return (
    <FormBox>
      <Chips
        value={form.isTrip ? "trip" : "other"}
        onChange={(x) => change({ isTrip: x === "trip" })}
        options={[
          { value: "other", label: t("expense.reimburse") },
          { value: "trip", label: t("expense.trip") },
        ]}
      />
      <Field
        label={t("expense.title")}
        value={form.title}
        maxLength={200}
        onChangeText={(title) => change({ title })}
      />
      {form.isTrip ? (
        <Field
          label={t("expense.destination")}
          value={form.destination}
          maxLength={200}
          onChangeText={(destination) => change({ destination })}
        />
      ) : null}
      <View style={styles.actions}>
        <DateField
          style={styles.grow}
          label={t("expense.from")}
          value={form.fromDate}
          onChange={(fromDate) =>
            change({
              fromDate,
              toDate: form.toDate < fromDate ? fromDate : form.toDate,
            })
          }
        />
        <DateField
          style={styles.grow}
          label={t("expense.to")}
          value={form.toDate}
          minDate={form.fromDate}
          onChange={(toDate) => change({ toDate })}
        />
      </View>
      {form.items.map((x, i) => (
        <View key={i} style={[styles.item, { borderColor: theme.border }]}>
          <View style={styles.row}>
            <Text style={[styles.title, { color: theme.textMain }]}>
              {t("expense.item", { n: i + 1 })}
            </Text>
            {form.items.length > 1 ? (
              <Text
                accessibilityRole="button"
                style={styles.remove}
                onPress={() =>
                  change({ items: form.items.filter((_, k) => k !== i) })
                }
              >
                {t("expense.removeItem")}
              </Text>
            ) : null}
          </View>
          <Chips
            value={x.category}
            onChange={(category) => changeItem(i, { category })}
            options={CATEGORIES.map((c) => ({
              value: c,
              label: t(`expense.category_${c}`),
            }))}
          />
          <Field
            label={t("expense.amount")}
            keyboardType="number-pad"
            value={x.amount}
            onChangeText={(text) =>
              changeItem(i, {
                amount: toNumber(text) ? formatNumber(toNumber(text)) : "",
              })
            }
          />
          <DateField
            label={t("expense.spentOn")}
            value={x.spentOn}
            minDate={form.fromDate}
            maxDate={form.toDate}
            onChange={(spentOn) => changeItem(i, { spentOn })}
          />
          <Field
            label={t("expense.description")}
            value={x.description}
            maxLength={300}
            onChangeText={(description) => changeItem(i, { description })}
          />
          <Field
            label={t("expense.invoiceNumber")}
            value={x.invoiceNumber}
            maxLength={50}
            onChangeText={(invoiceNumber) => changeItem(i, { invoiceNumber })}
          />
          <View>
            <Label>
              {t(x.invoiceUrl ? "expense.hasInvoice" : "expense.invoice")}
            </Label>
            <View style={styles.actions}>
              <ActionButton
                grow
                tone="plain"
                icon="camera-outline"
                label={t("expense.camera")}
                loading={uploading === i}
                onPress={() => void attach(i, "camera")}
              />
              <ActionButton
                grow
                tone="plain"
                icon="document-attach-outline"
                label={t("expense.file")}
                disabled={uploading === i}
                onPress={() => void attach(i, "file")}
              />
            </View>
          </View>
        </View>
      ))}
      <ActionButton
        tone="plain"
        icon="add"
        label={t("expense.addItem")}
        onPress={() =>
          change({ items: [...form.items, newItem(form.fromDate)] })
        }
      />
      <Text style={[styles.amount, { color: theme.textMain }]}>
        {t("expense.total", { x: money(total) })}
      </Text>
      <View style={styles.actions}>
        <ActionButton
          grow
          tone="plain"
          label={t("common.close")}
          onPress={onClose}
        />
        <ActionButton
          grow
          tone="plain"
          label={t("expense.saveDraft")}
          disabled={!valid || save.isPending || uploading !== null}
          onPress={() => send(false)}
        />
        <ActionButton
          grow
          label={t("expense.send")}
          loading={save.isPending}
          disabled={!valid || uploading !== null}
          onPress={() => send(true)}
        />
      </View>
    </FormBox>
  );
}

const styles = StyleSheet.create({
  header: { marginBottom: 14 },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },
  grow: { flex: 1 },
  title: { fontSize: 15, fontWeight: "700", flexShrink: 1 },
  meta: { fontSize: 14, marginTop: 4, lineHeight: 20 },
  amount: { fontSize: 17, fontWeight: "800", marginTop: 6 },
  actions: { flexDirection: "row", gap: 10, marginTop: 4 },
  item: { borderTopWidth: 1, paddingTop: 14, gap: 12 },
  remove: { color: "#DC2626", fontWeight: "700", padding: 4 },
});
