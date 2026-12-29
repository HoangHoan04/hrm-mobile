<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
  <img src=".github/assets/logo.svg" alt="THOHO HRM" height="72">
</picture>

# THOHO HRM Mobile

Ứng dụng di động của **THOHO HRM**, phân hệ nhân sự trong bộ THOHO ERP. Nhân viên dùng để chấm công, xin nghỉ, xem lương; quản lý dùng để duyệt đơn và theo dõi nhóm.

Viết bằng Expo SDK 58, React Native 0.88 và Expo Router, có tiếng Việt và tiếng Anh, giao diện sáng và tối. Gọi API của [thoho-hrm-api](https://github.com/HoangHoan04/hrm-api); phòng nhân sự quản lý dữ liệu ở [thoho-hrm-admin](https://github.com/HoangHoan04/hrm-admin).

## Tính năng

| Màn hình         | Việc làm được                                                                                                     |
| ---------------- | ----------------------------------------------------------------------------------------------------------------- |
| Trang chủ        | Vào ca, ra ca bằng GPS; ca và trạng thái hôm nay; truy cập nhanh                                                  |
| Bảng công        | Giờ công lũy kế, lịch công theo tháng, lọc đi muộn, về sớm, vắng; gửi khiếu nại công kèm ảnh                      |
| Đơn từ           | Quỹ phép còn lại, tạo đơn nghỉ cả ngày hoặc nửa ngày, đính kèm tệp, hủy đơn, duyệt hoặc từ chối đơn của nhân viên |
| Bảng lương       | Thực nhận, thu nhập, khấu trừ, so với kỳ trước, lịch sử, mở phiếu lương                                           |
| Cá nhân          | Hồ sơ, đổi ảnh đại diện, cập nhật liên hệ, đổi mật khẩu                                                           |
| Tăng ca          | Tạo và theo dõi đơn tăng ca                                                                                       |
| Quản lý nhóm     | Tổng quan quản lý, chấm công nhóm, lịch nghỉ của nhóm, hộp thư duyệt                                              |
| Hồ sơ và công ty | Hợp đồng, giấy tờ, danh bạ, sơ đồ tổ chức, tin tức                                                                |
| Phát triển       | Mục tiêu và kết quả KPI, đánh giá 360, khóa học và bài trắc nghiệm, lịch phỏng vấn                                |

Nhân viên đăng nhập bằng email công ty. Tài khoản do phòng nhân sự cấp và phải có quyền dùng ứng dụng di động. Quên mật khẩu thì nhận mã OTP qua email.

### Chưa có

- **Mở khóa bằng sinh trắc học**: đã có nút và màn hình cài đặt nhưng chưa cài thư viện `expo-local-authentication`, nên ứng dụng chưa kiểm tra vân tay hay khuôn mặt.
- **Xác thực hai bước**: ứng dụng chưa có bước nhập mã, tài khoản đã bật tính năng này chưa đăng nhập được trên điện thoại.
- **Thông báo đẩy** và chấm công khi mất mạng.

## Chạy trên máy

Cần Node.js, Yarn, `thoho-hrm-api` đang chạy ở cổng 5036 và Android Studio hoặc Xcode.

```bash
cp .env.example .env
yarn install
yarn local:dev:android      # hoặc yarn local:dev:ios trên macOS
```

Dùng Yarn vì `package-lock.json` trong repo đã cũ so với `package.json`, `npm ci` sẽ báo lỗi.

Khi phát triển, ứng dụng tự lấy địa chỉ IP của máy đang chạy Metro và gọi API ở cổng 5036 trên máy đó. Điện thoại thật phải cùng mạng với máy tính. `EXPO_PUBLIC_API` chỉ dùng khi không xác định được địa chỉ này.

Lệnh `yarn start` và các lệnh `start:*` chạy với `--dev-client`. Muốn dùng development build đầy đủ thì cài thêm `expo-dev-client`, hiện chưa có trong `package.json`.

## Cấu hình

| Biến                      | Ý nghĩa                                                                                      |
| ------------------------- | -------------------------------------------------------------------------------------------- |
| `EXPO_PUBLIC_API`         | Địa chỉ API, gồm cả `/api/v1`. **Bắt buộc với bản phát hành**, thiếu thì ứng dụng không chạy |
| `EXPO_PUBLIC_APP_NAME`    | Tên ứng dụng                                                                                 |
| `EXPO_PUBLIC_BUNDLE_ID`   | Mã ứng dụng trên Android và iOS                                                              |
| `EXPO_PUBLIC_APP_VARIANT` | Môi trường: `development`, `staging`, `production`                                           |

Mẫu cho staging và production trong `.env.example` đang ghi `/api`, cần sửa thành `/api/v1`.

## Đóng gói

Các lệnh `distribution:*`, `ota:*` và `submit:*` dùng dịch vụ EAS của Expo. Repo chưa có `eas.json` và mã dự án EAS, nên phải chạy `npx eas init`, `npx eas build:configure` và khai báo các profile `dev`, `staging`, `production` trước.

`app.config.ts` đang cho phép gọi HTTP không mã hóa để tiện phát triển (`usesCleartextTraffic`, `NSAllowsArbitraryLoads`). Nên tắt ở bản phát hành và dùng HTTPS.

## Cấu trúc

```
app/                 # Expo Router: mỗi file là một màn hình
├── (auth)/          # giới thiệu, đăng nhập, quên mật khẩu
├── (tabs)/          # trang chủ, bảng công, đơn từ, bảng lương, cá nhân
└── more/            # tăng ca, duyệt đơn, đào tạo, hiệu suất, danh bạ…
src/
├── features/        # truy vấn và thao tác theo nghiệp vụ
├── components/      # thành phần giao diện
├── services/        # gọi API, tự làm mới token, lưu trữ an toàn
├── store/           # trạng thái đăng nhập, ngôn ngữ, giao diện (Zustand)
├── constants/       # màu, mã quyền, trạng thái
└── i18n/            # vi.ts, en.ts
```

Định dạng mã nguồn bằng `yarn format`, kiểm tra bằng `yarn format:check`.

## Các phân hệ khác trong bộ THOHO ERP

- Core Platform: [thoho-core-api](https://github.com/HoangHoan04/coreplatform-api), [thoho-core-admin](https://github.com/HoangHoan04/coreplatform-admin)
- CRM: [thoho-crm-api](https://github.com/HoangHoan04/crm-api), [thoho-crm-admin](https://github.com/HoangHoan04/crm-admin), [thoho-crm-mobile](https://github.com/HoangHoan04/crm-mobile)
- WMS: [thoho-wms-api](https://github.com/HoangHoan04/wms-api), [thoho-wms-admin](https://github.com/HoangHoan04/wms-admin)
