# 📜 CHANGELOG — SỔ THU CHI AI

Định dạng tham chiếu [Keep a Changelog](https://keepachangelog.com/). Phiên bản sản phẩm đồng bộ: HTML title, manifest.json, sw.js CACHE_NAME, cache-buster `?v=`.

---

## [Unreleased] — V8.0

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
