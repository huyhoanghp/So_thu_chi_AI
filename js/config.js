// --- GLOBAL APPLICATION STATE & CONFIGURATION ---

// State variables
window.auth = null;
window.db = null;
window.geminiApiKey = localStorage.getItem('gemini_api_key') || "";

window.transactionsCollection = null;
window.plansCollection = null;
window.productsCollection = null;
window.promotionsCollection = null;

window.transactions = [];
window.plans = [];
window.products = [];
window.promotions = [];
window.currentUserId = null;

window.toastTimeout = null;
window.confirmAction = null;
window.chatHistory = [];
window.audioCache = {};
window.currentAudio = null;
window.currentlyPlayingButton = null;
window.currentEditingTransaction = null;
window.currentFormMode = null;

// SVG Icons
window.playIconSVG = `<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.377a1 1 0 011.09-.217zM14.5 12a4.5 4.5 0 000-8v8z"></path></svg>`;
window.stopIconSVG = `<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><rect width="10" height="10" x="5" y="5" rx="1"></rect></svg>`;

// Configurable Categories — Phase 9c: guard JSON.parse (localStorage hỏng/corrupt
// không được phép làm trắng app lúc khởi động)
let _userCategories = null;
try { _userCategories = JSON.parse(localStorage.getItem('user_categories')); } catch (e) { _userCategories = null; }
if (_userCategories && typeof _userCategories === 'object'
    && Array.isArray(_userCategories.income) && Array.isArray(_userCategories.expense)
    && _userCategories.income.every(c => typeof c === 'string') && _userCategories.expense.every(c => typeof c === 'string')) {
    try { localStorage.setItem('user_categories', JSON.stringify(_userCategories)); } catch (e) {}
} else {
    if (_userCategories !== null) { try { localStorage.removeItem('user_categories'); } catch (e) {} }
    _userCategories = null;
}
window.categories = _userCategories || {
    income: ['Bán hàng', 'Thu khác'],
    expense: ['Nhập hàng', 'Nguyên liệu chính', 'Nguyên liệu phụ', 'Vật tư', 'Chi phí vận hành', 'Chi phí khác']
};

// Formatting Utilities
window.formatCurrency = (n) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n || 0);

// --- Phiên bản ứng dụng (hiển thị trong Cài đặt → Về ứng dụng; đồng bộ với sw.js CACHE_NAME + orchestrator index.html)
// Quy ước (yêu cầu ND): MỌI lần deploy có thay đổi phải bump BOTH:
//   APP_VERSION = V8.1.<n> (n tăng 1 mỗi deploy)  +  APP_BUILD = nhãn đợt sửa
window.APP_VERSION = 'V8.2.2';
window.APP_BUILD = 'phase9c-deep-audit';

// Escape HTML — BẮT BUỘC dùng cho mọi dữ liệu người dùng/AI chèn vào innerHTML (chống XSS)
window.esc = (val) => String(val == null ? '' : val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// Debounce — dùng cho search input (hiệu năng, 3f)
window.debounce = (fn, wait = 300) => {
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), wait); };
};

// Phase 9 — hiệu năng chart: cập nhật chart cũ thay vì destroy/recreate mỗi lần dữ liệu
// đổi (tránh GC + layout lại toàn bộ canvas); tắt animation trên mobile (điện thoại
// CPU yếu, animation Chart.js là một trong hai nguyên nhân tab Tổng quan mở chậm).
window.upsertChart = function (existing, ctx, config) {
    if (typeof window.Chart === 'undefined') return null;
    if (window.innerWidth < 768 && config.options) config.options.animation = false;
    if (existing && existing.canvas === ctx.canvas) {
        existing.data = config.data;
        existing.options = config.options;
        existing.update('none');
        return existing;
    }
    if (existing) existing.destroy();
    return new window.Chart(ctx, config);
};

// --- Timezone helpers (mặc định Asia/Ho_Chi_Minh, tránh lệch ngày lúc nửa đêm do UTC) ---
// Phase 9b — tối ưu nóng: mỗi lần gọi toLocaleDateString với timeZone tạo MỚI một
// Intl.DateTimeFormat (rất đắt trên điện thoại — profile cho thấy toDateInputVN chiếm
// >90% CPU khi render Overview với 500 giao dịch). Giải pháp:
//   1. Singleton formatter (tạo 1 lần, dùng lại format() — rẻ gấp 50-100 lần)
//   2. Memoize kết quả theo timestamp ms (Map) — cache hit ở mọi lần render sau
//   3. getTodayVN() cache TTL 60s (tránh tính lại trong vòng lặp lọc)
window.TZ_VN = 'Asia/Ho_Chi_Minh';
const _fmtDateVN = new Intl.DateTimeFormat('en-CA', { timeZone: window.TZ_VN }); // YYYY-MM-DD
const _fmtTimeVN = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' });
const _fmtDateDisplay = new Intl.DateTimeFormat('vi-VN');
const _fmtGreetingDate = new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: window.TZ_VN });
window.formatGreetingDate = (d) => _fmtGreetingDate.format(d);

// Phase 9c — chống double-submit: khóa nút Lưu trong suốt quá trình ghi Firestore.
// Double-click/bấm loạn trên điện thoại trước đây tạo 2 giao dịch trùng nhau.
window.withSubmitLock = async function (btn, fn) {
    if (!btn) return fn();
    if (btn.dataset.busy === '1') return; // đang lưu — bỏ qua lần bấm thứ 2
    btn.dataset.busy = '1';
    const prevDisabled = btn.disabled;
    btn.disabled = true;
    btn.classList.add('opacity-60', 'pointer-events-none');
    try {
        await fn();
    } finally {
        btn.dataset.busy = '';
        btn.disabled = prevDisabled;
        btn.classList.remove('opacity-60', 'pointer-events-none');
    }
};
window._dateKeyCache = new Map();
const DATE_KEY_CACHE_MAX = 8000;

window.getTodayVN = function() {
    const now = Date.now();
    if (!window._todayCache || now - (window._todayCacheT0 || 0) > 60000) {
        window._todayCache = _fmtDateVN.format(new Date());
        window._todayCacheT0 = now;
    }
    return window._todayCache;
};
window.toDateInputVN = function(d) {
    const date = (d instanceof Date) ? d : window.parseDate(d);
    if (isNaN(date.getTime())) return '';
    const key = date.getTime();
    let s = window._dateKeyCache.get(key);
    if (s === undefined) {
        s = _fmtDateVN.format(date);
        if (window._dateKeyCache.size > DATE_KEY_CACHE_MAX) window._dateKeyCache.clear();
        window._dateKeyCache.set(key, s);
    }
    return s;
};

// --- Finance Engine: nguồn sự thật duy nhất cho các chỉ số tiền ---
// Phân biệt rõ: tổng thu, tổng chi, dòng tiền ròng, doanh thu bán hàng, COGS, LN gộp
window.computeFinancials = function(txs) {
    let totalIncome = 0, totalExpense = 0, posRevenue = 0, salesRevenue = 0, cogs = 0;
    let grossProfit = 0, txMissingCost = 0, posCount = 0, posDiscount = 0;

    (txs || []).forEach(t => {
        const amount = Math.round(Number(t.amount) || 0);
        if (t.type === 'income') {
            totalIncome += amount;
            if (t.isPos) {
                posRevenue += amount;
                posCount++;
                posDiscount += Math.round(Number(t.discountAmount) || 0);
            }
            if (t.isPos || t.productId) salesRevenue += amount;

            if (Array.isArray(t.items) && t.items.length > 0) {
                // Giá vốn chụp tại thời điểm bán (snapshot từng dòng hàng)
                t.items.forEach(it => {
                    const qty = Number(it.quantity) || 0;
                    if (it.productId && !String(it.productId).startsWith('quick_')) {
                        cogs += Math.round((Number(it.costPrice) || 0) * qty);
                    }
                });
            } else if (t.productId && !t.exportZero) {
                // Giao dịch thủ công liên kết sản phẩm: chưa có snapshot giá vốn
                txMissingCost++;
            }
        } else if (t.type === 'expense') {
            totalExpense += amount;
        }
    });

    // LN gộp = doanh thu dòng hàng (đã trừ KM) − giá vốn snapshot
    (txs || []).forEach(t => {
        if (t.type === 'income' && Array.isArray(t.items) && t.items.length > 0) {
            t.items.forEach(it => { grossProfit += Math.round(Number(it.total) || 0); });
        }
    });
    grossProfit -= cogs;

    const netCashflow = totalIncome - totalExpense;
    const aov = posCount ? Math.round(posRevenue / posCount) : 0;
    const margin = totalIncome ? (netCashflow / totalIncome) * 100 : 0;

    return { totalIncome, totalExpense, netCashflow, posRevenue, salesRevenue, cogs, grossProfit, aov, margin, posDiscount, posCount, txMissingCost };
};

window.parseDate = (val) => {
    if (!val) return new Date(NaN);
    if (val instanceof Date) return val;
    if (typeof val.toDate === 'function') return val.toDate(); // Live Firestore Timestamp
    if (typeof val === 'object') {
        if (val.seconds !== undefined) return new Date(val.seconds * 1000); // Serialized Timestamp (Firebase seconds)
        if (val._seconds !== undefined) return new Date(val._seconds * 1000); // Alternate format
    }
    return new Date(val);
};

window.formatDisplayDateTime = (createdAt, date) => {
    const timestamp = createdAt || date;
    if (!timestamp) return 'Không có ngày';
    const d = window.parseDate(timestamp);
    if (isNaN(d.getTime())) return 'Không có ngày';
    const key = d.getTime();
    let s = window._dateKeyCache.get('dt' + key);
    if (s === undefined) {
        s = `${_fmtDateDisplay.format(d)} ${_fmtTimeVN.format(d)}`;
        if (window._dateKeyCache.size > DATE_KEY_CACHE_MAX) window._dateKeyCache.clear();
        window._dateKeyCache.set('dt' + key, s);
    }
    return s;
};

window.showToast = (message, type = "success") => {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toast-message');
    if (!toast || !toastMessage) return;
    
    clearTimeout(window.toastTimeout);
    toastMessage.textContent = message;
    
    // Reset background color
    toast.className = toast.className.replace(/bg-\w+-500/, '');
    toast.classList.add(type === "success" ? "bg-green-500" : "bg-red-500");
    
    toast.classList.remove("opacity-0", "translate-y-10");
    window.toastTimeout = setTimeout(() => {
        toast.classList.add("opacity-0", "translate-y-10");
    }, 3000);
};

// Toast có nút Hoàn tác (undo) — dùng cho luồng ghi nhanh (3.5)
window.showToastUndo = (message, undoFn, durationMs = 6000) => {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toast-message');
    const undoBtn = document.getElementById('toast-undo-btn');
    if (!toast || !toastMessage || !undoBtn) return window.showToast(message);

    clearTimeout(window.toastTimeout);
    toastMessage.textContent = message;
    toast.className = toast.className.replace(/bg-\w+-500/, '');
    toast.classList.add("bg-green-500");
    undoBtn.classList.remove('hidden');

    const hide = () => {
        toast.classList.add("opacity-0", "translate-y-10");
        undoBtn.classList.add('hidden');
        undoBtn.onclick = null;
    };
    undoBtn.onclick = () => { clearTimeout(window.toastTimeout); hide(); undoFn(); };
    toast.classList.remove("opacity-0", "translate-y-10");
    window.toastTimeout = setTimeout(hide, durationMs);
};

window.showError = (msg) => {
    console.error(msg);
    // Hiện lỗi trong loading-overlay tạm thời rồi khôi phục — không khóa màn hình vĩnh viễn
    const loadingOverlay = document.getElementById('loading-overlay');
    if (loadingOverlay && loadingOverlay.style.display !== 'none') {
        const originalContent = loadingOverlay.innerHTML;
        loadingOverlay.innerHTML = `<p class="text-red-500 p-4 text-center font-semibold">${String(msg).replace(/</g, '&lt;')}</p>`;
        setTimeout(() => {
            loadingOverlay.innerHTML = originalContent;
            loadingOverlay.style.display = 'none';
        }, 5000);
    }
    window.showToast(String(msg), "error");
};

// Global Firebase Init
window.firebaseConfig = {
    apiKey: "AIzaSyBkgzeseW1hFbiEiHrK6kXtMgdFE4gdUSI",
    authDomain: "sothuchiapp-5efc7.firebaseapp.com",
    projectId: "sothuchiapp-5efc7",
    storageBucket: "sothuchiapp-5efc7.firebasestorage.app",
    messagingSenderId: "537279498834",
    appId: "1:537279498834:web:b5277e19fc234d11e36d8b",
    measurementId: "G-XYK5Q974RP"
};

// Chart.js option factory (4.4) — tooltip thống nhất cho mọi chart (reports + overview)
window.chartTooltipOptions = function (opts = {}) {
    const isDark = document.documentElement.classList.contains('dark');
    const options = {
        backgroundColor: isDark ? 'rgba(15,23,42,0.92)' : 'rgba(255,255,255,0.96)',
        borderColor: opts.borderColor || (isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'),
        borderWidth: 1,
        titleColor: isDark ? '#e2e8f0' : '#1e293b',
        bodyColor: isDark ? '#94a3b8' : '#475569',
        padding: opts.padding || 12,
        cornerRadius: opts.cornerRadius || 12
    };
    if (opts.label) options.callbacks = { label: opts.label };
    return options;
};
window.chartPieLabel = function (ctx) {
    const val = ctx.parsed;
    const total = ctx.dataset.data.reduce((s, v) => s + (Number(v) || 0), 0);
    const pct = total ? ((val / total) * 100).toFixed(1) : 0;
    return ` ${window.formatCurrency(val)} (${pct}%)`;
};
window.chartLineLabel = function (ctx) {
    return ` ${ctx.dataset.label}: ${window.formatCurrency(ctx.parsed.y)}`;
};

// Confirmation Modal Functions
window.openConfirmationModal = function(message, onConfirm, actionText = 'Xác nhận', title = 'Xác nhận', showRevertOption = false, revertLabelText = '') {
    const modal = document.getElementById('confirmation-modal');
    const titleEl = document.getElementById('confirmation-title');
    const msgEl = document.getElementById('confirmation-message');
    const actionBtn = document.getElementById('confirm-action-btn');
    const revertContainer = document.getElementById('confirmation-stock-revert-container');
    const revertCheckbox = document.getElementById('confirm-stock-revert-checkbox');
    const revertLabel = document.getElementById('confirm-stock-revert-label');

    if (!modal) return;

    if (titleEl) titleEl.textContent = title;
    if (msgEl) msgEl.textContent = message;

    if (revertContainer) {
        if (showRevertOption) {
            revertContainer.classList.remove('hidden');
            if (revertLabel) revertLabel.textContent = revertLabelText;
            if (revertCheckbox) revertCheckbox.checked = true;
        } else {
            revertContainer.classList.add('hidden');
        }
    }

    if (actionBtn) {
        actionBtn.textContent = actionText;
        // Apply color based on action text
        actionBtn.className = "font-bold py-2 px-4 rounded-xl transition text-sm text-white " + 
            (actionText.toLowerCase().includes('xóa') || actionText.toLowerCase().includes('hủy') 
                ? "bg-rose-600 hover:bg-rose-700" 
                : (actionText.toLowerCase().includes('bán') || actionText.toLowerCase().includes('lưu')
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-brand-600 hover:bg-brand-700"));
    }

    window.confirmAction = () => {
        const revertChecked = (showRevertOption && revertCheckbox) ? revertCheckbox.checked : false;
        if (typeof onConfirm === 'function') {
            onConfirm(revertChecked);
        }
    };

    modal.classList.remove('hidden');
    setTimeout(() => modal.classList.remove('opacity-0'), 10);
};

window.closeConfirmationModal = function() {
    const modal = document.getElementById('confirmation-modal');
    if (!modal) return;
    modal.classList.add('opacity-0');
    setTimeout(() => {
        modal.classList.add('hidden');
        const revertContainer = document.getElementById('confirmation-stock-revert-container');
        if (revertContainer) revertContainer.classList.add('hidden');
    }, 300);
    window.confirmAction = null;
};

// Bind Confirmation Modal events
document.addEventListener('DOMContentLoaded', () => {
    const confirmCancelBtn = document.getElementById('confirm-cancel-btn');
    const confirmActionBtn = document.getElementById('confirm-action-btn');

    confirmCancelBtn?.addEventListener('click', window.closeConfirmationModal);
    confirmActionBtn?.addEventListener('click', () => {
        if (typeof window.confirmAction === 'function') {
            window.confirmAction();
        }
        window.closeConfirmationModal();
    });
});

