import { ConfigContext, ExpoConfig } from "expo/config";

// Bản phát hành chỉ gọi API qua HTTPS.
const isProduction = process.env.EXPO_PUBLIC_APP_VARIANT === "production";

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: process.env.EXPO_PUBLIC_APP_NAME || "THOHO HRM",
  slug: "thoho-hrm-mobile",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./src/assets/images/icon.png",
  scheme: "hrmmobile",
  userInterfaceStyle: "light",
  androidStatusBar: {
    barStyle: "dark-content",
    backgroundColor: "#ffffff",
    translucent: true,
  },
  newArchEnabled: true,
  splash: {
    image: "./src/assets/images/splash-icon.png",
    resizeMode: "contain",
    backgroundColor: "#ffffff",
  },
  ios: {
    supportsTablet: true,
    bundleIdentifier: process.env.EXPO_PUBLIC_BUNDLE_ID || "com.hrm.mobile",
    infoPlist: {
      NSAppTransportSecurity: {
        NSAllowsArbitraryLoads: !isProduction,
      },
      NSLocationWhenInUseUsageDescription:
        "Cho phép THOHO HRM truy cập vị trí để chấm công GPS tại chi nhánh.",
    },
  },
  android: {
    adaptiveIcon: {
      foregroundImage: "./src/assets/images/adaptive-icon.png",
      backgroundColor: "#2352E0",
    },
    predictiveBackGestureEnabled: false,
    package: process.env.EXPO_PUBLIC_BUNDLE_ID || "com.hrm.mobile",
    // @ts-ignore
    usesCleartextTraffic: !isProduction,
    permissions: [
      "ACCESS_COARSE_LOCATION",
      "ACCESS_FINE_LOCATION",
      "INTERNET",
      "ACCESS_NETWORK_STATE",
    ],
  },
  web: {
    bundler: "metro",
    output: "static",
    favicon: "./src/assets/images/favicon.png",
  },
  // Mã dự án EAS, cần để lấy mã nhận thông báo đẩy của máy. Chưa đặt thì app vẫn chạy, chỉ không có thông báo đẩy.
  extra: {
    ...config.extra,
    eas: { projectId: process.env.EAS_PROJECT_ID },
  },
  plugins: [
    "expo-router",
    [
      "expo-local-authentication",
      {
        faceIDPermission: "Cho phép dùng Face ID để mở khóa THOHO HRM.",
      },
    ],
    ["expo-notifications", { color: "#2352E0", defaultChannel: "default" }],
    "expo-secure-store",
    [
      "expo-location",
      {
        locationWhenInUsePermission:
          "Cho phép THOHO HRM truy cập vị trí để chấm công GPS tại chi nhánh.",
      },
    ],
    [
      "expo-image-picker",
      {
        photosPermission:
          "Cho phép truy cập thư viện ảnh để tải avatar và tài liệu lên.",
        cameraPermission: "Cho phép truy cập camera để chụp ảnh tải lên.",
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
});
