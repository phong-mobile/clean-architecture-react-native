---
name: rn-asset-optimization
description: Audit và tối ưu asset cho ứng dụng React Native / Expo (ưu tiên SVG thuần vector, sau đó WebP; âm thanh M4A/MP3 không ảnh bìa; Lottie .lottie) theo nguyên tắc kiểm tra trước, ghi sau. Quét đồng bộ assets/, src/shared/assets/ và src/features/*/presentation/assets/. Dùng khi thêm/đổi asset, review PR có asset, hoặc tối ưu dung lượng bundle.
---

# React Native Asset Optimization

## Nguyên tắc

- **Kiểm tra trước, ghi sau.** Mọi script mặc định chạy `--check` và không sửa file nào.
- **Không convert bừa.** Chỉ tối ưu file ≥ 10KB và tiết kiệm ≥ 15%. Không đổi định dạng chỉ để "cho đồng bộ".
- **Chất lượng hình ảnh/âm thanh do con người quyết định:** kiểm tra trên thiết bị thật (iOS & Android, phone & tablet) trước khi commit.
- AI **không** tự chạy `--write` khi người dùng chưa đồng ý danh sách ứng viên.
- Bản gốc chuyển vào `assets/recycle_bin/` (bằng `--recycle` dùng `git mv`, không xóa hẳn khi chưa yêu cầu; không được import ở bất kỳ `index.ts` nào nên Metro không đóng gói vào bundle).

## Phạm vi thư mục asset trong React Native

Script tự động quét toàn bộ các thư mục asset của dự án (bỏ qua `assets/recycle_bin/`):
- `assets/` — icon, splash screen của Expo (`app.config.ts`) — **không đổi định dạng** `icon.png`, `splash-icon.png`, `android-icon-*.png`, `favicon.png` vì Expo/native yêu cầu PNG.
- `src/shared/assets/` — logo, icon hệ thống, illustration, Lottie, audio dùng chung toàn app (export qua `src/shared/assets/index.ts`).
- `src/features/*/presentation/assets/` — asset riêng của từng feature (export qua `presentation/assets/index.ts`).

## Thứ tự ưu tiên ảnh

1. **SVG thuần vector** (không chứa `<image>` hay `data:image/...`) — lựa chọn số 1 cho icon/illustration đơn giản.
   - Nếu SVG vector **> 250KB** (nhiều anchor points / gradient lưới gây jank CPU khi `react-native-svg` render): tối ưu bằng `svgo` hoặc xuất sang **WebP**.
2. **WebP**: nếu không có SVG, SVG giả (bọc raster), hoặc SVG quá nặng. Kích thước tối đa ~3x kích thước logic hiển thị.

Không tác động:
- Icon/splash hệ thống của Expo (`assets/icon.png`, `assets/splash-icon.png`, `assets/android-icon-*.png`, `assets/favicon.png`).
- GIF, JPG/JPEG, WebP đã tối ưu, SVG thuần vector < 250KB.
- Mọi file < 10KB.

## Quy trình

### 1. Audit (chỉ đọc)

```bash
S=.agents/skills/rn-asset-optimization/scripts

python3 $S/audit_assets.py                                           # Quét tổng thể (size, fake SVG, PNG, audio, Lottie)
python3 $S/audit_assets.py --duplicates                              # Phát hiện trùng 100% byte (SHA-256) & tương đồng thị giác (dHash)
python3 $S/audit_assets.py --check-file src/shared/assets/banner.png # Kiểm tra nhanh 1 file mới chuẩn bị thêm
python3 $S/audit_assets.py --unused                                  # Gợi ý asset chưa thấy tham chiếu trong src/ hoặc app.config.ts
```

### 2. So sánh ứng viên (`--check`)

```bash
S=.agents/skills/rn-asset-optimization/scripts

bash $S/optimize_images.sh src/shared/assets
bash $S/optimize_audio.sh src/shared/assets
node $S/optimize_lottie.cjs src/shared/assets
```

Công cụ cần có: `brew install webp ffmpeg`. Riêng Lottie cài 1 lần vào cache ngoài repo:
```bash
npm i --prefix ~/.cache/rn-agents @lottiefiles/dotlottie-io@0.0.4
```

### 3. Ghi (chỉ sau khi người dùng đồng ý)

```bash
bash $S/optimize_images.sh --write --recycle src/shared/assets/banner.png
bash $S/optimize_audio.sh --write --strip-art src/shared/assets/sfx.mp3
bash $S/optimize_audio.sh --write --allow-lossy-transcode --recycle src/shared/assets/bgm.mp3
node $S/optimize_lottie.cjs --write --recycle src/shared/assets/loading.json
```

### 4. Sau khi thay

1. Cập nhật đường dẫn trong `assets/index.ts` tương ứng (`require('./banner.webp')` thay cho `.png`, hoặc chuyển component từ SVG sang `AppImage` nếu tách SVG giả).
2. Chạy `make check` và test trực tiếp trên cả iOS + Android (chú ý hỗ trợ WebP/M4A/dotLottie của thư viện đang dùng).
3. Ghi dung lượng trước/sau vào mô tả PR/MR.

## Rule cho asset mới (dùng khi review PR)

- `🔴` **Không trùng lặp:** cấm commit asset trùng 100% byte (SHA-256) hoặc tương đồng hình ảnh ≥ 97% (dHash) với asset đã có sẵn.
- `🟠` **SVG giả (chứa `<image>` / `data:image/...`):** yêu cầu designer xuất lại vector thuần hoặc dùng WebP.
- `🟡` **Quá khổ:** SVG vector > 250KB, ảnh raster > 500KB, Lottie JSON > 300KB.
- `🟡` PNG mới ≥ 10KB (trừ icon/splash hệ thống Expo): gợi ý kiểm tra chuyển sang WebP.
- Tên file `snake_case` hoặc `kebab-case`, không dấu, không khoảng trắng, không commit `.DS_Store`.
