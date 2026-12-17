# 🧪 TEST PLAN — SỔ THU CHI AI V8

- **Ngày lập:** 17/12/2026
- **Môi trường:** local (`file://` hoặc server tĩnh) + Firebase/Gemini/Telegram credential của chủ dự án
- **Ký hiệu kết quả:** ⬜ chưa chạy · ✅ pass · ❌ fail · ⚠️ pass có điều kiện/chưa kiểm chứng (thiếu credential)
- Cập nhật kết quả ngay sau khi chạy; không báo "hoàn tất" khi còn ⬜

---

## 1. SMOKE TEST NỀN TẢNG (chạy trước mỗi phase)

| TC | Kịch bản | Kết quả |
|---|---|---|
| TC-00 | Mở app, đăng nhập Google, refresh, logout, đăng nhập lại — dữ liệu user trước không còn trong UI | ⬜ |
| TC-00a | Console không có lỗi mới so với baseline | ⬜ |

## 2. PHASE 1 — ĐÚNG ĐẮN DỮ LIỆU & TỒN KHO

| TC | Kịch bản | Kết quả |
|---|---|---|
| TC-01 | Thêm/sửa/xóa thu chi; tổng thu/chi sau mỗi thao tác khớp danh sách | ⬜ |
| TC-02 | Thêm giao dịch thu chi có liên kết sản phẩm: giao dịch + tồn kho cùng thay đổi; ngắt mạng giữa chừng → không lệch (nguyên tử) | ⬜ |
| TC-03 | POS bán 1 sản phẩm: giao dịch, giá vốn snapshot, tồn kho đúng | ⬜ |
| TC-04 | **Oversell:** 2 tab/phiên cùng bán SP còn 1 đơn vị — chỉ 1 đơn thành công nếu cấm tồn âm | ⬜ |
| TC-05 | **Retry checkout:** bấm thanh toán 2 lần / retry sau mất mạng — chỉ 1 đơn, 1 lần trừ kho | ⬜ |
| TC-06 | Sửa/xóa giao dịch có kho: tồn kho hoàn/điều chỉnh đúng hướng, không cộng dồn | ⬜ |
| TC-07 | **Giá vốn lịch sử:** đổi giá nhập SP sau khi bán — báo cáo LN gộp giao dịch cũ KHÔNG đổi | ⬜ |
| TC-08 | **Timezone VN:** tạo giao dịch lúc 23:59 và 00:01 giờ VN, cuối tháng, cuối năm — ngày ghi nhận đúng | ⬜ |
| TC-09 | KPI: nhãn "Dòng tiền ròng" = tổng thu − tổng chi; "Doanh thu bán hàng" chỉ tính isPos; "LN gộp" = Σ(margin từng dòng hàng); số khớp drill-down danh sách | ⬜ |
| TC-10 | Số tiền: chiết khấu % ra số nguyên VND đúng quy tắc làm tròn, không số lẻ | ⬜ |

## 3. PHASE 2 — BẢO MẬT & AI AN TOÀN

| TC | Kịch bản | Kết quả |
|---|---|---|
| TC-11 | **XSS:** tên sản phẩm/ghi chú/tên khách chứa `<img onerror>` hoặc `<script>` — không thực thi, hiển thị dạng text | ⬜ |
| TC-12 | **XSS AI:** phản hồi AI chứa HTML/script — render an toàn, không thực thi | ⬜ |
| TC-13 | Gemini key: không còn xuất hiện trên URL query (kiểm Network tab); gọi bằng header | ⬜ |
| TC-14 | AI lỗi: API key sai / timeout / quota / mất mạng / response sai JSON — thông báo hữu ích, UI không treo, nội dung nhập giữ nguyên | ⬜ |
| TC-15 | Telegram: gửi test OK; lịch gửi chỉ đánh dấu đã gửi sau 200 OK; không gửi trùng (app mở + SW cùng chạy) | ⬜ |
| TC-16 | Token/key không xuất hiện trong console/log/toast | ⬜ |
| TC-17 | PWA offline: tắt mạng — app mở được, danh sách hiện từ cache, báo trạng thái offline | ⬜ |
| TC-18 | SW update: đổi version → không thiếu asset, không xóa dữ liệu người dùng | ⬜ |

## 4. PHASE 3 — UI/UX & RESPONSIVE

| TC | Kịch bản | Kết quả |
|---|---|---|
| TC-19 | Mở app → màn mặc định là **Tổng quan**; cài đặt đổi màn mặc định hoạt động | ⬜ |
| TC-20 | Người dùng mới tìm ra cách thêm thu/chi ≤ 2 chạm từ dashboard | ⬜ |
| TC-21 | Điều hướng 6 mục + more-menu: active-state đúng mọi tab, cả tab trong more-menu | ⬜ |
| TC-22 | Responsive 360 / 390 / 430 px + tablet + desktop: không tràn ngang, bottom nav không che nội dung, FAB không cản thao tác | ⬜ |
| TC-23 | Keyboard: Tab đến mọi control có focus-visible; Esc đóng modal + trả focus; không kẹt focus | ⬜ |
| TC-24 | Skeleton hiện khi tải; empty-state đúng ở history/plans/products/promotions khi rỗng | ⬜ |
| TC-25 | `prefers-reduced-motion: reduce` — animation trang trí tắt | ⬜ |
| TC-26 | Dark/light toggle: mọi panel/table/chart/toast chuyển đúng; meta theme-color cập nhật | ⬜ |
| TC-27 | Đối chiếu ảnh trước/sau từng tab — không mất thông tin hiển thị nào | ⬜ |

## 5. PHASE 4 — AI COPILOT, OFFLINE, BACKUP

| TC | Kịch bản | Kết quả |
|---|---|---|
| TC-28 | **30 câu tiếng Việt** nhập liệu AI: có dấu/không dấu, số tiền chữ/số, ngày tương đối ("hôm qua"), câu thiếu trường, nhiều khoản — luôn có preview, không tự lưu | ⬜ |
| TC-29 | AI khớp sản phẩm gần đúng: danh sách gợi ý, không tự gán khi tin cậy thấp | ⬜ |
| TC-30 | Chat AI chỉ gửi dữ liệu aggregate/đúng phạm vi (kiểm Network request body) | ⬜ |
| TC-31 | Offline tạo giao dịch → đánh dấu "đã lưu trên thiết bị" → có mạng tự đồng bộ, không trùng | ⬜ |
| TC-32 | Backup export: JSON đủ 4 collection + version, KHÔNG chứa token/key; import vào môi trường thử nghiệm khớp số lượng + tổng tiền; xác nhận trước khi ghi đè | ⬜ |

## 6. PHASE 5 — REGRESSION & RELEASE

| TC | Kịch bản | Kết quả |
|---|---|---|
| TC-33 | Regression toàn bộ chức năng cũ: POS (khuyến mãi %, cố định, Mua X tặng Y), kế hoạch hoàn thành, xuất XLSX, custom-select, giọng nói | ⬜ |
| TC-34 | Firestore Rules: user A không đọc/ghi được user B (⚠️ cần Console/emulator — nếu không test được thì ghi rõ CHƯA KIỂM CHỨNG) | ⬜ |
| TC-35 | Cài PWA trên Android + iOS (add to home screen), mở lại, cập nhật version, mở lại offline | ⬜ |
| TC-36 | Version V8.0 thống nhất: title, manifest, SW cache, cache-buster, docs | ⬜ |
| TC-37 | Push origin/main: main mới đúng 23 file baseline + thay đổi phase; 2 file legacy root biến mất; nhánh `archive/github-main` còn nguyên | ⬜ |

## 7. ĐẠI LÝ KIỂM THỬ TỰ ĐỘNG (nếu khả thi)

- Playwright: smoke test mở tab, chụp ảnh đối chiếu trước/sau, kiểm không console error
- Firestore Emulator (tùy chọn): rules test cơ bản — ghi nhận nếu không dựng được trong môi trường hiện tại
