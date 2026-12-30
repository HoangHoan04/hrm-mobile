import { BiometricGate } from "@/components/auth/BiometricGate";
import { AppDrawer } from "@/components/layout/drawer";
import { ConfirmContainer } from "@/components/ui/confirm";
import { ToastContainer } from "@/components/ui/Toast";
import { Colors } from "@/constants/common/Colors";
import { useOfflinePunchSync } from "@/features/attendance/hooks/useOfflinePunchSync";
import { usePushNotifications } from "@/features/notifications/usePushNotifications";
import { useAuthStore } from "@/store/authStore";
import { useLanguageStore } from "@/store/languageStore";
import { useThemeStore } from "@/store/themeStore";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Slot, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useMemo } from "react";
import { ActivityIndicator, Image, Text, View } from "react-native";

const queryClient = new QueryClient();

/** Việc chạy nền của một phiên đăng nhập. */
function SessionTasks() {
  useOfflinePunchSync();
  usePushNotifications();

  // Đăng xuất thì bỏ dữ liệu đã tải, người đăng nhập sau không thấy dữ liệu của người trước.
  useEffect(() => () => queryClient.clear(), []);

  return <BiometricGate />;
}

function isRouteReady(
  segments: string[],
  isAuthenticated: boolean,
  onboardingCompleted: boolean,
): boolean {
  const group = segments[0];
  const screen = segments[1];
  const inAuthGroup = group === "(auth)";
  const inTabsGroup = group === "(tabs)";
  const inMoreGroup = group === "more";

  if (!onboardingCompleted) {
    return inAuthGroup && screen === "onboarding";
  }

  if (isAuthenticated) {
    return inTabsGroup || inMoreGroup;
  }

  return inAuthGroup && (screen === "login" || screen === "forgot-password");
}

export default function RootLayout() {
  const isInitialized = useAuthStore((s) => s.isInitialized);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const onboardingCompleted = useAuthStore((s) => s.onboardingCompleted);
  const initializeAuth = useAuthStore((s) => s.initializeAuth);

  const initLanguage = useLanguageStore((s) => s.initLanguage);
  const initTheme = useThemeStore((s) => s.initTheme);
  const appTheme = useThemeStore((s) => s.theme);

  const segments = useSegments() as string[];
  const router = useRouter();

  const theme = Colors[appTheme];
  const statusBarStyle = appTheme === "dark" ? "light" : "dark";

  const routeReady = useMemo(
    () =>
      isInitialized &&
      isRouteReady(segments, isAuthenticated, onboardingCompleted),
    [isInitialized, segments, isAuthenticated, onboardingCompleted],
  );

  useEffect(() => {
    initializeAuth();
    initLanguage();
    initTheme();
  }, []);

  useEffect(() => {
    if (!isInitialized) return;

    const inAuthGroup = segments[0] === "(auth)";
    const isOnboarding = segments[1] === "onboarding";
    const isLogin = segments[1] === "login";

    if (!onboardingCompleted) {
      if (!isOnboarding) {
        router.replace("/(auth)/onboarding");
      }
      return;
    }

    if (isAuthenticated) {
      if (inAuthGroup) {
        router.replace("/(tabs)");
      }
      return;
    }

    if (!isLogin && !(inAuthGroup && segments[1] === "forgot-password")) {
      router.replace("/(auth)/login");
    }
  }, [isInitialized, isAuthenticated, onboardingCompleted, segments]);

  if (!routeReady) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.background }}>
        <StatusBar style={statusBarStyle} />
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
            padding: 24,
          }}
        >
          <Text
            style={{
              fontSize: 32,
              fontWeight: "bold",
              color: theme.primary,
              marginBottom: 24,
            }}
          >
            THOHO HRM
          </Text>
          <Image
            source={require("@/assets/images/icon.png")}
            style={{ width: 120, height: 120, borderRadius: 27 }}
            accessibilityIgnoresInvertColors
          />
        </View>

        <View style={{ paddingBottom: 48, alignItems: "center", gap: 12 }}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text
            style={{
              fontSize: 12,
              color: theme.textSecondary,
              letterSpacing: 1,
            }}
          >
            VERSION 1.0.0
          </Text>
        </View>
      </View>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style={statusBarStyle} />
      <Slot />
      {isAuthenticated ? <AppDrawer /> : null}
      {isAuthenticated ? <SessionTasks /> : null}
      <ToastContainer />
      <ConfirmContainer />
    </QueryClientProvider>
  );
}
