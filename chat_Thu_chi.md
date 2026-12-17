# 📓 CHAT_NHẬT_KÝ_DỰ_ÁN — SỔ THU CHI AI (chat_Thu_chi)

- **Dự án:** Sổ Thu Chi Pro V7 → V8 (App_Thu_chi_V3_Pro_7)
- **Repo GitHub:** https://github.com/huyhoanghp/So_thu_chi_AI
- **Agent:** CoDev Code (GLM-5.3-Flash)
- **Ngày khởi động:** 17/12/2026
- **Tài liệu chỉ thị:** `DE_XUAT_NANG_CAP_SO_THU_CHI_AI.md` (audit gốc, nguyên tắc: nâng cấp trên nền mã hiện hữu, không viết lại toàn bộ, P0 dữ liệu/bảo mật trước UI)

---

## 🎯 MỤC TIÊU DỰ ÁN

Nâng cấp ứng dụng Sổ Thu Chi AI thành công cụ quản lý thu chi + bán hàng + tồn kho cho cá nhân/hộ kinh doanh:
- Dễ dùng trên mobile (mobile-first + iOS PWA)
- Số liệu tài chính chính xác, có thể giải thích (dòng tiền ròng ≠ lợi nhuận kế toán)
- Dữ liệu an toàn, không lệch giao dịch/tồn kho, offline đáng tin cậy
- UI/UX nâng cao trải nghiệm, giữ identity glassmorphism nhưng tiết chế hiệu ứng

## ✅ CÁC QUYẾT ĐỊNH ĐÃ CHỐT

| # | Quyết định | Chi tiết |
|---|---|---|
| D1 | Phạm vi | **Toàn diện**: UI/UX + bug + bảo mật + hiệu năng |
| D2 | Thẩm mỹ | Giữ identity glassmorphism hiện tại, tinh chỉnh + polish (không làm mới hoàn toàn) |
| D3 | CSS | **Gỡ Tailwind CDN runtime → CSS thuần + design tokens** (không build step, vẫn chạy `file://`) |
| D4 | Nền tảng | Mobile-first + iOS PWA (safe-area, apple-touch-icon, touch target 44px) |
| D5 | Git | **Local trước, push sau** — commit + tag mỗi phase, rollback về ver ổn định bất kỳ lúc nào |
| D6 | Màn mặc định | **Tổng quan (dashboard) thay POS** sau đăng nhập; thêm cài đặt "màn hình mặc định" |
| D7 | KPI | Đổi nhãn "Lợi nhuận" → **"Dòng tiền ròng"**; tách **Doanh thu bán hàng** + **LN gộp (COGS)** |
| D8 | Version | Đồng bộ toàn bộ thành **V8.0** (hiện lệch V7/V8 giữa title, manifest, SW, cache-buster) |

## 🔍 PHÁT HIỆN CHÍNH TỪ AUDIT (chi tiết trong PROJECT_AUDIT.md)

- 6 bug thực tế: blob animation sai cú pháp, `animate-scale-in` ma, 18 class Tailwind ghost, listener cộng dồn, version V7/V8 lệch, SW precache stale thiếu 2 module
- Bảo mật: 54 điểm innerHTML không escape (XSS), Gemini key trên URL query, Telegram token plaintext localStorage
- Đúng đắn dữ liệu: KPI nhãn sai bản chất, giá vốn không snapshot, `toISOString()` lệch múi giờ VN, ghi giao dịch + kho không nguyên tử
- Hiệu năng: Tailwind CDN ~300KB runtime, renderAll mỗi keystroke, 5 blob blur 130px
- Local mới hơn GitHub main (sw.js 9.4KB vs 2.5KB); GitHub còn 2 file legacy root (`app.js`, `style.css`) không được tham chiếu

---

## 📅 NHẬT KÝ THỰC THI

### Phase 0 — Khởi tạo dự án + hạ tầng backup (17/12/2026)
- [x] Kiểm tra git (v2.54.0, user `huyhoanghp`)
- [x] Sửa `.gitignore`: thêm ngoại lệ `!icon-192.png`, `!icon-512.png`
- [x] Tạo `chat_Thu_chi.md` (file này)
- [x] `git init` + commit baseline + tag `v7.6-local-baseline`
- [x] Remote `origin` → fetch → nhánh `archive/github-main` lưu bản cũ GitHub
- [x] Tạo `PROJECT_AUDIT.md`, `IMPLEMENTATION_PLAN.md`, `TEST_PLAN.md`, `CHANGELOG.md`

### Phase 1 — P0: Đúng đắn dữ liệu tài chính & tồn kho (17/12/2026)
- [x] P1.1 Helper múi giờ VN: `getTodayVN()`, `toDateInputVN()` (config.js) — thay toàn bộ `toISOString().split('T')[0]` nghiệp vụ (transactions, pos, plans, reports ×4, telegram, sw.js inline)
- [x] P1.2 Finance Engine `computeFinancials()` (config.js) — nguồn sự thật duy nhất; KPI đổi nhãn: "Lợi Nhuận" → "Dòng Tiền Ròng", "Tỷ Suất LN Gộp" → "Tỷ Suất Dòng Tiền"; dashboard thêm thẻ so sánh "Doanh thu bán hàng" + "LN gộp bán hàng"; XLSX + Telegram + AI prompt đồng bộ nhãn
- [x] P1.3 Snapshot `price`/`costPrice` từng dòng hàng: giao dịch thủ công + hoàn thành kế hoạch (POS đã có sẵn)
- [x] P1.4 Tiền VND nguyên đồng: `Math.round` ở amount/discount/AOV, validate qty bán nhanh
- [x] P1.5 `runTransaction` nguyên tử: thêm giao dịch có kho, sửa giao dịch (delta map 2 chiều), xóa giao dịch + hoàn kho, POS checkout (đọc tồn mới nhất, `newStock` snapshot chuẩn)
- [x] P1.6 Idempotency POS: `checkoutKey` + query chống trùng trong transaction, chống oversell lúc commit (`INSUFFICIENT_STOCK`), chống double-click (disable nút)
- [x] P1.7 Listener lifecycle: `firestoreUnsubscribes` + `cleanupUserSession()` khi logout/đổi user; `handleLogout()` thống nhất 3 nút; gỡ binding trùng
- [x] P1.8 Fix B4 (listener export-reason cộng dồn), B2 (`animate-scale-in`), B1 (blob `double`); fix `showError` khóa overlay; fix crash `date.split` thiếu ngày; gỡ console.log sót; `reload(true)` → `reload()`; thêm `</head>`; alert login → toast
- [ ] Kiểm thử với Firebase thật (TC-01…TC-10): ⏳ CHƯA KIỂM CHỨNG — cần đăng nhập tài khoản thật

**Trạng thái:** ĐÃ TRIỂN KHAI — cú pháp pass (node --check 9 file), chờ kiểm thử E2E với credential thật.

### Phase 2 — P0: Bảo mật & AI an toàn (17/12/2026)
- [x] P2.1 Utils `esc()` (config.js) + áp vào toàn bộ điểm innerHTML dữ liệu người dùng: transactions (category/description/KH/ghi chú/lý do), plans, pos (tên SP grid + cart + hóa đơn), products, promotions, dropdown options (app/products/promotions); render chat AI escape-trước-markdown-sau
- [x] P2.2 Gemini: key qua header `x-goog-api-key` (bỏ URL query); AbortController timeout 30s; giới hạn 3 model ổn định (2.5-flash, 2.5-flash-lite, 2.0-flash) + max 3 lần thử; lỗi 400/401/403 dừng ngay; bỏ console.log model
- [x] P2.3 Chat AI data minimization: bỏ gửi toàn bộ lịch sử; gửi KPI kỳ + tổng hợp theo danh mục + 60 giao dịch gần nhất ĐÃ ẨN DANH (cắt tên khách/ghi chú); giới hạn 10 tin chat history
- [x] P2.4 Telegram: cảnh báo rủi ro token trong UI Cài đặt (không trình bày như phương án an toàn); scheduler chỉ set cờ sau khi Telegram 200 OK; dedup cờ thống nhất localStorage + IndexedDB giữa app ↔ SW; sửa nhãn SW "Dòng tiền ròng"
- [x] P2.5 SW: CACHE v8 + `?v=8.1` khớp HTML; đủ 14 module precache; install `Promise.allSettled` từng phần (CDN lỗi không phá cài đặt)
- [x] P2.6 Firestore `enablePersistence({synchronizeTabs})` + chỉ báo trạng thái sync (pill header: Đã đồng bộ / Offline — lưu trên máy)
- [ ] Kiểm thử TC-11…TC-18: ⏳ CHƯA KIỂM CHỨNG (cần credential thật)

**Trạng thái:** ĐÃ TRIỂN KHAI — cú pháp pass 10 file, chờ kiểm thử E2E.

### Phase 3 — P1: Design system + Dashboard mới
- [ ] Trạng thái: CHƯA BẮT ĐẦU

### Phase 4 — P2: AI Copilot + Offline + Backup
- [ ] Trạng thái: CHƯA BẮT ĐẦU

### Phase 5 — P3: Hoàn thiện + QA + Release
- [ ] Trạng thái: CHƯA BẮT ĐẦU

---

## 🔖 THAM CHIẾU TAG GIT

| Tag | Ý nghĩa |
|---|---|
| `v7.6-local-baseline` | Hiện trạng local trước khi nâng cấp (17/12/2026) |
| `v8.0-phase1` | Sau P0 dữ liệu (dự kiến) |
| `v8.0-phase2` | Sau P0 bảo mật (dự kiến) |
| `v8.0-release` | Bản ổn định V8.0 (dự kiến) |

> Cách rollback về ver ổn định: `git checkout v7.6-local-baseline` (xem) hoặc `git reset --hard v7.6-local-baseline` (quay về, mất thay đổi sau đó).

---

## ☁️ BACKUP GITHUB (17/12/2026)

- Xác thực: dùng sẵn `gh` CLI đã đăng nhập tài khoản `huyhoanghp` (keyring) — không cần nhập lại mật khẩu
- `origin/main` → `62dbb74` (Phase 2, force-push có lease sau khi archive bản cũ)
- Nhánh `archive/main-backup-2026-12` = bản main cũ trên GitHub (chứa 2 file legacy root `app.js`, `style.css`)
- Tags đã đẩy: `v7.6-local-baseline`, `v8.0-phase1`, `v8.0-phase2`
- Nhánh cũ `V3.7`, `V3.7.1_bot_telegram` giữ nguyên không đụng tới
- Quy ước tiếp theo: mỗi phase xong → commit + tag + push
