import {
  DateInput,
  type DateInputProps,
} from "@/components/ui/input/DateInput";
import { Colors } from "@/constants/common/Colors";
import { useThemeStore } from "@/store/themeStore";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  type TextInputProps,
} from "react-native";

export type Option<T extends string = string> = { value: T; label: string };

/** Chọn một trong vài mục, bấm là chọn ngay. */
export function Chips<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Option<T>[];
  value: T | null;
  onChange: (value: T) => void;
}) {
  const theme = Colors[useThemeStore((s) => s.theme)];
  return (
    <View style={styles.chips}>
      {options.map((x) => {
        const active = x.value === value;
        return (
          <TouchableOpacity
            key={x.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            style={[
              styles.chip,
              {
                backgroundColor: active ? theme.primary : theme.background,
                borderColor: active ? theme.primary : theme.border,
              },
            ]}
            onPress={() => onChange(x.value)}
          >
            <Text
              style={{
                color: active ? "#fff" : theme.textMain,
                fontWeight: active ? "700" : "500",
              }}
            >
              {x.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export function Field({
  label,
  style,
  ...input
}: { label: string } & TextInputProps) {
  const theme = Colors[useThemeStore((s) => s.theme)];
  return (
    <View>
      <Text style={[styles.label, { color: theme.textSecondary }]}>
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={theme.textSecondary}
        style={[
          styles.input,
          {
            color: theme.textMain,
            borderColor: theme.border,
            backgroundColor: theme.background,
          },
          input.multiline ? styles.multiline : null,
          style,
        ]}
        {...input}
      />
    </View>
  );
}

export function Label({ children }: { children: React.ReactNode }) {
  const theme = Colors[useThemeStore((s) => s.theme)];
  return (
    <Text style={[styles.label, { color: theme.textSecondary }]}>
      {children}
    </Text>
  );
}

export function DateField({
  label,
  style,
  ...input
}: DateInputProps & { label: string }) {
  return (
    <View style={style}>
      <Label>{label}</Label>
      <DateInput label={label} {...input} />
    </View>
  );
}

export function FormBox({ children }: { children: React.ReactNode }) {
  const theme = Colors[useThemeStore((s) => s.theme)];
  return (
    <View
      style={[
        styles.box,
        { backgroundColor: theme.cardBg, borderColor: theme.border },
      ]}
    >
      {children}
    </View>
  );
}

type Tone = "primary" | "plain" | "danger";

export function ActionButton({
  label,
  onPress,
  tone = "primary",
  icon,
  loading,
  disabled,
  grow,
}: {
  label: string;
  onPress: () => void;
  tone?: Tone;
  icon?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  disabled?: boolean;
  grow?: boolean;
}) {
  const theme = Colors[useThemeStore((s) => s.theme)];
  const color =
    tone === "primary"
      ? "#fff"
      : tone === "danger"
        ? "#DC2626"
        : theme.textMain;
  return (
    <TouchableOpacity
      accessibilityRole="button"
      style={[
        styles.button,
        {
          backgroundColor: tone === "primary" ? theme.primary : theme.cardBg,
          borderColor:
            tone === "primary"
              ? theme.primary
              : tone === "danger"
                ? "#DC2626"
                : theme.border,
          opacity: disabled ? 0.5 : 1,
          flex: grow ? 1 : undefined,
        },
      ]}
      disabled={disabled || loading}
      onPress={onPress}
    >
      {loading ? (
        <ActivityIndicator color={color} size="small" />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={18} color={color} /> : null}
          <Text style={[styles.buttonText, { color }]}>{label}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

const statusColors: Record<string, [string, string]> = {
  APPROVED: ["#15803D", "#DCFCE7"],
  SCHEDULED: ["#15803D", "#DCFCE7"],
  PAID: ["#15803D", "#DCFCE7"],
  REJECTED: ["#B91C1C", "#FEE2E2"],
  CANCELLED: ["#475569", "#F1F5F9"],
  DRAFT: ["#475569", "#F1F5F9"],
};

export function StatusTag({
  status,
  label,
}: {
  status: string;
  label: string;
}) {
  const [color, backgroundColor] = statusColors[status] ?? [
    "#B45309",
    "#FEF3C7",
  ];
  return (
    <View style={[styles.tag, { backgroundColor }]}>
      <Text style={[styles.tagText, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  label: { fontSize: 13, fontWeight: "600", marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
  },
  multiline: { minHeight: 70, textAlignVertical: "top" },
  box: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 14 },
  button: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: { fontWeight: "700", fontSize: 14 },
  tag: {
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignSelf: "flex-start",
  },
  tagText: { fontSize: 12, fontWeight: "700" },
});
