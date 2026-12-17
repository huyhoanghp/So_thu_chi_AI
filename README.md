# 💼 Sổ Thu Chi Pro — PWA Quản lý Thu Chi + Bán Hàng + Tồn Kho

Ứng dụng web (PWA) dành cho cá nhân / hộ kinh doanh nhỏ: ghi chép thu chi, bán hàng POS, quản lý kho, kế hoạch tài chính, báo cáo AI (Gemini) và báo cáo tự động qua Telegram.

**Live:** https://huyhoanghp.github.io/So_thu_chi_AI/ · Phiên bản hiện tại: **V8.1.0** (xem `js/config.js` → `APP_VERSION` / `APP_BUILD`)

---

## ✨ Tính năng chính

| Nhóm | Chi tiết |
|---|---|
| **Tổng quan** | Dashboard mặc định: KPI thu/chi/dòng tiền ròng/doanh thu/LN gập, biểu đồ 14 ngày, cơ cấu chi, cảnh báo kho, giao dịch gần |
| **Giao dịch** | Thu/chi, gắn sản phẩm + số lượng, khách hàng, ghi chú; lịch sử có lọc + tìm kiếm debounce 300ms |
| **POS** | Bán nhanh theo sản phẩm, giỏ hàng, mini-bar theo dõi giỏ trên mobile, khuyến mại, xuất 0 tồn kho có lý do |
| **Sản phẩm & Kho** | Giá vốn/giá bán, tồn kho, cảnh báo thấp (ngưỡng tùy chỉnh) |
| **Kế hoạch** | Mục tiêu tiết kiệm / kế hoạch bán hàng với tiến độ |
| **Báo cáo & AI** | Báo cáo doanh thu/lợi nhuận/tồn kho + chart; chat AI phân tích (data minimization — chỉ gửi tổng hợp, giao dịch ẩn danh); nhập giao dịch bằng ngôn ngữ tự nhiên (preview + badge ✨ các trường AI điền) |
| **Telegram** | Báo cáo tự động hàng ngày (chạy ngầm trong Service Worker) |
| **Sao lưu** | Xuất JSON versioned (không chứa secrets) / Excel 4 sheet; nhập có Hợp nhất hoặc Thay thế (xác nhận 2 bước) |
| **Offline** | Firestore persistence — đọc/ghi offline tự đồng bộ; pill trạng thái "Đã đồng bộ / Lưu trên máy — chờ đồng bộ / Offline" |
| **PWA** | Cài đặt trên Android/iOS, offline fallback, banner cập nhật có kiểm soát + nút "Kiểm tra cập nhật" |

---

## 🚀 Cài đặt & Chạy local

```powershell
git clone https://github.com/huyhoanghp/So_thu_chi_AI.git
cd So_thu_chi_AI
npx http-server -p 8099   # hoặc bất kỳ static server nào
# Mở http://localhost:8099
```

> ⚠️ Phải chạy qua HTTP (localhost) — Service Worker + IndexedDB không hoạt động trên `file://`.

**Yêu cầu cấu hình** (Cài đặt trong app):
1. **Đăng nhập Google** (Firebase Auth) — dữ liệu theo user trên Firestore.
2. **Gemini API Key** — Cài đặt → Trợ lý AI (lưu local, gửi qua header `x-goog-api-key`, không nằm trong URL).
3. **Telegram Bot Token + Chat ID** — Cài đặt → Telegram (tùy chọn; ⚠️ token lưu phía client — ai có token bot đều có thể gửi tin nhắn; đừng share token).

## 🔥 Firebase

- Project: `sothuchiapp-5efc7` (config trong `js/config.js`).
- Firestore: collections `transactions`, `products`, `plans`, `promotions` (mỗi doc có `userId`).
- **Bật persistence** (`synchronizeTabs: true`) — ghi offline tự flush khi có mạng.

**Security Rules khuyến nghị** (cập nhật trên Firebase Console):

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{collection}/{docId} {
      allow read, write: if request.auth != null
        && resource.data.userId == request.auth.uid;
      allow create: if request.auth != null
        && request.resource.data.userId == request.auth.uid;
    }
  }
}
```

## 📦 Deploy (GitHub Pages)

- Branch `main` → GitHub Pages (Settings → Pages → Source: `main` / root).
- Sau khi push, trigger build thủ công nếu cần:

```powershell
gh api -X POST repos/huyhoanghp/So_thu_chi_AI/pages/builds
gh api repos/huyhoanghp/So_thu_chi_AI/pages/builds/latest --jq '.status'   # đợi 'built'
```

## 🔄 Cơ chế cập nhật phiên bản (PWA)

- `index.html` tham chiếu JS với cache-buster `?v=` (đổi khi release lớn).
- `sw.js`: `V` + `CACHE_NAME` đổi mỗi lần deploy → SW mới sẽ **chờ ở trạng thái waiting** (không tự kích hoạt) → banner "Có phiên bản mới!" hiện → người dùng bấm **Cập nhật** (gửi `SKIP_WAITING` → `controllerchange` → reload).
- Chủ động kiểm tra: **Cài đặt → Về ứng dụng → "Kiểm tra cập nhật"**. App cũng tự kiểm tra sau khi mở 4 giây và mỗi 30 phút.
- `APP_VERSION` (release, vd `V8.1.0`) + `APP_BUILD` (nhãn đợt sửa, vd `phase4c-update-check`) hiển thị trong Cài đặt.

## 💾 Backup & Phục hồi

- **Xuất**: Cài đặt → Dữ liệu & Sao lưu → *Xuất backup (JSON)* — file versioned `schemaVersion: 1`, chứa giao dịch/sản phẩm/kế hoạch/khuyến mại + danh mục tùy chỉnh; **không chứa** secrets (Gemini key, Telegram token).
- **Nhập**: chọn file → *Hợp nhất* (thêm bản ghi thiếu theo ID) hoặc *Thay thế toàn bộ* (xóa + ghi, xác nhận 2 bước).
- Nên xuất JSON định kỳ hàng tuần.

## 🗂 Cấu trúc

```
index.html            Shell app (tabs, modals, banners) — script tags ?v=
css/framework.css     Design tokens + utilities sinh từ inventory (KHÔNG sửa tay)
css/style.css         Component styles + overrides viết tay
js/config.js          Firebase config, esc(), debounce, format, showToast, chart factories
js/app.js             Auth, Firestore listeners, switchTab, sync status, PWA update
js/overview.js        Dashboard Tổng quan + quick-add + undo toast
js/transactions.js    Form thêm/sửa giao dịch (badge AI), lịch sử
js/pos.js             POS + giỏ hàng + cartbar
js/products.js, plans.js, promotions.js, categories.js
js/reports.js         Báo cáo + Gemini (chat, nhập liệu, telegram message builder)
js/telegram.js        Cài đặt Telegram + gửi test
js/backup.js          Export/import JSON + XLSX
js/theme.js           Dark mode, modal manager, tab mappings
js/db.js              IndexedDB wrapper (cache + SW telegram dedup)
js/custom-select.js   Select/multiselect tùy chỉnh
js/voice.js           Nhập bằng giọng nói (Web Speech API)
sw.js                 Precache + routing (CDN cache-first, local network-first, offline navigate fallback)
manifest.json         PWA manifest (maskable icons, standalone)
```

## 🧪 Kiểm thử

- Smoke tự động: Playwright (`playwright-core` + Edge headless) — load app, check tab/modal/function, audit fit 360px, perf DOM.
- E2E dữ liệu thật (TC-01…TC-18 trong `TEST_PLAN.md`) cần đăng nhập Firebase thật — chạy tay trên máy người dùng cuối.
- Checklist test cho người dùng cuối: `TEST_PLAN.md` §"Người dùng cuối".

## 📄 Tài liệu khác

- `DE_XUAT_NANG_CAP_SO_THU_CHI_AI.md` — audit gốc + đặc tả nâng cấp (P0–P3)
- `IMPLEMENTATION_PLAN.md` — kế hoạch Phase 1–5
- `TEST_PLAN.md` — 30+ test case
- `PROJECT_AUDIT.md` — audit kỹ thuật ban đầu
- `CHANGELOG.md` — lịch sử thay đổi chi tiết từng phase

## 🔐 Bảo mật — tóm tắt

- Output AI + dữ liệu người dùng luôn qua `esc()` trước khi chèn HTML (chống XSS).
- Gemini key qua header, không nằm trong URL/query.
- Chat AI chỉ gửi dữ liệu tổng hợp + giao dịch ẩn danh (cắt tên khách/ghi chú), giới hạn 10 tin nhắn gần nhất.
- Telegram token: rủi ro client-side (đã ghi cảnh báo trong UI + đây), SW không log token, dedup lịch gửi.
- Backup JSON loại secrets.

## 🧭 Lịch sử phiên bản

- **V7.6** `v7.6-local-baseline` — baseline trước nâng cấp
- **V8.0** `v8.0-phase1/2/3` — P0 dữ liệu, P0 bảo mật & AI, design system + dashboard + UX mobile
- **V8.1.0** `phase4a→4c` — backup/restore, trạng thái offline, AI xác nhận từng trường, chart factory, nút kiểm tra cập nhật
