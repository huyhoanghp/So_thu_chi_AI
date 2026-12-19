# 📜 CHANGELOG — SỔ THU CHI AI

Định dạng tham chiếu [Keep a Changelog](https://keepachangelog.com/). Phiên bản sản phẩm đồng bộ: HTML title, manifest.json, sw.js CACHE_NAME, cache-buster `?v=`.

---

## [Unreleased] — V8.2.2 (phase9c-deep-audit)

### Phase 9c — 19/12/2026: Audit sâu toàn dự án — lỗi ẩn + thuật toán nâng cao + UX

#### Lỗi ẩn phát hiện & đã sửa
| # | Lỗi | Mức | Fix |
|---|---|---|---|
| 1 | `JSON.parse` categories không guard — localStorage hỏng = **màn hình trắng khi mở app** | Nghiêm trọng | Guard try/catch + validate cấu trúc + tự dọn key hỏng |
| 2 | **Double-submit**: bấm Lưu 2 lần nhanh = 2 giao dịch/kế hoạch/sản phẩm trùng | Cao | `withSubmitLock()` khóa nút trong lúc ghi — áp 3 form |
| 3 | XSS qua tên danh mục (option không esc) | Vừa | `esc()` mọi option |
| 4 | `JSON.parse` kế hoạch hoàn thành không guard | Vừa | try/catch + validate plan.id |

#### Thuật toán nâng cao
- **Modal Back-Stack (history API)**: nút Back Android giờ **đóng modal** thay vì thoát app; stack tự dọn khi đóng bằng nút (MutationObserver + pushState/popstate, guard chống loop)
- **Lazy filter**: mỗi keystroke trước đây lọc cả 3 list (~800 item) dù chỉ mở 1 tab — giờ chỉ lọc tab active
- POS offline checkout: xác nhận `update()` fail trên sản phẩm đã xóa → không tạo rác kho (an toàn)

#### Trải nghiệm ND
- Back button chuẩn Android trong mọi modal (Thêm/Sửa/Xác nhận/Hóa đơn/Nhập liệu)

#### Verified (Playwright)
Corrupt localStorage không crash ✓; 2 bấm = 1 ghi ✓; Back đóng modal + dọn state ✓; option esc ✓; regression: checkout retry ✓, FAB 4 modal ✓, danh mục↔sản phẩm ✓, dark ✓ — 0 lỗi JS

## V8.2.1 (phase9b-intl-cache-blobs)

### Phase 9b — 19/12/2026: Nguyên nhân ẩn của lag chuyển tab (CPU profile trúng đích)

#### Phân tích (CDP CPU Profiler, sampling 100µs, CPU throttle 4x)
- **`toDateInputVN` chiếm ~92% CPU** (5,7 triệu hits) + `getTodayVN` 1,1M hits khi render Overview
- Gốc rễ: mỗi call `toLocaleDateString(..., {timeZone:'Asia/Ho_Chi_Minh'})` **tạo mới Intl.DateTimeFormat** — đắt ms/call trên mobile; `filterByRange` gọi ~1.500 lần/render → hàng nghìn formatter mỗi lần chuyển tab
- Nguồn jank "đặc biệt ở tối": 2 blob nền 650px + `blur-[110px]` + animation vô hạn — GPU re-raster layer ~1300px liên tục, đậm hơn ở dark (35% vs 20%)

#### Giải pháp thuật toán
1. **Singleton Intl formatter pool** — tạo 1 lần (en-CA/TZ, vi-VN date, vi-VN time, vi-VN weekday), `format()` reuse
2. **Memoization theo timestamp** — `_dateKeyCache` Map (max 8.000 entries, auto-clear): mỗi giao dịch format đúng 1 lần, mọi render sau = cache hit O(1)
3. **TTL cache 60s** cho `getTodayVN()` — hết tính lại trong vòng lặp lọc
4. **Blob: radial-gradient pre-render** thay blur filter + `will-change: transform` (compositor-only animation) — hình ảnh tương đương, chi phí GPU ≈ 0

#### Kết quả (CPU 4x, 500 GD / 300 SP)
| Metric | Trước | Sau |
|---|---|---|
| renderOverview (không chart) | ~800ms | **8ms (-99%)** |
| Chuyển tab Tổng quan (JS) | 1.867ms | **117ms (-94%)** |
|toDateInputVN CPU share | ~92% | **<1%** |
| Blur GPU layer | 2× blur-110px animate | **0** |

#### Verified
Ngày/greeting đúng định dạng tiếng Việt ✓; regression: checkout ✓, FAB ✓, danh mục ✓, dark ✓, FPS 61 ✓

## V8.2.0 (phase9-perf-lag)

### Phase 9 — 19/12/2026: Audit & khắc phục lag/tương tác không mượt trên điện thoại

#### Phân tích (Playwright + CPU throttle 4x = điện thoại tầm trung, 300 SP / 500 GD)
| Điểm nghẽn | Trước | Sau | Cách khắc phục |
|---|---|---|---|
| Mở tab POS | 578ms | **100ms (-83%)** | Grid render 60 card + nút "Hiện thêm" (thay rebuild 300 card/~4000 nodes) |
| Gõ tìm kiếm Kho | ~900ms | **~300ms render** | Pagination 60 item + reset limit khi đổi từ khóa |
| Mở Tổng quan | 1475ms | **526ms (-64%)** | Chart update-in-place (`upsertChart`) + tắt animation mobile |
| Mở Báo cáo | 330ms | **148ms (-55%)** | 4 chart chính update-in-place, 4 chart phụ destroy rõ ràng |
| Burst khởi động | 4 onSnapshot → 4 renderAll | **1 renderAll** | `scheduleRenderAll` gộp 120ms |
| Blur compositing | 13 overlay backdrop-blur | **0** | Bỏ `backdrop-blur-sm` modal/backdrop → nền đen đặc |
| DOM sau seed | 5175 nodes | **3953 nodes** | Pagination |

Scroll POS 61 FPS (ổn); memory 17MB; 0 lỗi JS

#### Files
- `js/pos.js` + `js/products.js`: render 60/lần + nút "Hiện thêm" + reset limit theo từ khóa
- `js/config.js`: `upsertChart()` helper (update-in-place + animation=false mobile)
- `js/overview.js`, `js/reports.js`: dùng upsertChart; giữ instance giữa lần render
- `js/app.js`: `scheduleRenderAll()` coalesce 4 onSnapshot
- `index.html`: bỏ 13 backdrop-blur

#### Verified (Playwright, CPU 4x)
POS/Overview/Dashboard số trên ✓; nút "Hiện thêm" 60→120 cả 2 nơi ✓; regression: checkout retry ✓, FAB 4 modal ✓, danh mục↔sản phẩm ✓, dark theme ✓, cartbar ✓

## V8.1.7 (phase8-security-rules)

### Phase 8 — 18/12/2026: Firestore Security Rules (P0 mục cuối)

#### Verified — kiểm chứng bằng Firestore SDK thật (không đăng nhập)
- Read transactions / read root artifacts / **write** / list users: toàn bộ `permission-denied` ✓
- ND đã publish rules chuẩn `isOwner`: `request.auth.uid == userId` — chặn cross-user theo thiết kế
- Path `/artifacts/{projectId}/users/{uid}/...` (js/app.js:405) giữ nguyên — app không bị ảnh hưởng
- File: `firestore.rules` (rules chuẩn + hướng dẫn 2 cách áp dụng), `firebase.json` (CLI-ready)

### V8.1.7 (phase7b-a11y-p0-audit)

### Phase 7b — 18/12/2026: Audit P0 bảo mật + Accessibility (P3)

#### P0 security audit — KẾT QUẢ SẠCH
- AI output: `renderChat` escape HTML trước render, chỉ cho phép **đậm** + xuống dòng (chống XSS từ model) ✓
- Data minimization AI insights: chỉ gửi tổng hợp kỳ + danh mục + 10 giao dịch gần nhất đã ẩn danh (không kèm khách hàng) ✓
- Gemini key + Telegram token: lưu localStorage từ input ND, không hardcode, không export qua backup ✓
- Firebase `apiKey`: client config public-by-design (an toàn nhờ Security Rules — **ND cần tự kiểm Security Rules trên Firebase Console**)
- Lỗi HTML: thiếu quote `stroke-linejoin` SVG mobile-menu-btn (browser tự vá, giờ sửa chuẩn)

#### Accessibility (P3) — DOM audit tự động
- Thêm `aria-label` cho 3 nút icon: menu mobile, đổi theme mobile, đóng menu "Xem thêm" ✓
- 0 input/select thiếu label; 0 img thiếu alt; còn lại đã có aria-label/title ✓

#### Verified (Playwright)
- a11y audit: 0 icon button vô danh, 0 input vô nhãn, 0 img thiếu alt ✓; regression smoke12 pass ✓

### V8.1.6 (phase7-midnight-blue)

### Phase 7 — 18/12/2026: 4 phản hồi ND (FAB cảm ứng, dropdown danh mục, đồng bộ style, giao diện tối mới)

#### 1. FAB "+" chuẩn cảm ứng (ND: khó nhận diện)
- Tăng 56 → **64px**, gradient sky→indigo + glow, pulse ring nhẹ thu hút, :active scale 0.88 phản hồi chạm rõ

#### 2. Đổi danh mục → section sản phẩm cập nhật (bug)
- **Nguyên nhân**: thiếu listener `change` trên `#category` — đổi danh mục không gọi `updateFormFieldsVisibility()` → section nhập hàng (dropdown sản phẩm) không ẩn/hiện
- Fix: thêm listener; xác nhận "Nhập hàng" hiện section, danh mục khác ẩn

#### 3. Đồng bộ style form giao dịch
- Nút submit form thêm shadow-md đồng bộ các nút khác; toàn bộ modal/menu/select dùng chung token màu (bỏ ngoại lệ glass)

#### 4. Giao diện tối "Midnight Blue" — thay đổi toàn diện (ND không thích style cũ)
- **Bỏ hoàn toàn glassmorphism** (backdrop-filter blur, gradient glass, glow neon, !important phủ) — "style cũ" ND không thích chính là glass xanh mờ đục
- Palette mới: nền #0B1220 → modal/card #101A2E → panel #16223B → input #0E1728, viền xanh tím mờ rgba(148,178,255,.10), chữ #E8F0FE/#A9BAD8, accent sky giữ
- Remap toàn bộ bảng dark của framework.css (35 selector); product-card, custom-select, multiselect, settings tabs, radio selector, toast, chat, mobile-report select tất cả đồng bộ phẳng
- Hiệu năng: bỏ blur → render nhanh hơn (POS 183ms, memory 15MB)

#### Verified (Playwright)
- FAB hit-test ✓ menu + 4 nút hành động ✓; import-section ẩn/hiện theo danh mục ✓; dark: body #0B1220, card #101A2E, border/chuẩn token ✓; 0 overflow 5 tab ✓; checkout retry ✓; cartbar narrow/FAB cân bằng giữ nguyên ✓

### V8.1.5 (phase6f-fab-cartbar-balance)

### Phase 6f — 17/12/2026: Cân bằng tổng thể FAB ↔ cartbar (fix nút "+" không bấm được)

#### Fixed — ND báo nút "+" màn hình chính không hoạt động
- **Nguyên nhân**: cartbar (z-45, full-width) đè lên FAB "+" (z-40) khi giỏ còn món ở Tổng quan/Kế hoạch/Giao dịch → bấm "+" hit cartbar
- **Cân bằng z-index tổng thể**: cartbar 45 → **30** (dưới FAB 40, dưới bottom-nav 40, trên nội dung); map z-index hiện rõ: nội dung < cartbar 30 < sidebar-backdrop 30 < FAB/nav/import-backdrop 40 < modals 50 < update-banner 70
- **Cartbar thu hẹp phải (right 92px) khi không ở tab POS** → không lấn vùng FAB; ở POS giữ full-width
- **Menu FAB mở → cartbar ẩn tạm** (không che nút hành động); đóng menu → khôi phục

#### Verified (Playwright hit-test + 10 kịch bản)
- Nút "+" nhận touch khi giỏ có món (hit-test trung tâm trúng FAB) ✓; 4 nút hành động mở đúng modal (Thêm nhanh/Giao dịch/AI/Kế hoạch) ✓; menu mở cartbar ẩn, đóng khôi phục ✓; bar vùng trái nhận touch ✓; POS full-width + không che nút Thanh toán ✓; fit 360px 0 overflow ✓; checkout retry mock pass ✓

### V8.1.4 (phase6e-fast-checkout)

### Phase 6e — 17/12/2026: Bán nhiều sản phẩm không còn lỗi "mạng chập chờn"

#### Fixed — ND báo lỗi khi bán nhiều sản phẩm
- **Nguyên nhân**: transaction đọc tồn kho TỪNG sản phẩm trước khi ghi (N round-trips) → đơn nhiều món + mạng chậm → vượt deadline → "Mạng chập chờn, chưa ghi được đơn"
- **Fix 1 — bỏ N reads**: trừ kho bằng `FieldValue.increment(-qty)` (server-side atomic) — transaction chỉ còn 1 read (check trùng) + N+1 write trong 1 round-trip; check oversell vẫn làm client-side qua modal xác nhận như cũ
- **Fix 2 — retry tự động 3 lần** (delay 600ms/1.2s) cho lỗi mạng/deadline; ALREADY_COMMITTED không retry
- **Fix 3 — offline path cũng dùng increment**: nhiều đơn chờ đồng bộ cùng sản phẩm cộng dồn đúng (trước đây ghi absolute → đơn sau ghi đè đơn trước → sai kho)
- Lỗi sau 3 lần: "Không ghi được sau 3 lần thử — kiểm tra mạng rồi bấm Thanh toán lại (không sợ tính trùng)."

#### Verified (mock Firestore Playwright)
- Fail 2 lần → thành công lần 3 (attempts=3); doc id = checkoutKey; ALREADY_COMMITTED dừng ngay 1 lần + toast đúng; giỏ xóa, receipt hiện, pending key clear; FieldValue.increment là instance Firestore thật

### V8.1.3 (phase6d-checkout-docid)

### Phase 6d — 17/12/2026: ĐÃ KIỂM CHỨNG — fix triệt để lỗi thanh toán + touch cartbar

#### Kiểm chứng bằng Firestore SDK thật (reproduction test)
Dựng trang test load SDK compat 9.22.2 thật, gọi runTransaction với 8 variant:
- ❌ `Transaction.get(QUERY)` (where/limit) → **lỗi chính xác ND báo: "Expected type 'Vd', but it was: a custom Pd object"** — bug của SDK khi get Query trong transaction, KHÔNG liên quan dữ liệu
- ✅ `Transaction.get(DOCUMENT ref)` → hoạt động bình thường
- ✅ txData primitive / Timestamp / Date trong items → serialize bình thường

#### Fixed — Lỗi thanh toán (nguyên nhân thật, khác giả thiết V8.1.2)
- Bỏ query dup-check trong transaction; **dùng `checkoutKey` làm DOCUMENT ID** → kiểm trùng bằng `t.get(docRef)` (hoạt động), idempotent tự nhiên (ghi 2 lần = 1 doc, không thể tính trùng)

#### Fixed — Touch cartbar (nguyên nhân thứ 2 phát hiện khi kiểm chứng)
- **cartbar nằm TRONG `#fab-container` mà `switchTab()` ẩn container này ở tab POS** → bar không nhận touch đúng/không ổn định theo tab. Chuyển cartbar **ra ngoài** fab-container (đứng trực tiếp trong app-container) — tự quản hiển thị mọi tab
- Hit-test Playwright: điểm giữa bar → trúng bar; điểm giữa badge "Xem giỏ" → trúng badge (đã kiểm chứng `elementFromPoint`)
- Spacer 64px dưới nút Thanh toán → nút không bị bar che khi scroll đáy panel

### V8.1.2 (phase6c-pos-fixes)

### Phase 6c — 17/12/2026: Fix 3 lỗi người dùng cuối báo

#### Fixed
- **Thanh toán lỗi "Expected type ... custom Pd object"**: dữ liệu ghi Firestore chứa object không plain → thêm `sanitizeForFirestore()` (JSON roundtrip) cho toàn bộ txData ở cả 2 path (online transaction + offline queue)
- **Điểm chạm "Xem giỏ" không chính xác**: cartbar z-index 30 → 45 (trên FAB stack z-40 vốn nuốt touch vùng phải), cao hơn (min-height 52px, badge "Xem giỏ" touch target ~44px), style cốt lõi viết tay trong style.css (class `bottom-[64px]`/`z-[45]`/`md:hidden` không có trong framework.css sinh tự động)
- **Thông tin phiên bản không đổi mỗi đợt cập nhật**: quy ước mới — MỌI deploy có thay đổi phải bump `APP_VERSION` (V8.1.0 → **V8.1.2**) kèm `APP_BUILD`. Người dùng so version trong Cài đặt là biết bản mới nhất

### Phase 6b — 17/12/2026: Fix POS không bán được khi offline + cartbar không click được

#### Fixed — Người dùng cuối báo cáo
- **"Lên giao dịch bán hàng không thành công"**: Firestore `runTransaction` không hoạt động khi mất mạng → POS luôn báo lỗi. Giờ khi offline POS ghi trực tiếp qua persistence queue (tự đồng bộ khi có mạng, kèm nhãn `savedOffline`), toast "Đã lưu trên máy — sẽ tự đồng bộ". Khi online mà mạng chập chờn: thông báo rõ "bấm Thanh toán lại — không sợ tính trùng" (idempotency key giữ nguyên)
- **"Thông báo giỏ hàng nổi nhưng không click được"**: cartbar nằm trong container `pointer-events-none` mà thiếu `pointer-events-auto` → click bị nuốt. Đã thêm + click khi đang ở tab khác giờ **quay về tab POS** rồi cuộn tới panel giỏ (trước đây scroll vô tác dụng vì panel đang ẩn)

#### Verified (Playwright)
- Cartbar hiện ở POS + giữ trạng thái khi rời tab (nhắc giỏ chờ) + click ở tab khác quay về POS + scroll đúng panel giỏ (top=0) + clear giỏ → ẩn bar

### Phase 6 — 17/12/2026: So sánh kỳ trước + Ngân sách theo danh mục (CẢI TIẾN 3 nốt)

#### Added — So sánh kỳ trước (6.1)
- Mỗi KPI Tổng quan có badge ▲/▼ % so với kỳ trước cùng độ dài (Hôm nay vs Hôm qua, 7 ngày vs 7 ngày trước, Tháng này vs Tháng trước)
- Màu theo "tốt/xấu": thu/doanh thu/LN tăng = xanh; chi tăng = đỏ, giảm = xanh; ẩn khi ngang nhau; "✨ Kỳ đầu có số liệu" khi kỳ trước trống

#### Added — Ngân sách chi theo danh mục (6.2)
- Cài đặt → Danh mục: đặt hạn mức chi cho từng danh mục (lưu trên thiết bị)
- Tổng quan: widget tiến độ ngân sách — % chi, thanh màu (xanh <70% / vàng 70–99% / đỏ ≥100% + "vượt!"), link "Đặt ngân sách" nhảy thẳng Cài đặt
- Drill-down nhẹ: widget ngân sách tuỳ chọn theo kỳ đang xem

#### Improved
- `renderSettingsCategories` escape danh mục qua `esc()` (chống XSS qua tên danh mục)

### Phase 5 — 17/12/2026: Hoàn thiện + QA + Release

#### Added
- **README.md** đầy đủ: tính năng, cài đặt local, deploy GH Pages, Firestore rules khuyến nghị, cơ chế cập nhật PWA, backup, cấu trúc, bảo mật
- Empty-state minh họa SVG cho 5 danh sách (POS/Kế hoạch/Sản phẩm/Giao dịch/Khuyến mại) + fix `.empty-state` đè `.hidden`

#### Fixed
- POS tràn 2px ở 360px: input search `flex-1` (basis 0) + nút "Nhanh" `shrink-0` + padding gọn hơn
- SVG icon Cài đặt hỏng path (thiếu tọa độ)

#### QA — regression tự động (Playwright, Edge headless)
- Fit 360px: 0 overflow toàn app (trước: 2px ở POS)
- Perf: DOM ~1.082 nodes → 2.451 sau khi duyệt tất cả tab; FPS scroll POS 61; tab switch nhanh nhất 59ms / chậm nhất 425ms (overview lần đầu)
- Backup/AI/sync-status/empty-state: smoke4 pass toàn bộ
- Quyết định: **bỏ icon sprite** (~40 khối lặp) — HTML tĩnh + SW precache, không có lợi ích tải; rủi ro regression cao hơn giá trị

### Phase 4c — 17/12/2026: Nút kiểm tra cập nhật + luồng SW chuẩn

#### Added — Kiểm tra cập nhật chủ động
- Cài đặt → Về ứng dụng: nút **"Kiểm tra cập nhật"** — quét server có bản mới; có → hiện banner + toast hướng dẫn; không có → toast xác nhận phiên bản hiện tại
- Tự kiểm tra bản mới ngay khi mở app (4 giây sau load) + mỗi 30 phút (trước đây 60 phút)

#### Fixed — Banner "Có phiên bản mới!" không bao giờ hiện
- Nguyên nhân: `self.skipWaiting()` chạy tự động trong install → SW mới tự kích hoạt ngay, banner không kịp xuất hiện
- Chuẩn luồng PWA: SW mới chờ ở trạng thái *waiting* → banner hiện → người dùng bấm **Cập nhật** → gửi `SKIP_WAITING` → chờ `controllerchange` → reload vào bản mới

### Phase 4b — 17/12/2026: Chart tooltip factory + cache đủ 4 collection

#### Refactor — 4.4 Gỡ lặp code chart
- `chartTooltipOptions()` + `chartPieLabel()` + `chartLineLabel()` trong config.js — thay 9 block tooltip lặp (6 chart reports.js + 2 chart overview.js), giảm ~80 dòng; tooltip tự thích dark mode
- IndexedDB cache đủ 4 collection (thêm plans + promotions cạnh transactions/products)

### Phase 4a — 17/12/2026: Backup/Restore + Trạng thái Offline + AI xác nhận từng trường

#### Added — Sao lưu & Khôi phục dữ liệu (4.3)
- Tab mới **Cài đặt → "Dữ liệu & Sao lưu"**: xuất backup JSON versioned (`schemaVersion: 1`, chứa giao dịch/sản phẩm/kế hoạch/khuyến mại + danh mục tùy chỉnh), **không chứa secrets** (Gemini key, Telegram token, chat)
- Xuất Excel nhiều sheet (GiaoDich / SanPham / KeHoach / KhuyenMai)
- Nhập backup JSON: modal chọn **Hợp nhất** (thêm bản ghi thiếu theo ID, bỏ trùng) hoặc **Thay thế toàn bộ** (xóa + ghi, có xác nhận 2 bước nút đỏ); ghi Firestore theo batch 450 ops, kiểm schema trước khi nhận file

#### Added — Trạng thái đồng bộ 3 mức (4.2)
- Pill trạng thái: **"Đã đồng bộ"** (xanh, fromCache=false) / **"Lưu trên máy — chờ đồng bộ"** (vàng, dữ liệu từ cache Firestore khi offline, SDK tự đồng bộ khi có mạng) / **"Offline — lưu trên máy"** (đỏ)
- Mobile chỉ hiện pill khi cached/offline (không chiếm chỗ topbar khi mọi thứ ổn)

#### Improved — AI nhập liệu xác nhận (4.1)
- Form điền sẵn bởi AI hiển thị **banner vàng "Điền sẵn bởi AI"** + nhãn **✨** trên từng trường AI suy đoán — người dùng biết cần soát trường nào
- Khớp sản phẩm **gần đúng** (exact → chứa chuỗi) thay vì chỉ exact; khi số tiền lệch >15% giá niêm yết hoặc không tìm thấy sản phẩm → cảnh báo toast, không tự gán sai
- AI parse lỗi → **giữ nguyên nội dung** người dùng đã nhập để thử lại (không còn mất text)

#### Fixed
- SVG icon Cài đặt bị hỏng path (thiếu tọa độ) — console error "Expected number"

---

## [V8.0] — Phase 3

### Phase 3g — 17/12/2026: POS + Cài đặt fit 360px + PWA chuẩn app

#### Fixed — Fit màn hình nhỏ (360px, audit tràn ngang từng element)
- POS tràn 38px → 0: nút "Bán nhanh" thu gọn "Nhanh" (icon + text ngắn) trên mobile, search input `min-w-0`, gap grid 10px
- Topbar mobile vỡ 2 dòng → nguyên nhân: `updateSyncStatus()` xóa class `hidden` phá responsive — giờ pill "Đã đồng bộ" **ẩn trên mobile, chỉ hiện khi OFFLINE** (cảnh báo quan trọng)
- Bottom nav nhãn không còn wrap 2 dòng (px-3→px-1)
- Cài đặt: 3 tab pills (Trợ lý AI / Danh mục / Telegram) vừa khung 360px

#### Added — PWA chuẩn app
- manifest.json: `id`, `scope`, `display_override`, `lang`, `dir`, `categories`, icon **maskable 512** (Android adaptive icon)
- **Nút "Cài đặt ứng dụng trên máy này"** (Cài đặt → Về ứng dụng) qua `beforeinstallprompt`; trạng thái đã cài lưu `pwa_installed`; sự kiện `appinstalled` → toast xác nhận
- Hướng dẫn cài iOS (Chia sẻ → Thêm vào Màn hình chính) tự hiện trên iPhone/iPad (không hỗ trợ beforeinstallprompt)
- SW: **offline navigation fallback** — mất mạng mở app vẫn load shell từ cache (`request.mode === 'navigate'` → `./index.html`)
- Cache bump: `?v=8.4`, `sothuchi-v8-cache-v4`

#### Verified (Playwright 360×740)
- POS/Cài đặt: 0 element tràn, screenshot xác nhận topbar 1 dòng + nav nowrap ✓; manifest JSON hợp lệ ✓

### Phase 3f — 17/12/2026: Hiệu năng toàn diện + mobile UX (POS fit, menu, lag)

#### Fixed — Hiệu năng (audit Playwright: 15.006 DOM nodes, 44 backdrop-filter, overview 302ms)
- `renderAll()` giờ **chỉ re-render tab đang mở** — trước đây mỗi snapshot Firestore re-render cả 8 tab (nguyên nhân lag chính)
- **Lazy-clear DOM**: rời tab → list lớn (POS 300 card, lịch sử 500 dòng...) được giải phóng; quay lại render lại trong <100ms. DOM khi dùng 1 tab: 15.006 → **~1.100 nodes**
- Debounce 300ms cho 5 ô search (POS, sản phẩm, lịch sử, kế hoạch, khuyến mại) — không còn render mỗi phím
- Overview: chart chỉ vẽ lại khi dữ liệu đổi (signature range+số lượng+id đầu/cuối) — lần 2 vào tab 486ms → **108ms**
- POS render bằng DocumentFragment (1 lần reflow thay 300)
- Giảm blur: modal glass 24→14px (dark 32→20), blob 130→110px (44 phần tử backdrop-filter chỉ vài phần tử visible tốn GPU)
- Cache bump: `?v=8.3`, `sothuchi-v8-cache-v3`

#### Fixed — POS fit điện thoại (card 133px chật)
- Card sản phẩm compact trên mobile: ảnh 128→80px, padding/gap 16→10px, giá text-sm, tên 13px 2 dòng, thêm hiệu ứng nhấn `active:scale-95`
- **Mini bar giỏ hàng nổi** trên mobile (bottom-62px): số món + tổng tiền, bấm → cuộn tới giỏ — không phải cuộn tìm giỏ sau mỗi lần thêm món; ẩn khi giỏ trống/rời tab

#### Fixed — Menu tương tác
- Bottom nav: nhãn 10→11px, tab active có nền pill `bg-brand-50` + `aria-current` rõ ràng
- Sidebar mobile: thêm **backdrop mờ** — chạm ra ngoài để đóng (trước đây chỉ có nút ✕)

#### Verified (Playwright mobile 360/390px)
- POS không tràn ngang; card 136×206; cartbar hiển thị "2 món / 21.000 ₫" → ẩn khi hủy giỏ ✓
- Sidebar mở/backdrop đóng ✓; bottom tab 74×47 + active pill ✓; search debounce 1ms khi gõ nhanh ✓

### Phase 3e — 17/12/2026: Chống pull-to-refresh + thông báo phiên bản mới + version trong app

#### Added
- **Chống vuốt pull-to-refresh**: `overscroll-behavior-y: none` trên html/body + `contain` trên app-container (Chrome Android không còn kéo-làm-mới khi lướt ở mép trang)
- **Banner "Có phiên bản mới!"** (fixed top, brand): SW phát hiện update → banner với nút **Cập nhật** (reload) + nút đóng; thay cơ chế tự reload đột ngột trước đây; kiểm tra SW mới định kỳ mỗi 60 phút khi app mở
- **Thông tin phiên bản cho người dùng**: màn login footer "Phiên bản V8.0.0 · build"; Cài đặt → card **"Về ứng dụng"** (phiên bản + build + mô tả cơ chế cập nhật) — `window.APP_VERSION`/`APP_BUILD` (config.js)
- sw.js: listener `SKIP_WAITING` (dự phòng), cache bump `sothuchi-v8-cache-v2`, `?v=8.2` toàn bộ 15 module

#### Fixed
- Generator: cover class mới (opacity 60/70/80/90/95, `normal-case`, `underline-offset-*`, `z-[...]`, `%` trong arbitrary value) — framework.css giờ 695 rules, 0 unresolved

#### Verified (Playwright)
- overscroll computed `none`/`contain` ✓; banner ẩn mặc định → hiện → dismiss ✓; banner render đúng (381px, giữa màn) ✓; version hiển thị login + settings ✓

### Phase 3d — 17/12/2026: A11y hoàn thiện + iOS PWA meta (3.6/3.7)

#### Added
- `aria-current="page"` trên tab đang active (sidebar + bottom nav), xóa sạch khi chuyển tab
- Trả focus về nút FAB khi đóng modal quick-add
- iOS PWA: `apple-touch-icon`, `apple-mobile-web-app-capable/status-bar-style/title`

#### Ghi chú
- Touch target bottom-tab ≈44px đạt chuẩn (icon 20px + text + padding); focus-visible/reduced-motion/color-scheme đã có từ 3a; modal đã có transition open/close sẵn

### Phase 3c — 17/12/2026: Ghi nhanh 1 chạm từ Tổng quan (3.5)

#### Added
- FAB action "Thêm nhanh 1 chạm" (hiện ở tab Tổng quan/Kế hoạch/Giao dịch) mở modal rút gọn: thu/chi toggle, số tiền lớn + preview VND trực tiếp, danh mục **gợi ý theo tần suất lịch sử**, ghi chú tùy chọn
- Chống double-submit (khóa nút + cờ `isQuickAddSaving`); date dùng `getTodayVN()`
- Toast có nút **Hoàn tác** (6s) — `showToastUndo()`: undo xóa giao dịch vừa tạo (an toàn vì quick-add không đụng tồn kho)
- Modal quick-add có `role="dialog"`/`aria-modal`/`aria-labelledby`, Esc đóng, backdrop click đóng
- Schema giao dịch đầy đủ (promoId, discountAmount, exportZero... = giá trị ròng) — tương thích mọi luồng báo cáo

#### Verified (Playwright + mock Firestore)
- Lưu 1 bản ghi đúng schema; preview "125.000 ₫"; submit 2 lần nhanh → chỉ 1 bản ghi; undo xóa về 0; Esc đóng modal ✓

### Phase 3b — 17/12/2026: Dashboard "Tổng quan" mới + điều hướng lại

#### Added
- Tab **Tổng quan** là màn mặc định sau đăng nhập (D6): lời chào theo giờ + tên user, ngày Việt Nam, chọn kỳ nhanh (Hôm nay/7 ngày/Tháng này/Tất cả — lưu localStorage)
- 5 KPI theo D7: Tổng thu, Tổng chi, Dòng tiền ròng, Doanh thu bán hàng, LN gộp (COGS) — tất cả qua `computeFinancials()`
- Biểu đồ Thu−Chi 14 ngày gần nhất (bar) + Cơ cấu chi (doughnut + custom legend có %) — Chart.js, đúng màu dark mode, render lại khi đổi theme
- Widget Giao dịch gần (5) + Cảnh báo kho (hết hàng/sắp hết ≤10) với empty-state; nút drill-down "Xem tất cả" / "Xem kho"
- File mới `js/overview.js` (~250 dòng); `window.renderOverview()` gọi khi: switchTab, renderAll (data về), toggleTheme
- KPI màu chữ âm (rose) khi dòng tiền ròng < 0

#### Changed
- Điều hướng theo 3.4: sidebar = Tổng quan · POS · Giao dịch · Sản phẩm & Kho · Kế hoạch · Khuyến mại · Báo cáo & AI · Cài đặt; bottom mobile = Tổng quan · Bán hàng · Sản phẩm · Giao dịch · Xem thêm
- "Báo cáo & AI" (tab dashboard cũ) chuyển vào more-menu mobile; nhãn "Lịch sử" → "Giao dịch", "Sản phẩm" → "Sản phẩm & Kho"
- page-title đồng bộ; SW precache thêm overview.js

#### Verified (Playwright headless)
- Nav mới + more-menu link Báo cáo & AI ✓; switchTab('overview') panel hiện ✓; greeting/empty-state ✓
- KPI với data giả: 500.000/200.000/300.000/500.000 ₫ ✓; XSS mock `<b>inject</b>` bị escape ✓; cảnh báo kho ✓; legend cơ cấu chi ✓

### Phase 3a — 17/12/2026: Design system thuần thay Tailwind CDN + a11y nền

#### Added
- `css/framework.css` (~2.000 dòng): design tokens (:root + .dark), reset lite, keyframes, **688 utility rules sinh tự động** từ audit 700+ class dùng thật (script generator, 0 unresolved) — thay thế Tailwind CDN runtime, chạy được `file://`
- Components/a11y layer: `:focus-visible` ring, `.skeleton`, `.empty-state`, iOS safe-area (`.pwa-safe-bottom`), `prefers-reduced-motion`, `color-scheme` dark
- `role="dialog" aria-modal="true"` cho 8 modal + `aria-labelledby` cho 3 modal có tiêu đề
- Esc đóng modal hiển thị trên cùng (tái dùng modal mapping của theme.js)
- Tạm dừng animation trang trí khi tab ẩn (`visibilitychange` + `.animations-paused`)

#### Changed
- **Gỡ Tailwind CDN runtime + config inline + `<style>` radio trong body** (index.html); rule radio chuyển vào style.css
- 18 class "ghost" (gray-150/250/550, slate-350…750, rose-450/850, brand-850, teal-500, blue-600, violet, red-50, h-4.5…) được định nghĩa giá trị gần đúng trong generator — không phải sửa HTML/JS
- Blob trang trí giảm 4 → 2 (hiệu năng mobile, giữ glass identity)
- Bottom nav mobile có safe-area iOS (`env(safe-area-inset-bottom)`)
- Version đồng bộ "V8": title, h1 login, manifest (`name`, `theme_color` #0284c7); SW precache thêm framework.css
- Sửa typo `grid-template-cols` → `grid-template-columns` (style.css — grid multi-select POS từng bị vỡ)

#### Notes
- Zero-regression: HTML/JS giữ nguyên class Tailwind; framework.css sinh đúng tập đó; style.css giữ nguyên glass overrides
- Smoke test Playwright (Edge headless, 414×896): utilities render đúng (flex, text-sm, rounded-3xl, gradient, space-y, dark mode rgb(7,13,25))

### Phase 2 — 17/12/2026: P0 Bảo mật & AI an toàn

#### Added
- `esc()` util chống XSS; áp vào mọi điểm `innerHTML` chứa dữ liệu người dùng (giao dịch, kế hoạch, POS, sản phẩm, khuyến mại, dropdown) + chat AI (escape trước, markdown sau)
- Gemini: key qua header `x-goog-api-key`; timeout 30s (AbortController); giới hạn 3 lần thử, chỉ model ổn định; lỗi key sai dừng ngay
- Chat AI data minimization: chỉ gửi KPI kỳ + tổng hợp danh mục + 60 giao dịch gần nhất đã ẩn danh; lịch sử chat giới hạn 10 tin
- Cảnh báo bảo mật token Telegram trong UI Cài đặt (lưu client-side, tránh máy dùng chung)
- Firestore persistence (`synchronizeTabs: true`) + chỉ báo trạng thái đồng bộ ở header (Đã đồng bộ / Offline — lưu trên máy)

#### Changed
- SW: cache `sothuchi-v8-cache-v1`, `?v=8.1` khớp HTML, precache đủ 14 module, cài cache từng phần (`Promise.allSettled`) — CDN lỗi không phá cài đặt
- Telegram scheduler: chỉ đánh dấu "đã gửi" sau khi API xác nhận 200 OK; cờ dedup đồng bộ localStorage ↔ IndexedDB giữa app và Service Worker (tránh gửi báo cáo trùng)

### Phase 1 — 17/12/2026: P0 Đúng đắn dữ liệu tài chính & tồn kho

#### Added
- `computeFinancials()` (config.js): Finance Engine tập trung — tách rõ Tổng thu, Tổng chi, Dòng tiền ròng, Doanh thu bán hàng (POS), COGS từ snapshot dòng hàng, LN gộp, AOV
- Helper múi giờ `getTodayVN()` / `toDateInputVN()` (Asia/Ho_Chi_Minh) — thay mọi `toISOString()` nghiệp vụ (tránh lệch ngày lúc nửa đêm)
- Snapshot `price`/`costPrice` tại thời điểm ghi cho giao dịch thủ công + hoàn thành kế hoạch
- Idempotency POS: `checkoutKey` + kiểm tra trùng trong transaction; chặn oversell tại thời điểm commit; khóa nút chống double-click

#### Changed
- KPI: nhãn "Lợi Nhuận" → "Dòng Tiền Ròng"; "Tỷ Suất LN Gộp" → "Tỷ Suất Dòng Tiền"; thẻ so sánh thêm "Doanh thu bán hàng" + "LN gộp bán hàng"; XLSX/Telegram/AI đồng bộ nhãn
- Ghi/xóa/sửa giao dịch và POS checkout chuyển sang `runTransaction` Firestore (nguyên tử, đọc tồn mới nhất)
- Listener Firestore lưu `unsubscribe`, dọn sạch khi logout/đổi user (`cleanupUserSession`); `handleLogout()` thống nhất 3 nút đăng xuất

#### Fixed
- Bug B4: listener `exportReasonSelect` cộng dồn mỗi lần submit
- Bug B2: class `animate-scale-in` được dùng nhưng chưa định nghĩa → thêm keyframes
- Bug B1: `animation: ... double` cú pháp sai → 2/5 blob nền không chạy
- `showError` khóa loading-overlay vĩnh viễn → hiện 5s + toast, khôi phục overlay
- Crash tiềm ẩn `date.split` khi giao dịch thiếu ngày (báo cáo sparkline + sản phẩm)
- Validate số lượng bán nhanh POS; `reload(true)` deprecated → `reload()`; thiếu `</head>`; alert() login → toast

#### ⚠️ Chưa kiểm chứng
- TC-01…TC-10 (TEST_PLAN) cần Firebase credential thật — đã pass kiểm tra cú pháp tĩnh

### Phase 0 — 17/12/2026: Khởi tạo hạ tầng nâng cấp

#### Added
- `chat_Thu_chi.md` — nhật ký dự án, quyết định kỹ thuật, log theo phase
- `PROJECT_AUDIT.md` — audit đầy đủ hiện trạng (bug, bảo mật, dữ liệu, UI/UX, hiệu năng, độ lệch local/GitHub)
- `IMPLEMENTATION_PLAN.md` — kế hoạch 6 phase theo thứ tự ưu tiên P0 → P3 của `DE_XUAT_NANG_CAP_SO_THU_CHI_AI.md`
- `TEST_PLAN.md` — 37 test case trải 5 phase + smoke test
- Git local: commit baseline + tag `v7.6-local-baseline`; remote `origin` (huyhoanghp/So_thu_chi_AI); nhánh `archive/github-main` lưu bản cũ GitHub (kèm 2 file legacy root `app.js`, `style.css`)

#### Changed
- `.gitignore`: thêm ngoại lệ `!icon-192.png`, `!icon-512.png` (trước đó rule `*.png` loại cả icon PWA)

#### Fixed
- (chưa có — Phase 1 trở đi)

---

## [v7.6-local] — 17/12/2026 (baseline)

Trạng thái local trước khi nâng cấp (commit `53329ac`, tag `v7.6-local-baseline`):
- PWA Sổ Thu Chi Pro V7: 7 tab (POS, Kế hoạch, Sản phẩm, Lịch sử, Khuyến mại, Báo cáo, Cài đặt), 8 modal
- Firestore + Firebase Auth, IndexedDB cache 1 chiều, POS + kho + khuyến mãi 3 loại, báo cáo Chart.js 7 biểu đồ, Gemini AI (nhập liệu + chat), Telegram bot (cảnh báo + báo cáo hẹn giờ), giọng nói vi-VN, dark/light theme
- Đã biết tồn tại 6 bug + các rủi ro bảo mật/dữ liệu — chi tiết trong `PROJECT_AUDIT.md`
- GitHub main cũ hơn local; `app.js` + `style.css` root trên GitHub là legacy không được tham chiếu
