# 🗺️ IMPLEMENTATION PLAN — NÂNG CẤP V7 → V8

- **Ngày lập:** 17/12/2026 · **Cập nhật:** sau khi đọc `DE_XUAT_NANG_CAP_SO_THU_CHI_AI.md`
- **Nguyên tắc:** Nâng cấp trên nền mã hiện hữu; không viết lại toàn bộ; không đổi framework; **P0 dữ liệu/bảo mật trước UI**; commit + tag mỗi phase để rollback

## CÁC QUYẾT ĐỊNH ĐÃ CHỐT (với chủ dự án)

| # | Quyết định |
|---|---|
| D1 | Phạm vi toàn diện: UI/UX + bug + bảo mật + hiệu năng |
| D2 | Giữ identity glassmorphism, tinh chỉnh + tiết chế blur |
| D3 | Gỡ Tailwind CDN → CSS thuần + design tokens (không build step, vẫn chạy `file://`) |
| D4 | Mobile-first + iOS PWA |
| D5 | Git local trước, push GitHub sau (user xác thực khi push) |
| D6 | Màn mặc định: **Tổng quan** (thay POS) + cài đặt "màn hình mặc định" |
| D7 | KPI: đổi nhãn "Lợi nhuận" → "Dòng tiền ròng" + tách "Doanh thu bán hàng" / "LN gộp (COGS)" |
| D8 | Đồng bộ version V8.0 toàn bộ |

## CHIẾN LƯỢC CSS KHÔNG PHÁ VỠ (D3)

Không sửa từng class trong 1.161 dòng HTML: **audit tập class thực dùng (grep HTML + JS templates) → viết lại đúng tập đó bằng CSS thuần + tokens** ("Tailwind-compatible mini framework"). HTML giữ nguyên class tên quen (`p-4`, `flex`...), components hóa pattern lặp, sửa riêng 18 class ghost (B3). Kết quả: gỡ 1 script CDN blocking + 96 `!important`, không vỡ layout.

---

## PHASE 0 — Khởi tạo dự án + hạ tầng backup ✅ (17/12/2026)

- [x] `chat_Thu_chi.md` — nhật ký dự án
- [x] `.gitignore` cho phép icon PWA
- [x] `git init` + commit baseline + tag `v7.6-local-baseline`
- [x] Remote `origin` + fetch + nhánh `archive/github-main`
- [x] `PROJECT_AUDIT.md`, `IMPLEMENTATION_PLAN.md`, `TEST_PLAN.md`, `CHANGELOG.md`

## PHASE 1 — 🔴 P0: Đúng đắn dữ liệu tài chính & tồn kho

**Mục tiêu:** Số tiền, ngày, tồn kho không sai; một thao tác = một kết quả nhất quán.

| Task | File dự kiến | Đối chiếu audit |
|---|---|---|
| 1.1. Helper `dateVN()` dùng chung (Asia/Ho_Chi_Minh): today, parse, format — thay mọi `toISOString()` nghiệp vụ | config.js + toàn project | F4 |
| 1.2. Đổi KPI: "Lợi nhuận" → "Dòng tiền ròng"; thêm "Doanh thu bán hàng" (giao dịch isPos) tách khỏi "Tổng thu"; "LN gộp" = Σ(items.total − items.costPrice×qty) | index.html summary, reports.js, app.js | F1, F2, D7 |
| 1.3. Snapshot giá vốn/đơn giá/giảm giá từng dòng hàng ở mọi luồng ghi (kiểm kê luồng thủ công có productId) | transactions.js | F3 |
| 1.4. Tiền VND nguyên đồng: utils `parseAmount`/`calcDiscount` làm tròn đúng quy tắc | config.js, pos.js, promotions.js | F5 |
| 1.5. `runTransaction` nguyên tử: thêm/sửa/xóa giao dịch có kho (thay 2 request riêng); POS checkout đọc tồn mới nhất + kiểm điều kiện lúc commit | transactions.js, pos.js, app.js | F6, F7 |
| 1.6. Idempotency key checkout (chống double-click/retry trùng đơn) | pos.js | F8 |
| 1.7. Listener lifecycle: lưu unsubscribe, cleanup khi logout/đổi user; thống nhất 1 hàm `logout()` cho mọi nút | app.js, theme.js | F10, F11 |
| 1.8. Fix B4 (listener cộng dồn), B2 (`animate-scale-in`), B1 (blob) | transactions.js, css | B1-B4 |

**Nghiệm thu:** TEST_PLAN §2 (TC-01…TC-08). **Rủi ro:** schema transaction thay đổi (thêm field) → ghi backward-compatible (field optional), không migration phá hủy. **Rollback:** tag `v7.6-local-baseline`.

## PHASE 2 — 🔴 P0: Bảo mật & AI an toàn

| Task | File dự kiến | Đối chiếu |
|---|---|---|
| 2.1. Utils `esc()` + áp toàn bộ điểm `innerHTML` (54 chỗ, ưu tiên dữ liệu người dùng + AI output) | config.js + 9 file JS | S1, S4 |
| 2.2. Gemini: key qua header `x-goog-api-key` (bỏ URL query); timeout AbortController + retry giới hạn (bỏ chuỗi 15 model × 2 version); phân loại lỗi auth/quota/network; đối chiếu model list docs Google hiện hành | reports.js | S2, §7 |
| 2.3. Data minimization chat AI: gửi aggregate theo kỳ/danh mục (không toàn bộ lịch sử + tên khách); giới hạn chatHistory; xin phép lần đầu gửi chi tiết | reports.js | S5 |
| 2.4. Telegram: cảnh báo rủi ro token client-side trong UI settings + README (không trình bày như an toàn); không log token; dedup lịch gửi thống nhất 1 cờ; chỉ đánh dấu "đã gửi" sau khi Telegram 200 OK | telegram.js, sw.js, index.html | S3 |
| 2.5. SW: precache `?v=8.0` + đủ 14 module; `cache.addAll` từng phần (CDN fail không phá install); đồng bộ theme-color `#0284c7` | sw.js, index.html, manifest.json | B5, B6 |
| 2.6. Firestore persistence cấu hình có chủ đích + UI trạng thái online/syncing/error (chọn cấu hình — ghi nhận chưa test credential thật) | app.js | §10 |

**Nghiệm thu:** TEST_PLAN §3. **Rủi ro:** thay đổi cách gọi Gemini (test bằng key thật của user); persistence giữ dữ liệu nhạy cảm trên máy dùng chung → tùy chọn xóa khi logout.

## PHASE 3 — 🟡 P1: Design system + Dashboard mới + UI/UX

| Task | File dự kiến |
|---|---|
| 3.1. `css/tokens.css` (:root + .dark: màu, spacing, radius, shadow, z-index, typography) + utilities thuần theo audit tập class dùng thật + components (.btn/.card/.input/.table/.badge/.tab/.modal/.toast/.sheet/.fab/.spinner/.skeleton/.empty-state) | css/*, index.html |
| 3.2. Gỡ Tailwind CDN + config inline + `<style>` radio trong body; sửa 18 class ghost (B3) | index.html, 9 file JS |
| 3.3. **Dashboard "Tổng quan" làm màn mặc định**: lời chào + kỳ xem (Hôm nay/7 ngày/Tháng này/Tùy chọn) + trạng thái sync; KPI: Tổng thu, Tổng chi, Dòng tiền ròng, Doanh thu bán hàng, LN gộp; biểu đồ thu/chi; cơ cấu chi; giao dịch gần; cảnh báo kho; mỗi widget có loading/empty/error + drill-down | index.html, app.js, reports.js |
| 3.4. Điều hướng mới: Tổng quan · Giao dịch · POS · Sản phẩm & Kho · Báo cáo & AI · Cài đặt; more-menu mobile; cài đặt "màn hình mặc định"; active-state đồng bộ more-menu | index.html, app.js, theme.js |
| 3.5. Luồng ghi nhanh 1 chạm từ dashboard (FAB + form rút gọn, gợi ý danh mục theo lịch sử, VND format, chống double-submit, undo khi an toàn) | index.html, transactions.js |
| 3.6. A11y: `:focus-visible`, `role="dialog"`/`aria-modal`/`aria-current`/`aria-label`, Esc đóng modal + trả focus + khóa scroll, touch target 44px, `prefers-reduced-motion`, tương phản | css, index.html, theme.js, custom-select.js |
| 3.7. Polish: skeleton + empty-state minh họa SVG, animation đóng modal/toast, sidebar mobile overlay, icon SVG sprite thay ~40 khối lặp + thay emoji/✕, `.table` sticky header zebra, `color-scheme: dark` date picker, iOS safe-area + apple-touch-icon + meta PWA | css, index.html, JS templates |
| 3.8. Tiết chế hiệu ứng: blob 5→2 + pause khi tab ẩn, giảm backdrop-filter (giữ glass identity) | css, index.html |

**Nghiệm thu:** so sánh ảnh trước/sau từng tab (Playwright) ở 360/390/430px + desktop; TEST_PLAN §4. **Rủi ro:** CSS thuần thiếu pattern nào đó → vỡ chỗ nhỏ; giảm thiểu bằng audit class đầy đủ trước khi viết.

## PHASE 4 — 🟠 P2: AI Copilot + Offline + Backup

| Task | File dự kiến |
|---|---|
| 4.1. AI nhập liệu: preview/sửa/xác nhận từng trường (badge "AI suy đoán"), hỏi lại khi thiếu số tiền/ngày/danh mục, khớp gần đúng tên SP (không tự gán khi tin cậy thấp), giữ nguyên nội dung khi parse lỗi/timeout | reports.js, index.html |
| 4.2. Offline: đọc IndexedDB khi mở app/mất mạng (hiện chỉ ghi); cache plans + promotions; phân biệt "đã lưu trên thiết bị" / "đã đồng bộ"; hàng đợi draft | db.js, app.js |
| 4.3. Backup/restore: export JSON versioned schema (loại secrets) + CSV/XLSX; import có xác nhận thêm/thay/hợp nhất + kiểm schema | mới: js/backup.js |
| 4.4. Perf: debounce 300ms search ×3, renderAll thông minh (chỉ tab mở, gộp 4 lần login), chart tooltip factory + legend builder gộp, icon sprite | app.js, reports.js, transactions.js... |

## PHASE 5 — 🟢 P3: Hoàn thiện + QA + Release

- [ ] Regression TEST_PLAN (15 TC của DE_XUAT + regression chức năng cũ)
- [ ] README đầy đủ (cài đặt, deploy, rules, bảo mật, backup); CHANGELOG; xóa 2 file legacy root khỏi main
- [ ] Đồng bộ version V8.0 (title/manifest/SW/cache-buster/docs); check cài PWA mobile/iOS; offline
- [ ] Commit + tag `v8.0-release`; push origin/main (user xác thực); báo cáo hoàn tất theo mẫu DE_XUAT §8

## BÁO CÁO SAU MỖI PHASE (theo DE_XUAT §8)

Mỗi phase kết thúc: (1) task done/not-done; (2) danh sách file sửa + lý do; (3) hành vi trước/sau; (4) test chạy + bằng chứng; (5) lỗi còn tồn tại + phụ thuộc bên ngoài; (6) tác động dữ liệu + rollback; (7) việc tiếp theo. Phân biệt rõ: **đã triển khai & đã kiểm thử / đã triển khai chưa kiểm thử / mới đề xuất.**
