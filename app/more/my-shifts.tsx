import { showConfirm } from "@/components/ui/confirm";
import { Colors } from "@/constants/common/Colors";
import {
  formatDisplayDate,
  parseWorkDate,
  toDateOnly,
} from "@/features/common";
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
import { endpoints } from "@/services/api/endpoints";
import { useLanguageStore } from "@/store/languageStore";
import { useThemeStore } from "@/store/themeStore";
import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

type Shift = {
  workDate: string;
  shiftMasterId?: string | null;
  name: string;
  start: string;
  end: string;
};
type ShiftOption = {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
};
type Registration = {
  id: string;
  workDate: string;
  shiftName: string;
  startTime: string;
  endTime: string;
  status: string;
};
type Peer = {
  employeeId: string;
  code: string;
  name?: string;
  shiftText?: string | null;
};
type Swap = {
  id: string;
  employeeName?: string;
  workDate: string;
  shiftText?: string | null;
  peerName?: string;
  peerWorkDate?: string | null;
  peerShiftText?: string | null;
  reason: string;
  status: string;
  reviewNote?: string | null;
  waitingForMe: boolean;
  isMine: boolean;
};
type Tab = "schedule" | "register" | "swap";

const DAYS = 14;
const paths = endpoints.shift;
const refresh = [
  paths.mySchedule,
  paths.myRegistrations,
  paths.swaps,
  paths.peers,
];

function day(offset: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return toDateOnly(date);
}

export default function MyShiftsScreen() {
  const theme = Colors[useThemeStore((s) => s.theme)];
  const { t } = useLanguageStore();
  const [tab, setTab] = useState<Tab>("schedule");
  const [swapping, setSwapping] = useState<Shift | null>(null);
  const range = { from: day(0), to: day(DAYS) };
  const schedule = useApiQuery<Shift[]>(paths.mySchedule, range);
  const swaps = useApiQuery<{ items: Swap[] }>(paths.swaps, {
    pageIndex: 1,
    pageSize: 30,
  });
  const waiting = (swaps.data?.items ?? []).filter(
    (x) => x.waitingForMe,
  ).length;
  const current = tab === "swap" ? swaps : schedule;

  return (
    <MoreListShell
      loading={current.isLoading}
      refreshing={current.isRefetching}
      onRefresh={() => void current.refetch()}
      error={current.error}
      empty={
        (tab === "schedule" && schedule.data?.length === 0) ||
        (tab === "swap" && swaps.data?.items.length === 0)
      }
      emptyText={t(tab === "swap" ? "shifts.noSwap" : "shifts.noShift")}
      headerExtra={
        <View style={styles.header}>
          <Chips<Tab>
            value={tab}
            onChange={(x) => {
              setTab(x);
              setSwapping(null);
            }}
            options={[
              { value: "schedule", label: t("shifts.schedule") },
              { value: "register", label: t("shifts.register") },
              {
                value: "swap",
                label: waiting
                  ? `${t("shifts.swap")} (${waiting})`
                  : t("shifts.swap"),
              },
            ]}
          />
          {swapping ? (
            <SwapForm shift={swapping} onClose={() => setSwapping(null)} />
          ) : null}
        </View>
      }
    >
      {tab === "schedule" ? (
        (schedule.data ?? []).map((x) => (
          <MoreCard key={x.workDate}>
            <View style={styles.row}>
              <View style={styles.grow}>
                <Text style={[styles.title, { color: theme.textMain }]}>
                  {weekday(x.workDate, t)}, {formatDisplayDate(x.workDate)}
                </Text>
                <Text style={[styles.meta, { color: theme.textSecondary }]}>
                  {x.name}, {x.start.slice(11, 16)} - {x.end.slice(11, 16)}
                </Text>
              </View>
              {x.shiftMasterId ? (
                <ActionButton
                  tone="plain"
                  label={t("shifts.askSwap")}
                  onPress={() => setSwapping(x)}
                />
              ) : null}
            </View>
          </MoreCard>
        ))
      ) : tab === "register" ? (
        <RegisterTab />
      ) : (
        (swaps.data?.items ?? []).map((x) => <SwapCard key={x.id} swap={x} />)
      )}
    </MoreListShell>
  );
}

function RegisterTab() {
  const theme = Colors[useThemeStore((s) => s.theme)];
  const { t } = useLanguageStore();
  const [shiftId, setShiftId] = useState<string | null>(null);
  const [dates, setDates] = useState<string[]>([]);
  const shifts = useApiQuery<ShiftOption[]>(paths.shifts);
  const mine = useApiQuery<Registration[]>(paths.myRegistrations, {
    from: day(0),
    to: day(30),
  });
  const register = useApiAction<
    { shiftMasterId: string; dates: string[] },
    number
  >(paths.register, refresh);
  const cancel = useApiAction<{ id: string }>(
    paths.cancelRegistration,
    refresh,
  );

  return (
    <View style={styles.header}>
      <FormBox>
        <Text style={{ color: theme.textSecondary, lineHeight: 20 }}>
          {t("shifts.registerHint")}
        </Text>
        <View>
          <Label>{t("shifts.shift")}</Label>
          <Chips
            value={shiftId}
            onChange={setShiftId}
            options={(shifts.data ?? []).map((x) => ({
              value: x.id,
              label: `${x.name} (${x.startTime.slice(0, 5)} - ${x.endTime.slice(0, 5)})`,
            }))}
          />
        </View>
        <View>
          <Label>{t("shifts.days")}</Label>
          <View style={styles.days}>
            {Array.from({ length: DAYS }, (_, i) => day(i + 1)).map((x) => {
              const active = dates.includes(x);
              return (
                <Text
                  key={x}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: active }}
                  onPress={() =>
                    setDates((old) =>
                      active ? old.filter((d) => d !== x) : [...old, x],
                    )
                  }
                  style={[
                    styles.day,
                    {
                      color: active ? "#fff" : theme.textMain,
                      backgroundColor: active
                        ? theme.primary
                        : theme.background,
                      borderColor: active ? theme.primary : theme.border,
                    },
                  ]}
                >
                  {weekday(x, t)}
                  {"\n"}
                  {formatDisplayDate(x).slice(0, 5)}
                </Text>
              );
            })}
          </View>
        </View>
        <ActionButton
          label={t("shifts.sendRegister")}
          disabled={!shiftId || dates.length === 0}
          loading={register.isPending}
          onPress={() =>
            register.mutate(
              { shiftMasterId: shiftId!, dates },
              {
                onSuccess: () => {
                  setDates([]);
                  showToastSuccess(t("shifts.registered"));
                },
              },
            )
          }
        />
      </FormBox>
      {(mine.data ?? []).map((x) => (
        <MoreCard key={x.id}>
          <View style={styles.row}>
            <View style={styles.grow}>
              <Text style={[styles.title, { color: theme.textMain }]}>
                {weekday(x.workDate, t)}, {formatDisplayDate(x.workDate)}
              </Text>
              <Text style={[styles.meta, { color: theme.textSecondary }]}>
                {x.shiftName}, {x.startTime.slice(0, 5)} -{" "}
                {x.endTime.slice(0, 5)}
              </Text>
            </View>
            {x.status === "PENDING" ? (
              <ActionButton
                tone="danger"
                label={t("shifts.cancel")}
                disabled={cancel.isPending}
                onPress={() => cancel.mutate({ id: x.id })}
              />
            ) : (
              <StatusTag
                status={x.status}
                label={t(`shifts.status_${x.status}`)}
              />
            )}
          </View>
        </MoreCard>
      ))}
    </View>
  );
}

type Mode = "cover" | "same" | "other";

function SwapForm({ shift, onClose }: { shift: Shift; onClose: () => void }) {
  const theme = Colors[useThemeStore((s) => s.theme)];
  const { t } = useLanguageStore();
  const [mode, setMode] = useState<Mode>("cover");
  const [backDate, setBackDate] = useState(shift.workDate);
  const [peerId, setPeerId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const peerDate = mode === "other" ? backDate : shift.workDate;
  const peers = useApiQuery<Peer[]>(paths.peers, { workDate: peerDate });
  const create = useApiAction(paths.createSwap, refresh);
  // Làm thay thì người kia phải rảnh, đổi ca thì người kia phải có ca
  const options = (peers.data ?? []).filter(
    (x) => !!x.shiftText === (mode !== "cover"),
  );

  return (
    <FormBox>
      <Text style={[styles.title, { color: theme.textMain }]}>
        {t("shifts.swapTitle", { d: formatDisplayDate(shift.workDate) })}
      </Text>
      <Chips<Mode>
        value={mode}
        onChange={(x) => {
          setMode(x);
          setPeerId(null);
        }}
        options={[
          { value: "cover", label: t("shifts.modeCover") },
          { value: "same", label: t("shifts.modeSame") },
          { value: "other", label: t("shifts.modeOther") },
        ]}
      />
      {mode === "other" ? (
        <DateField
          value={backDate}
          label={t("shifts.backDate")}
          minDate={day(0)}
          maxDate={day(90)}
          onChange={(x) => {
            setBackDate(x);
            setPeerId(null);
          }}
        />
      ) : null}
      <View>
        <Label>{t("shifts.peer")}</Label>
        {options.length ? (
          <Chips
            value={peerId}
            onChange={setPeerId}
            options={options.map((x) => ({
              value: x.employeeId,
              label: [x.name ?? x.code, x.shiftText].filter(Boolean).join(", "),
            }))}
          />
        ) : (
          <Text style={{ color: theme.textSecondary }}>
            {t(peers.isLoading ? "phaseM.loading" : "shifts.noPeer")}
          </Text>
        )}
      </View>
      <Field
        label={t("shifts.reason")}
        value={reason}
        onChangeText={setReason}
        multiline
      />
      <View style={styles.actions}>
        <ActionButton
          grow
          tone="plain"
          label={t("common.cancel")}
          onPress={onClose}
        />
        <ActionButton
          grow
          label={t("shifts.sendSwap")}
          disabled={!peerId || !reason.trim()}
          loading={create.isPending}
          onPress={() =>
            create.mutate(
              {
                workDate: shift.workDate,
                peerEmployeeId: peerId,
                peerWorkDate: mode === "cover" ? null : peerDate,
                reason,
              },
              {
                onSuccess: () => {
                  showToastSuccess(t("shifts.swapSent"));
                  onClose();
                },
              },
            )
          }
        />
      </View>
    </FormBox>
  );
}

function SwapCard({ swap }: { swap: Swap }) {
  const theme = Colors[useThemeStore((s) => s.theme)];
  const { t } = useLanguageStore();
  const respond = useApiAction<{ id: string; accept: boolean }>(
    paths.respondSwap,
    refresh,
  );
  const cancel = useApiAction<{ id: string }>(paths.cancelSwap, refresh);
  const line = (name?: string, date?: string | null, text?: string | null) =>
    [name, date ? formatDisplayDate(date) : t("shifts.dayOff"), text]
      .filter(Boolean)
      .join(", ");

  return (
    <MoreCard>
      <StatusTag
        status={swap.status}
        label={t(`shifts.status_${swap.status}`)}
      />
      <Text style={[styles.title, styles.gap, { color: theme.textMain }]}>
        {line(swap.employeeName, swap.workDate, swap.shiftText)}
      </Text>
      <Text style={[styles.meta, { color: theme.textMain }]}>
        {swap.peerWorkDate
          ? t("shifts.swapWith", {
              x: line(swap.peerName, swap.peerWorkDate, swap.peerShiftText),
            })
          : t("shifts.coveredBy", { x: swap.peerName ?? "" })}
      </Text>
      <Text style={[styles.meta, { color: theme.textSecondary }]}>
        {swap.reviewNote || swap.reason}
      </Text>
      {swap.waitingForMe ? (
        <View style={[styles.actions, styles.gap]}>
          <ActionButton
            grow
            tone="danger"
            label={t("shifts.decline")}
            disabled={respond.isPending}
            onPress={() => respond.mutate({ id: swap.id, accept: false })}
          />
          <ActionButton
            grow
            label={t("shifts.accept")}
            loading={respond.isPending}
            onPress={() => respond.mutate({ id: swap.id, accept: true })}
          />
        </View>
      ) : swap.isMine && ["WAITING_PEER", "SUBMITTED"].includes(swap.status) ? (
        <View style={styles.gap}>
          <ActionButton
            tone="danger"
            label={t("shifts.cancelSwap")}
            disabled={cancel.isPending}
            onPress={() =>
              showConfirm({
                title: t("common.confirm"),
                message: t("shifts.cancelSwapConfirm"),
                variant: "confirm",
                buttons: [
                  { text: t("common.close"), style: "cancel" },
                  {
                    text: t("shifts.cancelSwap"),
                    style: "destructive",
                    onPress: () => cancel.mutate({ id: swap.id }),
                  },
                ],
              })
            }
          />
        </View>
      ) : null}
    </MoreCard>
  );
}

function weekday(date: string, t: (key: string) => string): string {
  return t(`shifts.day_${parseWorkDate(date).getDay()}`);
}

const styles = StyleSheet.create({
  header: { gap: 14, marginBottom: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  grow: { flex: 1 },
  title: { fontSize: 15, fontWeight: "700" },
  meta: { fontSize: 14, marginTop: 4, lineHeight: 20 },
  gap: { marginTop: 10 },
  days: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  day: {
    width: 62,
    paddingVertical: 8,
    borderWidth: 1,
    borderRadius: 10,
    textAlign: "center",
    fontSize: 13,
    overflow: "hidden",
  },
  actions: { flexDirection: "row", gap: 10 },
});
