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

### Đăng nhập và bảo mật

- **Xác thực hai bước**: bật, tắt ở Mở rộng → Bảo mật. Tài khoản đã bật thì nhập thêm mã 6 số khi đăng nhập.
- **Mở khóa bằng sinh trắc học**: bật ở cùng màn hình. Ứng dụng hỏi vân tay hoặc khuôn mặt khi mở và khi quay lại sau hơn một phút. Ứng dụng không lưu mật khẩu.

### Chấm công khi mất mạng

Lượt vào ca, ra ca được lưu trên máy cùng giờ bấm và vị trí, rồi tự gửi khi có mạng. Máy chủ nhận gửi bù trong 24 giờ và ghi chú vào bảng công. Lượt bị từ chối (ngoài phạm vi, quá 24 giờ) sẽ hiện thông báo; nhân viên gửi khiếu nại công nếu cần.

### Thông báo đẩy

Báo kết quả duyệt đơn, phiếu lương, hợp đồng và tin tức; bấm vào thì mở đúng màn hình. Chọn loại muốn nhận ở Mở rộng → Cài đặt thông báo. Để dùng được cần:

1. Chạy `npx eas init` rồi đặt mã dự án vào biến `EAS_PROJECT_ID`.
2. Khai khóa FCM (Android) và APNs (iOS) bằng `npx eas credentials`.
3. Cài bản build lên điện thoại thật. Expo Go trên Android và máy ảo không nhận được thông báo đẩy.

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
| `EAS_PROJECT_ID`          | Mã dự án EAS, cần cho thông báo đẩy                                                          |
| `EXPO_PUBLIC_APP_VARIANT` | Môi trường: `development`, `staging`, `production`                                           |

## Đóng gói

Các lệnh `distribution:*`, `ota:*` và `submit:*` dùng dịch vụ EAS của Expo. Repo chưa có `eas.json` và mã dự án EAS, nên phải chạy `npx eas init`, `npx eas build:configure` và khai báo các profile `dev`, `staging`, `production` trước.

Khi `EXPO_PUBLIC_APP_VARIANT=production`, ứng dụng chỉ gọi API qua HTTPS. Các môi trường khác vẫn cho phép HTTP để tiện phát triển.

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

Định dạng mã nguồn bằng `yarn format`, kiểm tra bằng `yarn format:check`. Kiểm tra kiểu bằng `yarn typecheck`.

## Các phân hệ khác trong bộ THOHO ERP

- Core Platform: [thoho-core-api](https://github.com/HoangHoan04/coreplatform-api), [thoho-core-admin](https://github.com/HoangHoan04/coreplatform-admin)
- CRM: [thoho-crm-api](https://github.com/HoangHoan04/crm-api), [thoho-crm-admin](https://github.com/HoangHoan04/crm-admin), [thoho-crm-mobile](https://github.com/HoangHoan04/crm-mobile)
- WMS: [thoho-wms-api](https://github.com/HoangHoan04/wms-api), [thoho-wms-admin](https://github.com/HoangHoan04/wms-admin)
