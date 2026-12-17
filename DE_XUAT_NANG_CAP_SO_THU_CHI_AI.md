# KẾ HOẠCH AUDIT VÀ NÂNG CẤP DỰ ÁN SỔ THU CHI AI

- **Repository:** https://github.com/huyhoanghp/So_thu_chi_AI
- **Nhánh được rà soát:** `main`
- **Ngày lập báo cáo:** 17/12/2026
- **Mục tiêu:** Đánh giá hiện trạng và giao nhiệm vụ cho coding agent khác nâng cấp ứng dụng theo hướng dễ dùng, đáng tin cậy, an toàn dữ liệu và có giá trị thực tế cho cá nhân/hộ kinh doanh.
- **Nguyên tắc quan trọng:** Nâng cấp trên nền mã nguồn hiện hữu; không viết lại toàn bộ, không thay framework/công nghệ hoặc xóa chức năng đang hoạt động nếu chưa có phân tích tác động và lý do kỹ thuật rõ ràng.

---

## PHẦN A — KẾT QUẢ ĐÁNH GIÁ HIỆN TRẠNG

### 1. Phạm vi và giới hạn audit

Đã rà soát cấu trúc repository công khai và các tệp mã nguồn chính, bao gồm `index.html`, `app.js`, `js/`, `css/style.css`, `manifest.json`, `sw.js` và `README.md`. Việc đánh giá tập trung vào kiến trúc, luồng nghiệp vụ, giao dịch/tồn kho, tính toán tài chính, AI, bảo mật, PWA và UI/UX.

Đây là **source-code audit**, không phải kiểm thử end-to-end trên tài khoản Firebase thật. Không có quyền truy cập Firebase Console, Firestore Security Rules đang triển khai, dữ liệu người dùng, API key thực tế hay các tài khoản Google/Gemini/Telegram. Vì vậy, agent tiếp nhận phải xác minh các cấu hình triển khai trước khi kết luận chúng an toàn hoặc hoạt động đúng. Không được mặc định rằng một cấu hình không có trong repository chắc chắn không tồn tại ở Firebase Console.

### 2. Hiện trạng dự án

Dự án đã có nền tảng chức năng đáng kể, không nên xem là một bản demo chỉ có giao diện. Các nhóm chức năng được nhận diện trong mã nguồn:

- Đăng nhập Google và sử dụng Firebase Authentication/Cloud Firestore.
- Ghi nhận giao dịch thu, chi; lịch sử giao dịch; kế hoạch tài chính.
- Quản lý sản phẩm, giá vốn/giá bán và tồn kho.
- POS, giỏ hàng, khuyến mại và ghi nhận bán hàng.
- Dashboard, báo cáo, biểu đồ và thống kê sản phẩm.
- Gemini AI hỗ trợ phân tích/nhập liệu; nhập liệu giọng nói.
- Tích hợp Telegram để gửi báo cáo/thông báo.
- Giao diện responsive, theme sáng/tối, manifest và service worker cho PWA.

**Kết luận:** Dự án có tiềm năng trở thành ứng dụng quản lý tài chính kết hợp quản lý bán hàng cho cá nhân/hộ kinh doanh. Việc cần làm không phải thêm thật nhiều chức năng rời rạc mà là củng cố độ tin cậy nghiệp vụ, thống nhất luồng thao tác và tổ chức lại dashboard/UI theo mức độ quan trọng của thông tin.

### 3. Những vấn đề tồn tại đã nhận diện

#### 3.1. UI/UX và điều hướng

1. Trang mặc định sau đăng nhập hiện chuyển sang POS. Với một ứng dụng mang tên Sổ Thu Chi, người dùng cần nhìn thấy tổng quan tài chính trước; POS nên là hành động nổi bật nhưng không nhất thiết là màn hình chủ mặc định cho mọi đối tượng.
2. Chức năng được chia thành nhiều tab và một số mục bị đẩy vào menu “Xem thêm” trên di động. Người dùng mới có thể khó hiểu nên bắt đầu từ đâu và cần nhiều lần chạm để ghi một khoản thu/chi.
3. CSS sử dụng nhiều hiệu ứng kính mờ, blur, lớp nền và animation. Cần tiết chế để tăng độ rõ chữ, tương phản, tốc độ hiển thị và tính nhất quán trên điện thoại cấu hình trung bình.
4. Các trạng thái rỗng, đang tải, lỗi mạng, lưu thành công, chưa đồng bộ và thao tác có thể hoàn tác cần được chuẩn hóa thành một hệ thống UI nhất quán.
5. Custom select cần được kiểm tra khả năng truy cập bàn phím, focus, ARIA và thao tác trên màn hình cảm ứng. Không được chỉ ẩn select gốc rồi thay bằng các phần tử `div` không có ngữ nghĩa tương tác.
6. Cần kiểm tra liên kết đăng xuất ở mọi vị trí. Mã hiện tại có nhiều nút đăng xuất theo vị trí giao diện nhưng phần khởi tạo chính chỉ cho thấy việc gắn sự kiện cho một ID đăng xuất; agent cần xác minh và sửa thống nhất.
7. Cần kiểm tra CSS có khai báo `grid-template-cols` (khả năng là lỗi chính tả của `grid-template-columns`) và sửa nếu selector đó thực sự được sử dụng.

#### 3.2. Logic tài chính và độ chính xác báo cáo

1. KPI đang đặt nhãn “Lợi nhuận” nhưng tính theo `totalIncome - totalExpense`. Đây là chênh lệch thu/chi hoặc dòng tiền ròng theo dữ liệu đã ghi, không tự động tương đương lợi nhuận kế toán.
2. Thống kê lợi nhuận sản phẩm có nguy cơ dùng một giá vốn đại diện cho toàn bộ số lượng sản phẩm trong kỳ. Nếu giá nhập thay đổi theo thời gian, hoặc giao dịch cũ chỉ tham chiếu giá vốn hiện tại, lợi nhuận lịch sử sẽ sai.
3. Cần tách rõ: tổng thu, tổng chi, dòng tiền ròng, doanh thu bán hàng, giá vốn hàng bán (COGS), lợi nhuận gộp và chi phí vận hành. Không gộp các khái niệm thành một KPI gây hiểu nhầm.
4. Cần chuẩn hóa cách xử lý hoàn tiền, hủy giao dịch, chiết khấu, phí, giao dịch âm/dương, giao dịch sửa/xóa và ngày ghi nhận.
5. Tiền VND nên được xử lý bằng số nguyên đồng hoặc quy tắc decimal rõ ràng, tránh lỗi số thực khi cộng/trừ/chiết khấu.

#### 3.3. Giao dịch, POS và tồn kho

1. Luồng thêm giao dịch thủ công đang lưu bản ghi giao dịch và cập nhật tồn kho bằng các thao tác Firestore riêng biệt. Nếu một thao tác thành công nhưng thao tác kia thất bại, dữ liệu giao dịch và tồn kho có thể lệch nhau.
2. POS đang gom ghi giao dịch và cập nhật tồn kho bằng batch, tốt hơn luồng thủ công, nhưng cập nhật tồn theo snapshot phía client và phép increment vẫn có thể không ngăn được bán vượt tồn khi nhiều thiết bị/phiên bán cùng lúc.
3. Cần một cơ chế nhất quán để mọi biến động kho đều đi qua một luồng ghi nhận. Mỗi biến động phải có lý do, thời điểm, số lượng trước/sau và liên kết giao dịch.
4. Cần xử lý idempotency để nhấn thanh toán nhiều lần, mất mạng rồi thử lại hoặc retry không tạo đơn/giao dịch trùng.
5. Cần xác định quy tắc rõ ràng cho sửa/xóa hóa đơn, trả hàng, hoàn tiền, nhập kho, điều chỉnh kho và cho phép bán âm kho (nếu nghiệp vụ cho phép thì phải có xác nhận/quyền và nhật ký).

#### 3.4. AI và nhập liệu thông minh

1. Danh sách model Gemini đang hard-code nhiều lựa chọn, gồm cả biến thể cũ/experimental. Cần đối chiếu danh mục model và API hiện hành của Google tại thời điểm triển khai; không tự giả định model nào còn khả dụng.
2. Cơ chế thử nhiều model và nhiều API version tuần tự có thể làm phản hồi rất chậm khi API key sai, model không tồn tại hoặc dịch vụ lỗi. Cần timeout, giới hạn retry, phân loại lỗi và model cấu hình tập trung.
3. Yêu cầu AI phân tích đang có nguy cơ gửi toàn bộ lịch sử giao dịch, bao gồm dữ liệu chi tiết không liên quan đến câu hỏi. Cần giảm thiểu dữ liệu gửi đi, chỉ tổng hợp/phạm vi liên quan và cho người dùng biết dữ liệu nào sẽ được gửi.
4. Nội dung trả về từ AI đang được chuyển thành HTML và đưa vào `innerHTML`; cần sanitize nghiêm ngặt hoặc render bằng DOM/text an toàn để ngăn nội dung không tin cậy tạo HTML/script ngoài ý muốn.
5. AI nhập liệu cần phân biệt rõ dữ liệu AI suy đoán và dữ liệu người dùng xác nhận. Không để AI tự ghi giao dịch hoặc tự thay đổi tồn kho khi người dùng chưa xem lại và xác nhận.
6. Ghép tên sản phẩm bằng so sánh chính xác có thể bỏ sót trường hợp sai khác dấu, viết tắt hoặc tên gần giống. Cần cơ chế gợi ý kết quả gần đúng và yêu cầu chọn xác nhận, không tự gán nhầm sản phẩm.
7. Ngày hiện tại ở một số luồng được lấy bằng `toISOString()` (UTC), trong khi ứng dụng phục vụ người dùng Việt Nam. Điều này có thể lệch ngày quanh thời điểm nửa đêm theo múi giờ Việt Nam. Cần một hàm ngày/giờ dùng chung, mặc định `Asia/Ho_Chi_Minh`.

#### 3.5. Bảo mật, đồng bộ, PWA và vận hành

1. Gemini API key đang được lưu ở `localStorage` và gọi trực tiếp từ trình duyệt. Dữ liệu này có thể bị đọc bởi mã chạy cùng origin hoặc qua máy dùng chung. Cần đánh giá mô hình proxy/server-side phù hợp với kiến trúc triển khai.
2. Telegram Bot Token là bí mật truy cập bot nhưng hiện được lưu ở phía trình duyệt/localStorage và dùng gọi Telegram API trực tiếp. Không được coi token này như một cấu hình công khai. Nên chuyển sang backend/serverless function và secret manager; nếu chưa thể chuyển, phải tắt tính năng gửi Telegram từ bản production hoặc cảnh báo rõ rủi ro, không trình bày đó là phương án bảo mật.
3. Firebase Web API key xuất hiện trong mã client **không tự động là lỗ hổng**, vì đây thường là cấu hình định danh ứng dụng công khai. Điều phải xác minh là Firestore Security Rules, Authentication, App Check và giới hạn API key theo domain/API phù hợp. Repository đã rà soát chưa thấy tệp rules để kiểm tra.
4. Chưa thấy cấu hình bật Firestore web offline persistence trong mã nguồn được kiểm tra. Web persistence của Firestore không nên được giả định là tự bật; cần lựa chọn và cấu hình có chủ đích, kèm cảnh báo về dữ liệu nhạy cảm trên thiết bị dùng chung.
5. Service worker dùng tên cache/phiên bản cũ và danh sách precache chưa đồng bộ với các script hiện trang tải (đặc biệt các module Telegram/custom select và phiên bản script). Điều này có thể khiến bản PWA đã cài chạy asset không đồng nhất hoặc thiếu tài nguyên khi offline.
6. Lịch gửi Telegram hiện được kích hoạt bằng `setInterval` trong trang. Cách này chỉ đáng tin khi trang còn chạy; không phải bộ lập lịch nền đáng tin cậy cho PWA. Ngoài ra, cần chỉ đánh dấu đã gửi sau khi Telegram xác nhận gửi thành công để có thể retry khi thất bại.
7. Các listener Firestore cần lưu hàm unsubscribe và dọn dẹp khi logout/đổi user/tái khởi tạo, tránh listener trùng và dữ liệu người dùng cũ còn được cập nhật vào state.
8. Chưa thấy bộ test, tài liệu triển khai, Firestore rules hoặc hướng dẫn backup/restore đầy đủ trong các tệp gốc đã kiểm tra. README hiện rất sơ sài. Cần xác minh có cấu hình ở nơi khác trước khi thêm mới.
9. Có `app.js` ở root và `js/app.js` cùng tồn tại; cần xác định file nào đang được tải thực tế, file nào là legacy/orphan, cập nhật README và chỉ xóa sau khi xác nhận không có tham chiếu.

---

## PHẦN B — 05 CẢI TIẾN ĐÁNG KỂ ĐỀ XUẤT

## CẢI TIẾN 1 — TÁI THIẾT KẾ UI/UX THEO HƯỚNG MOBILE-FIRST FINANCE WORKSPACE

**Mục tiêu:** Biến ứng dụng thành công cụ có thể dùng nhanh mỗi ngày, ưu tiên điện thoại, giảm thao tác và giúp người dùng nhìn thấy tình hình tài chính ngay khi mở app.

### Đề xuất thiết kế

**A. Dashboard mới làm màn hình mặc định**

- Phần đầu: lời chào/ngày hiện tại, bộ lọc kỳ xem (Hôm nay, 7 ngày, Tháng này, Tùy chọn) và trạng thái đồng bộ.
- Nhóm KPI trọng tâm: Tổng thu, Tổng chi, Dòng tiền ròng, Ngân sách còn lại. Nếu có dữ liệu bán hàng thì hiển thị thêm Doanh thu và Lợi nhuận gộp riêng, không gộp vào dòng tiền.
- Biểu đồ thu/chi theo ngày hoặc tháng, cho phép chạm để xem giá trị chi tiết.
- Cơ cấu chi theo danh mục; giao dịch gần đây; khoản sắp đến hạn; cảnh báo ngân sách vượt ngưỡng; cảnh báo sắp hết hàng (chỉ hiện nếu người dùng bật/đang dùng quản lý kho).
- Mỗi widget có trạng thái loading, empty, error và nút đi tới màn hình chi tiết.

**B. Điều hướng theo tác vụ**

Gợi ý cấu trúc điều hướng:

1. Tổng quan.
2. Giao dịch.
3. POS/Bán hàng.
4. Sản phẩm & Kho.
5. Báo cáo & AI.
6. Cài đặt (đặt trong menu phụ trên mobile).

Thanh điều hướng dưới mobile nên ưu tiên: Tổng quan, Giao dịch, POS, Báo cáo, Khác. Nút hành động nổi hoặc nút `+` phải mở đúng menu ghi nhanh, không che nội dung và không cản thao tác một tay. Cho phép cấu hình trang mặc định hoặc ghi nhớ workspace gần nhất khi phù hợp.

**C. Luồng ghi thu/chi nhanh**

- Mở form bằng một thao tác từ dashboard.
- Các trường cốt lõi: loại Thu/Chi, số tiền, danh mục, ngày, tài khoản/phương thức thanh toán (nếu có), ghi chú.
- Đề xuất danh mục dựa trên lịch sử nhưng người dùng luôn có quyền đổi.
- Hiển thị số tiền theo định dạng VND; không làm mất giá trị khi mở/đóng bàn phím trên mobile.
- Có lưu nháp, xác nhận lưu, phản hồi thành công/thất bại và hoàn tác khi an toàn.
- Các trường nâng cao (đính kèm ảnh, đối tượng, nhãn, lặp định kỳ) để trong phần mở rộng, tránh làm form đầu tiên quá dài.

**D. Hệ thống thiết kế**

- Dùng một bộ token màu, khoảng cách, bán kính, shadow, typography và component dùng chung.
- Giảm blur/backdrop-filter/animation trang trí; ưu tiên nền trung tính, nội dung dễ đọc, độ tương phản đủ tốt.
- Màu thu/tiền vào, chi/tiền ra, cảnh báo và trạng thái đồng bộ phải nhất quán; không chỉ dùng màu để truyền đạt ý nghĩa.
- Có dark mode thực sự dễ đọc; tôn trọng `prefers-reduced-motion`.
- Nút chạm mục tiêu khoảng 44×44 CSS px khi có thể; hỗ trợ bàn phím, focus-visible, label, aria-label và screen reader.
- Form, modal, dropdown, chart và bottom sheet phải kiểm tra trên các viewport điện thoại phổ biến và desktop.

### Tiêu chí nghiệm thu

- Người dùng mới có thể tìm ra cách thêm một khoản thu/chi mà không cần hướng dẫn.
- Từ dashboard, thao tác mở form và lưu giao dịch cần ít bước, không có trường bắt buộc vô lý.
- Không có nút điều hướng/đăng xuất nào bị vô hiệu; tất cả nút có hành động rõ ràng.
- Kiểm thử thủ công tối thiểu ở màn hình 360px, 390px, 430px và desktop; không tràn ngang, không che nút, không bị bottom nav che nội dung.
- Đạt kiểm tra cơ bản về keyboard navigation, focus, label và tương phản.

## CẢI TIẾN 2 — TRỢ LÝ NHẬP LIỆU THÔNG MINH: NHANH, CÓ KIỂM SOÁT VÀ MINH BẠCH

**Mục tiêu:** Giảm thời gian nhập liệu nhưng không để AI trở thành nguồn quyết định dữ liệu tài chính.

### Đề xuất triển khai

- Nâng cấp nhập liệu bằng văn bản/giọng nói theo ngôn ngữ tự nhiên, ví dụ: “Sáng nay mua cà phê 35 nghìn, thanh toán tiền mặt”.
- AI trả về dữ liệu có cấu trúc theo schema cố định: loại giao dịch, số tiền, tiền tệ, ngày giờ, danh mục gợi ý, phương thức thanh toán, ghi chú, sản phẩm/đối tượng nếu có, độ tin cậy và các trường còn thiếu.
- UI hiển thị bản xem trước trước khi lưu. Người dùng có thể sửa từng trường và phải bấm xác nhận.
- Khi thiếu số tiền/ngày/danh mục hoặc có nhiều cách hiểu, hỏi lại đúng phần thiếu thay vì tự điền bừa.
- Gợi ý danh mục dựa trên danh mục đã có. Với sản phẩm, đưa ra danh sách khớp gần đúng để người dùng xác nhận; không tự ghép nếu độ tin cậy thấp.
- Có thể bổ sung OCR hóa đơn/ảnh biên lai ở giai đoạn sau, nhưng ảnh phải được người dùng chủ động chọn và xác nhận dữ liệu trích xuất.
- AI chỉ giải thích, phân loại và gợi ý. Phép cộng/trừ, doanh thu, tồn kho, giá vốn và lợi nhuận phải được tính bởi logic nghiệp vụ xác định trong ứng dụng.
- Chỉ gửi cho Gemini tập dữ liệu tối thiểu cần thiết (ưu tiên số liệu tổng hợp theo kỳ/danh mục), không gửi toàn bộ lịch sử và thông tin cá nhân nếu không cần. Trước lần đầu gửi dữ liệu chi tiết cần giải thích và xin phép phù hợp.
- Tập trung cấu hình model/API ở một module. Đối chiếu model với tài liệu Google hiện hành; timeout, retry có giới hạn, thông báo lỗi hữu ích và fallback không làm treo UI.
- Không đưa AI key hoặc Telegram Bot Token vào mã nguồn public. Ưu tiên gọi dịch vụ qua endpoint server-side có xác thực, giới hạn tốc độ và secret manager.
- Render phản hồi AI an toàn; không chèn HTML thô của model vào DOM.

### Tiêu chí nghiệm thu

- Thử ít nhất 30 câu nhập liệu tiếng Việt: có dấu/không dấu, nhiều cách nói số tiền, ngày tương đối, câu thiếu trường và câu có nhiều khoản.
- Không có trường hợp AI tự lưu giao dịch hoặc điều chỉnh kho mà chưa có xác nhận.
- Parse lỗi hoặc API timeout phải giữ nguyên nội dung người dùng đã nhập.
- Có thể sửa dữ liệu trước khi lưu; log/feedback cho biết trường nào là gợi ý AI.
- Kiểm thử model sai, API key thiếu, mất mạng, quota bị giới hạn và response không đúng JSON.

## CẢI TIẾN 3 — DASHBOARD TÀI CHÍNH VÀ BÁO CÁO CHÍNH XÁC, CÓ THỂ GIẢI THÍCH

**Mục tiêu:** Chuyển báo cáo thành công cụ giúp người dùng hiểu tiền đi đâu, tình hình kinh doanh ra sao và cần chú ý điều gì.

### Đề xuất triển khai

- Định nghĩa rõ các chỉ số:
  - **Tổng thu:** các khoản thu đã ghi nhận theo bộ lọc.
  - **Tổng chi:** các khoản chi đã ghi nhận theo bộ lọc.
  - **Dòng tiền ròng:** tổng thu trừ tổng chi trong phạm vi dữ liệu đã ghi.
  - **Doanh thu bán hàng:** tổng giá trị bán theo quy tắc đã xác định (nêu rõ có/không gồm giảm giá, hoàn tiền).
  - **Giá vốn hàng bán (COGS):** tính theo giá vốn được chụp tại thời điểm phát sinh giao dịch hoặc theo một phương pháp giá vốn được xác định rõ.
  - **Lợi nhuận gộp:** doanh thu bán hàng trừ COGS; không lấy tổng thu trừ tổng chi để thay thế.
  - **Chi phí vận hành** và **kết quả sau chi phí** chỉ hiển thị nếu nghiệp vụ và dữ liệu đủ để tính.
- Sửa nhãn KPI hiện tại cho đúng bản chất dữ liệu. Nếu chưa đủ dữ liệu để tính lợi nhuận, hiển thị “Chưa đủ dữ liệu tính lợi nhuận” thay vì đưa ra số gây hiểu nhầm.
- Lưu snapshot giá vốn/giá bán/giảm giá tại từng dòng hàng trong giao dịch để lịch sử không thay đổi khi người dùng sửa thông tin sản phẩm về sau.
- Dashboard có so sánh kỳ trước, xu hướng thu/chi, cơ cấu chi, ngân sách theo danh mục, top sản phẩm và cảnh báo hàng tồn thấp (khi bật quản lý kho).
- Cho phép drill-down: nhấn vào chỉ số/biểu đồ để xem danh sách giao dịch cấu thành con số đó.
- Mọi báo cáo phải dùng chung một bộ hàm tính toán; không để dashboard, trang báo cáo và AI tự tính theo ba cách khác nhau.
- Chuẩn hóa ngày theo timezone cấu hình, mặc định `Asia/Ho_Chi_Minh`; xử lý chính xác thời điểm giao dịch ở ranh giới ngày/tháng/năm.
- AI phân tích dựa trên cùng bộ số liệu đã tính, nêu kỳ dữ liệu, cách tính và giao dịch/nhóm số liệu liên quan để người dùng kiểm chứng.

### Tiêu chí nghiệm thu

- Có bộ test cho tổng thu, tổng chi, dòng tiền ròng, COGS, lợi nhuận gộp, hoàn tiền, giảm giá và giao dịch bị hủy.
- Thay đổi giá nhập sản phẩm hiện tại không làm thay đổi kết quả lợi nhuận của giao dịch lịch sử.
- Số liệu KPI khớp với tổng các giao dịch trong danh sách chi tiết sau khi áp dụng cùng bộ lọc.
- Nhấn vào biểu đồ/KPI mở được dữ liệu chi tiết phù hợp.
- Ngày tháng nhất quán với giờ Việt Nam khi kiểm thử sát 00:00 và thời điểm chuyển tháng/năm.

## CẢI TIẾN 4 — SỔ CÁI GIAO DỊCH, POS VÀ TỒN KHO AN TOÀN, NHẤT QUÁN

**Mục tiêu:** Đảm bảo một thao tác kinh doanh chỉ tạo ra một kết quả nhất quán: đơn hàng, giao dịch và biến động kho không thể lệch nhau.

### Đề xuất triển khai

- Thiết kế luồng ghi đơn/ghi giao dịch bằng Firestore transaction hoặc cơ chế server-side phù hợp, đọc tồn kho mới nhất, kiểm tra điều kiện rồi ghi toàn bộ thay đổi trong một giao dịch nguyên tử.
- Mỗi yêu cầu thanh toán có ID duy nhất/idempotency key. Retry do mất mạng không được tạo đơn hàng hoặc trừ kho hai lần.
- Kiểm tra tồn kho tại thời điểm commit; nếu nhiều máy cùng bán sản phẩm cuối, chỉ giao dịch hợp lệ được chấp nhận. Hiển thị thông báo và hướng xử lý khi không đủ tồn.
- Tạo sổ biến động kho (stock movement ledger): nhập hàng, bán hàng, trả hàng, hủy đơn, điều chỉnh, thất thoát; mỗi dòng có quantity delta, số tồn trước/sau, thời gian, người thực hiện, lý do và tham chiếu giao dịch.
- Các luồng thu/chi thủ công có tác động tồn kho phải đi qua cùng dịch vụ nghiệp vụ, không lưu giao dịch xong mới cập nhật kho ở một request độc lập.
- Sửa/xóa giao dịch phải tạo bút toán đảo/biến động đảo hoặc có quy trình audit rõ ràng; tránh xóa lịch sử một cách không thể truy vết.
- Bổ sung nghiệp vụ trả hàng/hoàn tiền/hủy đơn và quy tắc tác động tồn kho. Không tự mặc định tất cả các loại hoàn tiền đều nhập lại kho.
- Chốt quy tắc cho phép tồn kho âm. Mặc định không cho âm; nếu có tùy chọn cho phép, phải có quyền và lý do rõ ràng.
- Dùng snapshot dữ liệu dòng hàng (tên, SKU, đơn giá, giá vốn, số lượng, chiết khấu, thuế/phí nếu có) tại thời điểm bán.

### Tiêu chí nghiệm thu

- Test đồng thời hai phiên cùng bán mặt hàng chỉ còn một đơn vị: không được tạo ra hai đơn thành công nếu cấm tồn âm.
- Test retry cùng một yêu cầu checkout: chỉ có một đơn và một lần trừ kho.
- Test lỗi giữa chừng: không có trạng thái chỉ lưu đơn mà chưa cập nhật kho hoặc ngược lại.
- Sửa/hủy/hoàn tiền tạo lịch sử biến động có thể đối soát.
- Báo cáo tồn hiện tại bằng tổng tồn đầu kỳ cộng toàn bộ biến động kho.

## CẢI TIẾN 5 — BẢO MẬT, OFFLINE, BACKUP VÀ CHUẨN HÓA CHẤT LƯỢNG PRODUCTION

**Mục tiêu:** Người dùng tin tưởng giao dữ liệu tài chính cho ứng dụng; dữ liệu không mất khi mất mạng, nâng cấp PWA hoặc đổi thiết bị.

### Đề xuất triển khai

**A. Bảo mật**

- Kiểm tra Firestore Security Rules thực tế theo UID/tenant; người dùng chỉ được đọc/ghi dữ liệu thuộc phạm vi của mình. Không dùng rules mở cho production.
- Bổ sung automated rules tests bằng Firebase Emulator Suite nếu khả thi.
- Kiểm tra Firebase App Check và giới hạn API key theo HTTP referrer/API phù hợp. Nhắc lại: Firebase web API key là cấu hình client; không thay thế Security Rules.
- Di chuyển Gemini API key và Telegram Bot Token khỏi localStorage/public client sang endpoint server-side/Cloud Functions hoặc một backend được bảo vệ; lưu secret bằng secret manager, xác thực user, rate limit, validate input và giới hạn quyền.
- Không ghi token/key hoặc dữ liệu giao dịch nhạy cảm vào console/log/error tracking.
- Nếu chưa có backend, phải báo rõ hạn chế và không bật luồng Telegram bot token trong bản production như thể đã an toàn.

**B. Offline và đồng bộ**

- Xác minh và cấu hình Firestore web persistence có chủ đích; thông báo rõ trạng thái online/offline, đang đồng bộ, đồng bộ lỗi.
- Lưu nháp giao dịch khi offline và có hàng đợi đồng bộ; phân biệt “đã lưu trên thiết bị” với “đã đồng bộ lên cloud”.
- Có chiến lược xử lý xung đột khi cùng dữ liệu bị sửa ở nhiều thiết bị. Không âm thầm ghi đè dữ liệu mới hơn.
- Cung cấp tùy chọn xóa dữ liệu cache cục bộ khi đăng xuất trên thiết bị dùng chung, theo hướng dẫn phù hợp với Firestore persistence.
- Lưu và dọn dẹp unsubscribe của mọi Firestore listener khi đổi user/logout.

**C. PWA và cập nhật**

- Tập trung version ứng dụng/cache trong một nguồn cấu hình; precache đúng các tệp thực tế được load.
- Không precache một danh sách asset khác phiên bản với HTML. Xử lý lỗi cài đặt cache từng phần; tránh để `cache.addAll()` thất bại vì một tài nguyên CDN không sẵn sàng.
- Dùng chiến lược cache hợp lý theo loại tài nguyên; có cơ chế thông báo bản mới và cho người dùng chủ động tải lại khi cần.
- Không xóa toàn bộ cache/service worker hoặc dữ liệu người dùng một cách tùy tiện khi đổi version.
- Kiểm thử cài đặt PWA, mở lại sau cập nhật, offline, khôi phục mạng và nâng version liên tiếp.

**D. Backup/restore và xuất dữ liệu**

- Cho phép xuất bản sao lưu đầy đủ theo tài khoản (JSON có version/schema), kèm CSV/XLSX cho giao dịch và sản phẩm.
- Chức năng khôi phục phải xác nhận rõ dữ liệu sẽ thêm, thay thế hay hợp nhất; có kiểm tra schema, dữ liệu lỗi và bản sao dự phòng trước khi ghi đè.
- Không xuất API key, bot token hoặc thông tin bí mật vào file backup.
- Có hướng dẫn sao lưu định kỳ và kiểm tra khả năng khôi phục thực tế.

**E. Chất lượng và tài liệu**

- Bổ sung README: chức năng, kiến trúc, cấu hình môi trường, cách chạy local, cách deploy, cách cập nhật, Firebase rules, bảo mật và backup.
- Bổ sung `CHANGELOG.md` hoặc ghi chú phiên bản; thống nhất tên sản phẩm và version giữa HTML, manifest, service worker, cache và tài liệu.
- Xác định file `app.js` ở root có còn sử dụng không; nếu legacy thì đánh dấu rõ hoặc loại bỏ sau khi xác nhận không được tham chiếu.
- Bổ sung test đơn vị cho tính toán tiền, ngày tháng, parse AI, tính giá vốn và tồn kho; test tích hợp Firebase rules/transaction; checklist kiểm thử responsive/PWA.
- Lịch gửi báo cáo Telegram định kỳ phải chạy từ scheduler phía server, không phụ thuộc tab trình duyệt. Chỉ đánh dấu đã gửi sau khi API xác nhận thành công; lỗi phải retry có giới hạn và có log an toàn.

### Tiêu chí nghiệm thu

- Rules test chứng minh user A không thể đọc/ghi dữ liệu user B.
- Không có Gemini key/Telegram Bot Token bí mật trong localStorage hoặc bundle client của production.
- Offline có thông báo trạng thái; dữ liệu nháp được đồng bộ một lần sau khi có mạng; không sinh trùng giao dịch.
- Service worker cài mới/cập nhật không thiếu asset cốt lõi và không xóa dữ liệu người dùng.
- Backup export rồi import vào môi trường thử nghiệm khôi phục được số lượng và tổng tiền; có xác nhận trước khi ghi đè.
- README đủ để một developer khác cài đặt và chạy dự án theo hướng dẫn.

---

## PHẦN C — PROMPT GIAO VIỆC CHO CODING AGENT

> Agent tiếp nhận có thể dùng toàn bộ phần này làm chỉ thị triển khai. Không chỉ đọc phần đề xuất rồi tự thiết kế lại theo ý mình; phải kiểm tra lại mã nguồn hiện tại và đối chiếu từng yêu cầu với cấu trúc thật của repository.

# VAI TRÒ

Bạn là Senior Full-Stack Engineer, Software Architect, Product Designer chuyên ứng dụng tài chính cá nhân/hộ kinh doanh, chuyên gia Firebase/Firestore, PWA, bảo mật và kiểm thử nghiệp vụ.

Bạn được giao tiếp nhận và nâng cấp dự án:

`https://github.com/huyhoanghp/So_thu_chi_AI`

Sản phẩm cần hướng tới là **Sổ Thu Chi AI**: ứng dụng quản lý thu chi, dòng tiền, bán hàng và tồn kho (nếu người dùng sử dụng các chức năng kinh doanh), có trợ lý AI hỗ trợ nhập liệu/phân tích. Sản phẩm phải dễ hiểu với người dùng phổ thông, dùng tốt trên smartphone, số liệu chính xác và bảo vệ dữ liệu tài chính.

# 1. NGUYÊN TẮC BẮT BUỘC

1. Trước khi sửa code, đọc toàn bộ cấu trúc dự án, README, tất cả file HTML/CSS/JS, manifest, service worker và cấu hình liên quan. Tạo sơ đồ luồng hoạt động hiện tại.
2. Xác định chính xác entry point và các module đang được tải. Phân biệt file đang sử dụng, file legacy, file trùng lặp và file không còn tham chiếu.
3. **Không viết lại toàn bộ dự án. Không xóa, thay thế hoặc làm hỏng chức năng đang hoạt động.** Tận dụng kiến trúc và thư viện hiện có nếu chúng đáp ứng yêu cầu.
4. Không tự ý chuyển framework, thay Firebase, đổi mô hình lưu trữ, đổi cách deploy hoặc thêm backend có chi phí vận hành nếu chưa nêu lý do, tác động và phương án tương thích.
5. Không chỉnh sửa dữ liệu production, chạy migration phá hủy, xóa collection, thay Firestore rules đang triển khai hoặc deploy production khi chưa có sự cho phép rõ ràng.
6. Không đưa secret/API token thật vào mã nguồn, README, log, commit hoặc bundle client. Không yêu cầu người dùng gửi secret vào chat.
7. Tất cả thay đổi dữ liệu tài chính, tồn kho và báo cáo phải có quy tắc nghiệp vụ rõ ràng và test. Không để AI tự tính con số tài chính thay cho code nghiệp vụ.
8. Ưu tiên sửa lỗi có thể làm sai tiền, sai tồn kho, mất dữ liệu, lộ dữ liệu trước khi làm hiệu ứng giao diện.
9. Làm theo từng phase nhỏ, có checklist, kiểm thử và báo cáo sau mỗi phase. Không tuyên bố hoàn tất nếu chưa có bằng chứng chạy test/kiểm tra thực tế.
10. Nếu có điểm không chắc chắn (ví dụ Firestore rules nằm ngoài repository, cấu hình Firebase Console, model Gemini hiện hành), ghi rõ điều chưa xác minh; không bịa ra kết quả.

# 2. QUY TRÌNH LÀM VIỆC TRƯỚC KHI CODE

## Bước 1 — Khảo sát repository

- Kiểm tra branch, commit gần nhất, cấu trúc thư mục và mọi file cấu hình.
- Đọc `index.html`, `app.js`, `js/*`, `css/*`, `style.css`, `manifest.json`, `sw.js`, README và file deployment nếu có.
- Tìm tất cả nơi đọc/ghi Firestore, `localStorage`, `innerHTML`, `toISOString`, `setInterval`, `onSnapshot`, `increment`, thao tác stock, Gemini, Telegram và navigation.
- Vẽ luồng: login → load data → dashboard/POS → add/edit/delete transaction → update stock → reports → AI → logout.
- Đánh dấu module nào phụ thuộc global state, DOM ID và script load order.

## Bước 2 — Xác minh và lập baseline

- Chạy ứng dụng theo hướng dẫn hiện có hoặc ghi nhận chính xác blocker nếu thiếu cấu hình.
- Không sử dụng dữ liệu production để thử thao tác phá hủy.
- Ghi lại chức năng đang chạy, chức năng lỗi, lỗi console/network, kích thước màn hình kiểm thử.
- Kiểm tra Firebase config là public client config hay chứa secret thật. Không công bố giá trị key trong báo cáo.
- Nếu không thể đăng nhập/test Firebase do thiếu credential, tạo mock/test plan và ghi rõ phạm vi chưa kiểm chứng.

## Bước 3 — Lập kế hoạch thực hiện

Tạo hoặc cập nhật các tài liệu:

- `PROJECT_AUDIT.md`: hiện trạng, kiến trúc, lỗi, giới hạn đã xác minh.
- `IMPLEMENTATION_PLAN.md`: phase, task, phụ thuộc, file dự kiến sửa, rủi ro và tiêu chí nghiệm thu.
- `TEST_PLAN.md`: test case và kết quả.
- `CHANGELOG.md`: lịch sử thay đổi.

Chia việc theo 5 workstream trong phần tiếp theo. Bắt đầu bằng bug P0/P1 và data integrity, sau đó mới hoàn thiện UX. Trước khi triển khai một thay đổi có ảnh hưởng schema/dữ liệu, phải mô tả tương thích ngược và cách rollback.

# 3. NHIỆM VỤ TRIỂN KHAI — 05 WORKSTREAM

## WORKSTREAM 1 — MOBILE-FIRST UI/UX VÀ DASHBOARD MỚI

- Thiết kế dashboard tài chính làm màn hình mặc định hợp lý; POS vẫn nổi bật với người dùng bán hàng.
- Tổ chức lại navigation: Tổng quan, Giao dịch, POS, Sản phẩm & Kho, Báo cáo & AI, Cài đặt.
- Xây dựng luồng thêm thu/chi nhanh, form ít trường, định dạng VND, gợi ý danh mục và phản hồi lưu rõ ràng.
- Tạo hệ design tokens và component thống nhất cho card, button, input, modal, dropdown, chart, toast, empty/loading/error state.
- Giảm hiệu ứng blur/glass quá mức; ưu tiên tương phản, khả năng đọc, hiệu năng và hierarchy.
- Rà soát responsive mobile/tablet/desktop, bottom nav, bottom sheet, FAB, keyboard, focus, screen reader, touch target.
- Kiểm tra tất cả action: đặc biệt các nút logout ở header/sidebar/menu mobile phải gọi cùng một hàm đăng xuất và dọn listener/state.
- Bảo đảm custom select dùng semantic HTML/ARIA, keyboard navigation và focus management; ưu tiên native select nếu custom control không đạt accessibility.
- Sửa các lỗi CSS thực tế, bao gồm typo `grid-template-cols` nếu được xác minh.

**Không được:** chỉ thay màu sắc hoặc thêm animation mà không cải thiện luồng thao tác; bỏ chức năng cũ; để các nút là hình thức không có action.

## WORKSTREAM 2 — AI COPILOT VÀ NHẬP LIỆU THÔNG MINH

- Tạo schema output có validation cho AI parser; xác định rõ trường bắt buộc/tùy chọn.
- Hỗ trợ nhập văn bản và giọng nói tiếng Việt; phát hiện browser không hỗ trợ SpeechRecognition và cung cấp fallback.
- Luôn có preview, chỉnh sửa, xác nhận trước khi ghi.
- Xử lý câu thiếu thông tin, nhiều khoản trong một câu, số tiền có dấu/chữ, ngày tương đối, danh mục chưa có và sản phẩm khớp gần đúng.
- Đối chiếu model Gemini với tài liệu chính thức hiện hành; bỏ danh sách model cũ/experimental không còn dùng sau khi xác minh.
- Giới hạn timeout/retry, phân loại lỗi auth/quota/network/model/response; không retry hàng loạt model kéo dài.
- Không gửi toàn bộ lịch sử giao dịch mặc định. Thiết kế data minimization, aggregate theo câu hỏi/kỳ, xin phép khi gửi dữ liệu chi tiết.
- Không dùng raw `innerHTML` cho phản hồi AI; render text/Markdown qua renderer an toàn và sanitize.
- Không lưu secret Gemini trong localStorage của production; triển khai proxy/server-side phù hợp hoặc ghi rõ điều kiện chưa thể triển khai.
- Có log kỹ thuật không chứa prompt riêng tư, token hay dữ liệu tài chính nhạy cảm.

## WORKSTREAM 3 — FINANCE ENGINE VÀ DASHBOARD BÁO CÁO

- Tạo một module/hàm nghiệp vụ trung tâm làm nguồn sự thật cho mọi tổng hợp tài chính.
- Phân biệt tổng thu, tổng chi, dòng tiền ròng, doanh thu bán hàng, COGS, lợi nhuận gộp, chi phí vận hành.
- Đổi nhãn KPI “Lợi nhuận” nếu nó chỉ đang là `totalIncome - totalExpense`; không tiếp tục công bố số này như lợi nhuận kế toán.
- Snapshot cost/price/discount/quantity ở từng dòng giao dịch để lịch sử bất biến khi sửa sản phẩm.
- Xác định quy tắc hoàn tiền, hủy giao dịch, chiết khấu và điều chỉnh.
- Tính bằng số nguyên VND hoặc decimal-safe utilities; tránh phép tính tiền bằng floating point không kiểm soát.
- Centralize timezone/date helpers, mặc định `Asia/Ho_Chi_Minh`, bỏ cách lấy ngày nghiệp vụ trực tiếp từ `toISOString().slice(0,10)`.
- Dashboard có bộ lọc kỳ, so sánh kỳ trước, xu hướng, cơ cấu thu/chi, budget alert, sản phẩm nổi bật, cảnh báo kho.
- Cho phép drill-down đến các giao dịch cấu thành số liệu; AI phải sử dụng cùng kết quả tính toán.

## WORKSTREAM 4 — FIRESTORE TRANSACTIONS, POS VÀ STOCK LEDGER

- Tạo service nghiệp vụ thống nhất cho add/edit/delete/checkout/refund/stock adjustment.
- Dùng Firestore transaction hoặc backend transaction để đọc tồn mới nhất, kiểm tra quy tắc và commit đồng bộ giao dịch + tồn kho.
- Xử lý race condition giữa nhiều thiết bị/phiên bán; không dựa hoàn toàn vào tồn kho snapshot ở client.
- Thêm idempotency key cho checkout và mọi thao tác có thể retry.
- Tạo stock movement ledger bất biến/đối soát được; mọi biến động phải có loại, delta, tồn trước/sau, thời gian, user, lý do và reference.
- Xử lý sửa/xóa/hủy/hoàn tiền bằng quy trình đảo bút toán/đảo biến động kho; không xóa dấu vết kiểm toán.
- Thiết kế rõ chính sách tồn âm và quyền override.
- Đảm bảo giao dịch thủ công có ảnh hưởng kho và POS dùng chung một service, không có đường code riêng gây lệch dữ liệu.
- Viết test đồng thời, retry, mất mạng, lỗi giữa chừng, chỉnh sửa và hoàn tiền.

## WORKSTREAM 5 — SECURITY, OFFLINE/PWA, BACKUP VÀ QA

- Audit Firestore Security Rules thực tế; kiểm tra cách ly dữ liệu từng UID/tenant. Nếu rules ngoài repo, yêu cầu đường dẫn/cấu hình được cấp quyền hoặc cung cấp checklist xác minh; không tự kết luận.
- Thêm rules tests qua Firebase Emulator khi khả thi; kiểm tra App Check và giới hạn Firebase API key. Không nhầm Firebase client API key với secret.
- Chuyển Telegram Bot Token/Gemini key sang server-side secret manager/proxy; bảo vệ endpoint bằng auth, rate limit và validation.
- Lưu và gọi unsubscribe của Firestore listeners đúng lifecycle.
- Cấu hình Firestore persistence có chủ đích; có UI trạng thái local/cloud sync và queue cho draft/offline.
- Thiết kế conflict handling; tránh tạo giao dịch trùng khi khôi phục mạng.
- Đồng bộ version HTML/scripts/manifest/service worker/cache. Precache đúng assets hiện hành; không để CDN lỗi làm hỏng toàn bộ install; không xóa cache/dữ liệu người dùng khi update một cách tùy tiện.
- Di chuyển lịch Telegram định kỳ sang scheduler server-side. Chỉ đánh dấu gửi thành công sau response xác nhận; retry có giới hạn.
- Xây dựng export/import backup JSON có version/schema, CSV/XLSX và xác nhận trước khi overwrite; không đưa secrets vào backup.
- Viết README, hướng dẫn setup/deploy, changelog, test plan.
- Kiểm thử regression tất cả chức năng cũ.

# 4. THỨ TỰ ƯU TIÊN VÀ PHASE ĐỀ XUẤT

### P0 — Bảo vệ tính đúng đắn dữ liệu

1. Sửa luồng ghi giao dịch thủ công và POS để tránh lệch giao dịch/tồn kho.
2. Sửa logic/nhãn KPI lợi nhuận và snapshot giá vốn lịch sử.
3. Sửa timezone trong ngày giao dịch, POS, AI và báo cáo.
4. Sửa listener lifecycle và các nút đăng xuất.
5. Xử lý an toàn AI output, Telegram token/Gemini key và kiểm tra Security Rules.

### P1 — Nâng cấp trải nghiệm cốt lõi

1. Dashboard mới, mobile-first navigation.
2. Form thêm thu/chi nhanh.
3. Chuẩn hóa component, trạng thái loading/empty/error/success.
4. Cải thiện bộ lọc, tìm kiếm, drill-down báo cáo.

### P2 — Nâng cấp AI và vận hành

1. AI parser có preview/validation/confirmation.
2. AI insights có kiểm chứng và data minimization.
3. Offline/sync status, backup/restore.
4. PWA asset/cache strategy và server-side scheduled notifications.

### P3 — Hoàn thiện và tối ưu

1. Accessibility, hiệu năng mobile, giảm layout shift.
2. Kiểm thử đa trình duyệt, regression, bảo mật.
3. Viết tài liệu vận hành, changelog và hướng dẫn triển khai.

Agent có thể điều chỉnh thứ tự nếu dependency kỹ thuật bắt buộc, nhưng phải ghi rõ lý do và không được đẩy các lỗi P0 sang cuối chỉ vì UI dễ nhìn thấy hơn.

# 5. DANH SÁCH FILE/THÀNH PHẦN CẦN KIỂM TRA

Danh sách khởi điểm, không phải giới hạn phạm vi:

- `index.html`: bố cục, nav, form, dashboard, script loading, version.
- `js/app.js` và `app.js` root: entry point, auth, Firestore listeners, tab navigation, KPI, logout.
- `js/config.js`: state, Firebase config, category storage, date/number helpers.
- `js/transactions.js`: add/edit/delete transaction, stock impact.
- `js/pos.js`: checkout, cart, discount, stock update, duplicate prevention.
- `js/products.js`: giá vốn/giá bán, cập nhật sản phẩm, tồn kho.
- `js/reports.js`: metrics, report grouping, Gemini request, prompt construction, AI rendering.
- `js/voice.js`: browser capability detection và speech-to-text fallback.
- `js/telegram.js`: token handling, API call, scheduler, send success/retry.
- `js/theme.js`, `js/custom-select.js`, `js/categories.js`, `js/plans.js`, `js/promotions.js`.
- `css/style.css`, `style.css`: tokens, responsive, accessibility, typo, motion, performance.
- `manifest.json`, `sw.js`: app metadata, cache, offline/update.
- `README.md`, Firestore rules, deployment workflow, tests và các cấu hình có thể nằm ở thư mục khác.

Không giới hạn audit vào các đường dẫn nêu trên. Hãy tìm toàn bộ reference và luồng import/script trước khi đổi/xóa file.

# 6. BỘ KIỂM THỬ TỐI THIỂU

1. Đăng nhập, refresh, logout, login user khác; dữ liệu user trước không được còn trong UI.
2. Add/edit/delete thu/chi; kiểm tra tổng thu/chi sau mỗi thao tác.
3. Bán POS một sản phẩm; kiểm tra giao dịch, giá vốn snapshot và tồn kho.
4. Hai phiên bán đồng thời sản phẩm tồn một đơn vị; xác minh không oversell nếu chính sách cấm tồn âm.
5. Retry checkout cùng request ID; xác minh không duplicate.
6. Hủy đơn/hoàn tiền/trả hàng; đối soát ledger và tổng báo cáo.
7. Đổi giá nhập sản phẩm sau khi bán; lợi nhuận lịch sử không thay đổi.
8. Kiểm tra mốc 23:59–00:01 giờ Việt Nam, cuối tháng, cuối năm và ngày nhuận nếu có logic ngày liên quan.
9. AI parser với câu đầy đủ, thiếu trường, nhiều giao dịch, số tiền mơ hồ, API timeout và response sai schema.
10. XSS test với nội dung AI có HTML/script; không thực thi.
11. Mất mạng khi tạo giao dịch; trạng thái lưu cục bộ/đồng bộ phải rõ và không tạo bản ghi trùng.
12. Cài PWA, mở offline, cập nhật version, mở lại; không thiếu module hoặc mất dữ liệu.
13. Export backup, import vào môi trường test và đối chiếu số lượng/tổng tiền.
14. Test Firestore rules: tài khoản A không đọc/ghi được dữ liệu tài khoản B.
15. Responsive: tối thiểu 360px, 390px, 430px, tablet và desktop; kiểm tra keyboard/focus.

# 7. QUY TẮC CHẤT LƯỢNG CODE

- Hạn chế thêm dependency nếu chức năng có thể giải quyết bằng nền tảng đang dùng.
- Không đưa logic nghiệp vụ quan trọng vào inline HTML hoặc gắn sự kiện rải rác thiếu quản lý.
- Không nhân bản hàm tính tổng tiền/ngày/giá vốn ở nhiều nơi; tạo utility/service dùng chung.
- Validate cả client và server/rules; client validation không thay thế bảo mật phía server.
- Error message phải hữu ích với người dùng nhưng không tiết lộ stack trace, token hoặc dữ liệu nhạy cảm.
- Mọi thao tác lưu phải có loading/disabled state để chống double click.
- Không dùng mock data để báo cáo tính năng thật đã hoàn tất.
- Không tự ý đổi cấu trúc document Firestore mà không migration plan và backward compatibility.
- Không xóa code chỉ vì “có vẻ không dùng”; tìm toàn bộ reference và chạy regression trước.

# 8. BÁO CÁO BẮT BUỘC SAU MỖI PHASE

Mỗi báo cáo phải có:

1. Mục tiêu phase và task hoàn thành/chưa hoàn thành.
2. Danh sách file đã thêm/sửa/xóa cùng lý do.
3. Mô tả hành vi trước và sau khi sửa.
4. Test đã chạy, kết quả pass/fail và bằng chứng (log, ảnh chụp màn hình hoặc test report).
5. Lỗi còn tồn tại, rủi ro, việc phụ thuộc Firebase Console/API/credential.
6. Tác động đến dữ liệu hiện có và phương án rollback.
7. Việc tiếp theo theo đúng priority.

Khi báo cáo hoàn tất, phải phân biệt rõ:

- **Đã triển khai và đã kiểm thử.**
- **Đã triển khai nhưng chưa kiểm thử do thiếu môi trường/credential.**
- **Mới đề xuất/chưa triển khai.**

Không dùng câu “đã hoàn thành 100%” nếu còn mục chưa kiểm thử hoặc phụ thuộc cấu hình ngoài repository.

# 9. ĐỊNH NGHĨA HOÀN THÀNH TOÀN DỰ ÁN

Dự án chỉ được xem là đạt yêu cầu khi:

- Không hồi quy các chức năng hiện có đã xác minh.
- Dashboard mới giúp người dùng nhìn thấy tình hình tiền và thao tác nhanh.
- Thu/chi và số liệu báo cáo có định nghĩa thống nhất, kiểm thử được.
- POS/giao dịch/tồn kho không bị lệch do thao tác một phần hoặc retry.
- AI chỉ hỗ trợ, người dùng kiểm soát việc ghi dữ liệu; dữ liệu gửi ra ngoài được giảm thiểu và minh bạch.
- Không để bí mật Telegram/Gemini trong client production.
- Có trạng thái offline/sync rõ ràng, backup/restore và PWA cập nhật ổn định.
- Có README, changelog, test plan và báo cáo kiểm thử thực tế.

**Bắt đầu bằng audit và kế hoạch, sau đó thực hiện theo phase. Không lao vào sửa UI trước khi xác minh các lỗi dữ liệu và bảo mật P0.**

---

## PHẦN D — NGUỒN MÃ NGUỒN ĐỂ AGENT ĐỐI CHIẾU

Các URL dưới đây trỏ tới tệp trên nhánh `main`; line number có thể thay đổi khi repository cập nhật. Agent phải đọc phiên bản mới nhất thay vì dựa cứng vào số dòng trong báo cáo.

- [index.html](https://github.com/huyhoanghp/So_thu_chi_AI/blob/main/index.html)
- [app.js ở root](https://github.com/huyhoanghp/So_thu_chi_AI/blob/main/app.js)
- [js/app.js](https://github.com/huyhoanghp/So_thu_chi_AI/blob/main/js/app.js)
- [js/config.js](https://github.com/huyhoanghp/So_thu_chi_AI/blob/main/js/config.js)
- [js/transactions.js](https://github.com/huyhoanghp/So_thu_chi_AI/blob/main/js/transactions.js)
- [js/pos.js](https://github.com/huyhoanghp/So_thu_chi_AI/blob/main/js/pos.js)
- [js/reports.js](https://github.com/huyhoanghp/So_thu_chi_AI/blob/main/js/reports.js)
- [js/telegram.js](https://github.com/huyhoanghp/So_thu_chi_AI/blob/main/js/telegram.js)
- [js/voice.js](https://github.com/huyhoanghp/So_thu_chi_AI/blob/main/js/voice.js)
- [js/custom-select.js](https://github.com/huyhoanghp/So_thu_chi_AI/blob/main/js/custom-select.js)
- [css/style.css](https://github.com/huyhoanghp/So_thu_chi_AI/blob/main/css/style.css)
- [manifest.json](https://github.com/huyhoanghp/So_thu_chi_AI/blob/main/manifest.json)
- [sw.js](https://github.com/huyhoanghp/So_thu_chi_AI/blob/main/sw.js)
- [README.md](https://github.com/huyhoanghp/So_thu_chi_AI/blob/main/README.md)

Tài liệu kỹ thuật cần đối chiếu khi triển khai:

- [Firebase — Access data offline](https://firebase.google.com/docs/firestore/manage-data/enable-offline)
- [Firebase — Security Rules](https://firebase.google.com/docs/firestore/security/get-started)
- [Google AI for Developers — Gemini API](https://ai.google.dev/gemini-api/docs)

