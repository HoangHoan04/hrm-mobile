import { Button } from "@/components/ui/button/Button";
import { InputOtp } from "@/components/ui/input/InputOtp";
import { InputPassword } from "@/components/ui/input/InputPassword";
import { Colors } from "@/constants/common/Colors";
import { getApiErrorMessage } from "@/features/common";
import { showToastError, showToastSuccess } from "@/helper/ToastEventEmitter";
import { rootApi } from "@/services";
import { endpoints } from "@/services/api/endpoints";
import { useLanguageStore } from "@/store/languageStore";
import { useThemeStore } from "@/store/themeStore";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useState } from "react";
import { Linking, StyleSheet, Text, View } from "react-native";

const QUERY_KEY = ["auth", "twoFactorEnabled"];
const quiet = { skipErrorToast: true } as any;

export function TwoFactorCard() {
  const theme = Colors[useThemeStore((s) => s.theme)];
  const { t } = useLanguageStore();
  const queryClient = useQueryClient();
  const [setup, setSetup] = useState<{
    secret: string;
    otpAuthUri: string;
  } | null>(null);
  const [turningOff, setTurningOff] = useState(false);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");

  const { data: enabled } = useQuery<boolean>({
    queryKey: QUERY_KEY,
    queryFn: async () =>
      !!(await rootApi.get(endpoints.auth.me, quiet)).data?.twoFactorEnabled,
  });

  const onError = (error: unknown) => {
    setCode("");
    showToastError(getApiErrorMessage(error, "phaseM.security.failed"));
  };

  const start = useMutation({
    mutationFn: async () =>
      (await rootApi.post(endpoints.auth.twoFactorSetup, {}, quiet)).data,
    onSuccess: setSetup,
    onError,
  });

  const change = useMutation({
    mutationFn: (enable: boolean) =>
      rootApi.post(
        enable
          ? endpoints.auth.twoFactorEnable
          : endpoints.auth.twoFactorDisable,
        enable ? { code } : { code, password },
        quiet,
      ),
    onSuccess: (_result, enable) => {
      queryClient.setQueryData(QUERY_KEY, enable);
      setSetup(null);
      setTurningOff(false);
      setCode("");
      setPassword("");
      showToastSuccess(
        t(
          enable
            ? "phaseM.security.twoFactorEnabled"
            : "phaseM.security.twoFactorDisabled",
        ),
      );
    },
    onError,
  });

  const openAuthenticator = () => {
    Linking.openURL(setup!.otpAuthUri).catch(() =>
      showToastError(t("phaseM.security.twoFactorNoApp")),
    );
  };

  const hint = [styles.desc, { color: theme.textSecondary }];

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.cardBg, borderColor: theme.border },
      ]}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.textMain }]}>
          {t("phaseM.security.twoFactor")}
        </Text>
        {enabled !== undefined ? (
          <Text
            style={{
              fontSize: 12,
              fontWeight: "700",
              color: enabled ? theme.success : theme.textSecondary,
            }}
          >
            {t(
              enabled
                ? "phaseM.security.twoFactorOn"
                : "phaseM.security.twoFactorOff",
            )}
          </Text>
        ) : null}
      </View>
      <Text style={hint}>{t("phaseM.security.twoFactorDesc")}</Text>

      {enabled === false && !setup ? (
        <Button
          label={t("phaseM.security.twoFactorSetup")}
          isLoading={start.isPending}
          onPress={() => start.mutate()}
        />
      ) : null}

      {enabled === false && setup ? (
        <>
          <Text style={hint}>{t("phaseM.security.twoFactorStep1")}</Text>
          <Button
            variant="outline"
            label={t("phaseM.security.twoFactorOpenApp")}
            onPress={openAuthenticator}
          />
          <Text selectable style={[styles.secret, { color: theme.textMain }]}>
            {setup.secret}
          </Text>
          <Text style={hint}>{t("phaseM.security.twoFactorStep2")}</Text>
          <InputOtp value={code} onChangeText={setCode} />
          <Button
            label={t("phaseM.security.twoFactorEnable")}
            isDisabled={code.length !== 6}
            isLoading={change.isPending}
            onPress={() => change.mutate(true)}
          />
        </>
      ) : null}

      {enabled && !turningOff ? (
        <Button
          variant="outline"
          status="danger"
          label={t("phaseM.security.twoFactorDisable")}
          onPress={() => setTurningOff(true)}
        />
      ) : null}

      {enabled && turningOff ? (
        <>
          <Text style={hint}>{t("phaseM.security.twoFactorDisableHint")}</Text>
          <InputPassword
            value={password}
            onChangeText={setPassword}
            placeholder={t("login.passwordPlaceholder")}
          />
          <InputOtp value={code} onChangeText={setCode} />
          <Button
            status="danger"
            label={t("phaseM.security.twoFactorDisable")}
            isDisabled={code.length !== 6 || !password}
            isLoading={change.isPending}
            onPress={() => change.mutate(false)}
          />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 12 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: { fontSize: 14, fontWeight: "800" },
  desc: { fontSize: 12, lineHeight: 18 },
  secret: { fontSize: 15, letterSpacing: 1, textAlign: "center" },
});
