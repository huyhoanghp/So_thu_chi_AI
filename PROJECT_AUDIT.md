# 📋 PROJECT AUDIT — SỔ THU CHI AI (V7 local)

- **Ngày audit:** 17/12/2026
- **Phạm vi:** Toàn bộ mã nguồn local (23 file): `index.html` (1.161 dòng / 122KB), `css/style.css` (724 dòng), 14 module `js/` (~4.900 dòng), `sw.js` (260 dòng), `manifest.json`
- **Phương pháp:** 3 agent phân tích song song (kiến trúc HTML, UI/UX + CSS, logic JS) + đối chiếu `DE_XUAT_NANG_CAP_SO_THU_CHI_AI.md` + so sánh repo GitHub
- **Giới hạn đã xác minh:** Chưa chạy app với Firebase credential thật; chưa kiểm tra Firestore Security Rules (không có trong repo — cần xác minh trên Firebase Console); chưa test end-to-end

---

## 1. KIẾN TRÚC HIỆN TẠI

```
index.html (shell, 7 tab + 8 modal, không script logic lớn)
 ├── CSS: Tailwind CDN runtime (JIT browser) + css/style.css (724 dòng override)
 ├── Chart.js, SheetJS 0.20.2, Firebase compat 9.22.2, Google Fonts Inter (CDN)
 ├── 14 JS classic script (IIFE, global namespace window.*, không module, load tuần tự)
 │    db.js → config.js → theme.js → voice.js → categories.js → promotions.js
 │    → products.js → plans.js → transactions.js → pos.js → reports.js
 │    → telegram.js → custom-select.js → app.js (bootstrap)
 └── sw.js: importScripts(db.js), cache-first CDN + network-first local,
      periodicSync daily-report-sync (báo cáo Telegram chạy ngầm)
```

- **Data layer:** Firestore `/artifacts/{projectId}/users/{uid}/{transactions|plans|products|promotions}` (nguồn sự thật); IndexedDB `sothuchi-db` store key-value đơn — **chỉ GHI (transactions, products), không bao giờ ĐỌC ở main thread** (chỉ SW đọc) → offline mở app = danh sách trắng
- **State:** toàn bộ trên `window` (transactions, plans, products, promotions, cart, confirmAction...), 182 lệnh gán `window.*`, không strict mode
- **Router:** không có — `switchTab()` ẩn/hiện panel bằng class `hidden`, không deep-link, refresh luôn về tab POS
- **Luồng dữ liệu:** 4 listener `onSnapshot` → sort client-side → ghi mảng đầy đủ vào IndexedDB mỗi snapshot → `renderAll()` toàn bộ

## 2. KHO DỮ LIỆU (SCHEMA)

**Transaction:** `{ id, type: income|expense, description, amount, category, date: 'YYYY-MM-DD', createdAt, customerName, customerNote, productId, quantity, newStock, promoId, discountAmount, exportZero, exportReason, isPos?, items: [{ productId, productName, quantity, price, costPrice, discount, total, promoId, newStock }] }`

**Product:** `{ id, name, costPrice, sellingPrice, stock, image: base64 }`
**Plan:** giống transaction (xóa khi hoàn thành)
**Promotion:** `{ id, name, productId|'', type: percent|fixed|bxgy, value, buy, get, startDate, endDate, enabled }`

**localStorage keys:** `gemini_api_key`, `user_categories`, `telegram_enabled`, `telegram_tx_alert_enabled`, `telegram_bot_token`, `telegram_chat_id`, `telegram_report_time`, `telegram_report_custom_time`, `telegram_last_report_date`, `theme`, `last_gemini_model_index`, `app_version`

## 3. BUG THỰC TẾ ĐÃ XÁC MINH (6)

| # | Bug | Vị trí | Mức |
|---|-----|--------|-----|
| B1 | `animation: floatBlob 25s infinite ease-in-out double alternate` — `double` không hợp lệ → 2/5 blob nền không animate | css/style.css:22 | Thấp |
| B2 | Class `animate-scale-in` được dùng nhưng không tồn tại (chỉ có `animate-fade-in`) | index.html:893,894 | Thấp |
| B3 | 18 class Tailwind không tồn tại render sai màu im lặng: `text-slate-650` (pos.js×4, reports.js, plans.js, transactions.js), `text-slate-450`, `text-slate-750`, `bg-gray-150`, `text-gray-550`, `border-gray-250/10`, `dark:text-rose-450`, `dark:text-slate-350`, `dark:bg-brand-850`, `h-4.5/w-4.5` | rải rác 9 file | Trung bình |
| B4 | Listener `exportReasonSelect.change` đăng ký 2 nơi, bản trong `handleFormSubmit` **cộng dồn mỗi lần Lưu** | transactions.js:354-364, 715-724 | Cao |
| B5 | Version conflict: title/manifest "V7" vs cache-buster/`?v=` "v8.0" | index.html, manifest.json | Trung bình |
| B6 | SW precache `?v=7.6` ≠ HTML `?v=8.0`; **thiếu telegram.js + custom-select.js** trong ASSETS → PWA offline lỗi | sw.js:3-19 | Cao |

Khác: `window.location.reload(true)` deprecated (index.html:22,25); thẻ `</head>` thiếu trước `<body>` (dòng 73-74); `alert()` login (app.js:325); theme-color lệch (#7c3aed manifest vs #0284c7 meta); `showError` đè loading-overlay và không bao giờ ẩn lại (config.js:80-89).

## 4. RỦI RO BẢO MẬT

| # | Vấn đề | Vị trí | Ghi chú |
|---|--------|--------|---------|
| S1 | **54 điểm `innerHTML` chèn dữ liệu người dùng không escape** (tên khách, ghi chú, tên SP, category...) → XSS | transactions.js:76-92, pos.js:42, products.js:33, promotions.js:41-44, app.js:200... | Ưu tiên cao |
| S2 | Gemini API key: plaintext localStorage + truyền trên **URL query `?key=`** (ghi vào log/server) | categories.js:96, reports.js:1008 | Khắc phục được client-side (header) |
| S3 | Telegram Bot Token plaintext localStorage + IndexedDB | telegram.js:21,57,70 | Kiến trúc không có backend → phải cảnh báo rõ rủi ro, KHÔNG trình bày như phương án an toàn (DE_XUAT A5) |
| S4 | AI output render thẳng `innerHTML` không sanitize | reports.js chat + AI entry | Theo S1 |
| S5 | Chatbot gửi **toàn bộ lịch sử giao dịch** (tên khách, ghi chú) cho Gemini mỗi câu hỏi | reports.js:1242-1257 | Data minimization |
| S6 | Firestore Security Rules không có trong repo — chưa xác minh | Firebase Console | Cần checklist xác minh, không tự kết luận |
| S7 | Firebase config hardcode client (bình thường với web SDK) nhưng cần Rules chặt + App Check + giới hạn key theo domain | config.js:92-100 | Xác minh Console |

## 5. ĐÚNG ĐẮN DỮ LIỆU TÀI CHÍNH (P0 theo DE_XUAT)

| # | Vấn đề | Bằng chứng |
|---|--------|-----------|
| F1 | KPI nhãn "Lợi nhuận" nhưng tính `totalIncome - totalExpense` = dòng tiền ròng, không phải lợi nhuận kế toán | app.js:126-131, reports.js:165-174 |
| F2 | Không tách Tổng thu / Doanh thu bán hàng (POS) / Dòng tiền ròng / LN gộp (COGS) | summary + dashboard |
| F3 | Giá vốn lịch sử: thống kê lợi nhuận SP dùng giá vốn **hiện tại** đại diện cả kỳ → đổi giá nhập làm sai báo cáo lịch sử (POS đã chụp `costPrice` trong items — luồng thủ công chưa rõ) | reports.js:534-810 |
| F4 | Ngày nghiệp vụ lấy bằng `toISOString()` (UTC) → lệch ngày VN quanh 00:00 | nhiều chỗ (kiểm kê khi triển khai) |
| F5 | Tiền tính floating point (chiết khấu % có thể ra số lẻ VND) | pos.js, promotions.js |
| F6 | Luồng giao dịch thủ công: lưu giao dịch và cập nhật kho = **2 request Firestore riêng biệt** → lệch nếu 1 nửa thất bại | transactions.js:413-528 |
| F7 | POS dùng batch (tốt hơn) nhưng tồn kho kiểm theo snapshot client → **oversell khi nhiều thiết bị** | pos.js:256-278 |
| F8 | Không có idempotency: double-click thanh toán / retry mất mạng có thể tạo đơn trùng | pos.js checkout |
| F9 | Không có sổ biến động kho (ledger); `newStock` chỉ là snapshot | — |
| F10 | Firestore listener không lưu unsubscribe → logout/đổi user có thể dính listener cũ | app.js:163-231 |
| F11 | Nhiều nút logout, cần thống nhất 1 hàm dọn dẹp state/listener | app.js, theme.js |

## 6. UI/UX HIỆN TRẠNG

**Điểm mạnh:** glassmorphism 3 tầng nhất quán, dark mode phủ đầy đủ, custom-select chất lượng (190 dòng CSS), mobile pattern đúng chuẩn (bottom nav + bottom sheet + FAB 3 action), modal spring easing, product-card hover lift.

**Điểm yếu xếp theo mức độ:**
1. **0 CSS variables** — ~50 hex hardcode, **96 `!important`** (~13% CSS), selector đánh vào utility class → dễ sụp khi refactor
2. **Accessibility ~ 0:** 0 `aria-*`, 0 `:focus-visible`, không Esc đóng modal, không focus trap, không `prefers-reduced-motion`, touch target nhỏ (label 10px)
3. **3 bug CSS** (B1, B2, B3 ở trên)
4. **Hiệu năng cảm nhận:** Tailwind CDN runtime ~300KB blocking, 5 blob blur-130px, ~15 backdrop-filter, không debounce search (re-render toàn app mỗi keystroke), `renderAll()` × 4 khi login
5. Component layer không có: button/table/badge copy-paste class; 6 nút report-pill lặp; icon SVG chép tay ~40 khối + emoji 🤖📁💬 + ký tự ✕; bảng không sticky header/zebra
6. Không skeleton/empty-state minh họa; modal không animation đóng; sidebar mobile không overlay
7. iOS PWA thiếu: không `apple-touch-icon`, không `apple-mobile-web-app-*`, không safe-area
8. `<style>` inline trong body (radio Thu/Chi, index.html:764-774); toast đổi màu bằng regex hack (config.js:71)
9. Native `<select multiple>` thô (product-report-filter); date picker không `color-scheme: dark`
10. Tab active-state more-menu không đồng bộ (`switchTab` hardcode thiếu promotions/settings — app.js:20-23)

## 7. HIỆU NĂNG / OFFLINE

- IndexedDB 1 chiều (ghi không đọc) → offline trắng danh sách; plans/promotions không cache
- Chat history không giới hạn, gửi lại toàn bộ mỗi request AI
- `callGeminiAPI` fallback tuần tự 15 model × 2 API version = tối đa 30 fetch (reports.js:976-1046)
- SW duplicate logic với telegram.js (message builder, lịch gửi) + **2 cơ chế dedup khác nhau** (localStorage vs IndexedDB) → có thể gửi báo cáo trùng 2 lần
- `getItem()` main thread không gọi; ghi toàn mảng transactions mỗi snapshot

## 8. ĐỘ LỆCH LOCAL vs GITHUB (17/12/2026)

| File | GitHub main | Local | Kết luận |
|---|---|---|---|
| sw.js | 2.472 B | 9.445 B | Local mới (periodicSync + Telegram SW) |
| index.html | 118.871 B | 122.547 B | Local mới hơn |
| js/telegram.js | 12.621 B | 20.169 B | Local mới hơn |
| js/app.js | 15.729 B | 18.786 B | Local mới hơn |
| app.js (root) | 2.572 B | không có | **Legacy trên GitHub** — index.html không tham chiếu → xóa khỏi main khi push |
| style.css (root) | 1.662 B | không có | **Legacy trên GitHub** → xóa khi push (khiêm tra typo `grid-template-cols` trước khi bỏ) |
| README.md | 33 B | không có | Sơ sài — viết lại ở Phase 5 |

GitHub còn nhánh `V3.7`, `V3.7.1_bot_telegram` (không đụng tới).

## 9. ĐIỂM TỐT (giữ nguyên, không hồi quy)

- Vòng chức năng khép kín: CRUD → POS → kho → khuyến mãi → báo cáo → Telegram → AI
- 0 nút chết, 0 TODO/FIXME sót, 0 ID trùng lặp, 0 khối markup comment-out
- PWA hạ tầng đầy đủ (manifest + SW 2 chiến lược + cache-buster orchestrator + periodicSync)
- Custom-select là component hoàn chỉnh nhất (focus, hover, multiselect, open-upward)
- POS đã chụp snapshot `costPrice`/`price`/`discount` vào từng dòng items

## 10. CHƯA XÁC MINH (liệt kê minh bạch)

1. Firestore Security Rules thực tế (ngoài repo — cần Firebase Console)
2. Firebase App Check / giới hạn API key theo domain
3. Firestore persistence hiện trạng (không thấy cấu hình trong mã — có thể mặc định tắt)
4. Danh mục Gemini model nào còn khả dụng tại thời điểm triển khai (cần đối chiếu docs Google)
5. Hành vi Firebase Auth qua `file://` (login hiện tại của user hoạt động — giữ nguyên cơ chế)
