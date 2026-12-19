// --- MAIN APPLICATION CONTROLLER ---

window.switchTab = function(tab) {
    const panels = {
        overview: document.getElementById('content-overview'),
        pos: document.getElementById('content-pos'),
        plan: document.getElementById('content-plan'),
        products: document.getElementById('content-products'),
        history: document.getElementById('content-history'),
        promotions: document.getElementById('content-promotions'),
        dashboard: document.getElementById('content-dashboard'),
        settings: document.getElementById('content-settings')
    };

    // Hide all panels + giải phóng DOM list lớn ở tab rời đi (hiệu năng 3f — render lại khi quay lại)
    const LAZY_CLEAR = {
        history: ['transaction-list'],
        pos: ['pos-product-grid'],
        products: ['product-list'],
        plan: ['plan-list'],
        promotions: ['promotion-list']
    };
    Object.entries(panels).forEach(([name, panel]) => {
        if (!panel) return;
        if (name !== tab && !panel.classList.contains('hidden')) {
            (LAZY_CLEAR[name] || []).forEach(id => {
                const el = document.getElementById(id);
                if (el) el.innerHTML = '';
            });
        }
        panel.classList.add('hidden');
    });

    // Reset active styles on tabs
    const tabSelectors = [
        '#side-tab-overview', '#side-tab-pos', '#side-tab-plan', '#side-tab-products', '#side-tab-history', '#side-tab-promotions', '#side-tab-dashboard', '#side-tab-settings',
        '#bottom-tab-overview', '#bottom-tab-pos', '#bottom-tab-plan', '#bottom-tab-products', '#bottom-tab-history', '#bottom-tab-dashboard'
    ];

    tabSelectors.forEach(selector => {
        const el = document.querySelector(selector);
        if (!el) return;
        el.classList.remove('bg-brand-50', 'text-brand-600', 'dark:bg-brand-900/20', 'dark:text-brand-400', 'font-bold', 'rounded-xl');
        el.classList.add('text-gray-500', 'dark:text-slate-400');
        el.removeAttribute('aria-current');
    });

    // Display selected panel and apply active classes
    const activePanel = panels[tab];
    if (activePanel) activePanel.classList.remove('hidden');

    const sideEl = document.getElementById(`side-tab-${tab}`);
    if (sideEl) {
        sideEl.classList.remove('text-gray-500', 'dark:text-slate-400');
        sideEl.classList.add('bg-brand-50', 'text-brand-600', 'dark:bg-brand-900/20', 'dark:text-brand-400');
        sideEl.setAttribute('aria-current', 'page');
    }

    const bottomEl = document.getElementById(`bottom-tab-${tab}`);
    if (bottomEl) {
        bottomEl.classList.remove('text-gray-500', 'dark:text-slate-400');
        bottomEl.classList.add('text-brand-600', 'dark:text-brand-400', 'font-bold', 'bg-brand-50', 'dark:bg-brand-900/20', 'rounded-xl');
        bottomEl.setAttribute('aria-current', 'page');
    }

    // Dynamic Headers
    const pageTitle = document.getElementById('page-title');
    const titles = {
        overview: 'Tổng quan',
        pos: 'Bán hàng (POS)',
        plan: 'Kế hoạch tài chính',
        products: 'Quản lý sản phẩm & Kho',
        history: 'Lịch sử giao dịch sổ sách',
        promotions: 'Chương trình khuyến mại',
        dashboard: 'Báo cáo & AI',
        settings: 'Cài đặt hệ thống'
    };
    if (pageTitle) pageTitle.textContent = titles[tab] || 'Sổ Thu Chi Pro';

    // Context Loading
    if (tab === 'overview') {
        window.renderOverview();
    } else if (tab === 'pos') {
        window.renderPOSProducts();
        window.renderCart();
    } else if (tab === 'plan') {
        window.renderPlanList(window.plans);
    } else if (tab === 'products') {
        window.renderProductList(window.products);
    } else if (tab === 'history') {
        if (window.renderAll) {
            window.renderAll();
        } else {
            window.renderTransactionList(window.transactions);
        }
    } else if (tab === 'promotions') {
        window.renderPromotions();
    } else if (tab === 'settings') {
        window.renderSettingsCategories();
        if (typeof window.loadTelegramSettings === 'function') window.loadTelegramSettings();
    } else if (tab === 'dashboard') {
        window.renderReports();
        if (window.chatHistory.length === 0) {
            window.chatHistory.push({ role: 'model', parts: [{ text: "Chào bạn, tôi là trợ lý phân tích tài chính. Bạn muốn biết điều gì về dữ liệu thu chi trong khoảng thời gian đã chọn?" }] });
            window.renderChat();
        }
    }

    // Show/Hide Floating Action Button based on active tab
    const fabContainer = document.getElementById('fab-container');
    if (fabContainer) {
        const showFabTabs = ['overview', 'plan', 'history'];
        if (showFabTabs.includes(tab)) {
            fabContainer.classList.remove('hidden');
        } else {
            fabContainer.classList.add('hidden');
            // Close FAB actions menu if it was open
            const fabActions = document.getElementById('fab-actions');
            const fabToggleBtn = document.getElementById('fab-toggle-btn');
            const fabBackdrop = document.getElementById('fab-backdrop');
            if (fabActions && !fabActions.classList.contains('invisible')) {
                fabActions.classList.add('opacity-0', '-translate-y-4', 'invisible');
                fabToggleBtn?.classList.remove('rotate-45');
                fabBackdrop?.classList.add('hidden');
            }
        }
    }
};

// Phase 9: gộp nhiều onSnapshot đến gần nhau (burst khi khởi động/ghi hàng loạt)
// thành MỘT lần renderAll duy nhất — tránh 4 lần re-render liên tiếp gây khựng
let _renderAllTimer = null;
window.scheduleRenderAll = function() {
    if (_renderAllTimer) return;
    _renderAllTimer = setTimeout(() => {
        _renderAllTimer = null;
        window.renderAll();
    }, 120);
};
window.renderAll = function() {
    const searchPlanInput = document.getElementById('search-plan');
    const searchHistoryInput = document.getElementById('search-history');
    const searchProductsInput = document.getElementById('search-products');

    const filterData = (data, searchTerm = '') => {
        const term = searchTerm.toLowerCase().trim();
        if (!term) return data;
        return data.filter(item => Object.values(item).some(value => String(value).toLowerCase().includes(term)));
    };

    // Phase 9c: chỉ filter list của tab ĐANG MỞ (trước đây mỗi keystroke filter cả
    // 3 list ~800 item dù chỉ hiển thị 1) — list tab khác sẽ filter khi switchTab vào
    const activeTab = ['overview', 'pos', 'plan', 'products', 'history', 'promotions', 'dashboard', 'settings']
        .find(t => { const el = document.getElementById('content-' + t); return el && !el.classList.contains('hidden'); });
    const isActive = t => activeTab === t;

    const searchedPlans = isActive('plan') ? filterData(window.plans, searchPlanInput?.value || '') : window.plans;
    const filteredHistoryTransactions = isActive('history') ? (window.getFilteredHistoryData ? window.getFilteredHistoryData() : window.transactions) : window.transactions;
    const searchedTransactions = isActive('history') ? filterData(filteredHistoryTransactions, searchHistoryInput?.value || '') : filteredHistoryTransactions;
    const searchedProducts = isActive('products') ? filterData(window.products, searchProductsInput?.value || '') : window.products;

    // Overview numbers — dùng Finance Engine (nguồn sự thật duy nhất)
    const { currentPeriodData } = window.getReportData();
    const fin = window.computeFinancials(currentPeriodData);

    const totalIncomeEl = document.getElementById('total-income');
    const totalExpenseEl = document.getElementById('total-expense');
    const netProfitEl = document.getElementById('net-profit');
    const aovValueEl = document.getElementById('aov-value');
    const marginValueEl = document.getElementById('margin-value');
    const exportXlsxBtn = document.getElementById('export-xlsx-btn');

    if (totalIncomeEl) totalIncomeEl.textContent = window.formatCurrency(fin.totalIncome);
    if (totalExpenseEl) totalExpenseEl.textContent = window.formatCurrency(fin.totalExpense);
    if (netProfitEl) {
        netProfitEl.textContent = window.formatCurrency(fin.netCashflow);
        netProfitEl.classList.toggle('text-green-600', fin.netCashflow >= 0);
        netProfitEl.classList.toggle('text-red-600', fin.netCashflow < 0);
    }
    if (aovValueEl) aovValueEl.textContent = window.formatCurrency(fin.aov);
    if (marginValueEl) marginValueEl.textContent = `${fin.margin.toFixed(1)}%`;
    if (exportXlsxBtn) exportXlsxBtn.disabled = searchedTransactions.length === 0;

    // Hiệu năng (3f + 9c): chỉ re-render tab ĐANG MỞ — activeTab đã tính ở đầu hàm
    if (activeTab === 'history') window.renderTransactionList(searchedTransactions);
    if (activeTab === 'plan') window.renderPlanList(searchedPlans);
    if (activeTab === 'products') window.renderProductList(searchedProducts);
    if (activeTab === 'promotions') window.renderPromotions();
    if (activeTab === 'pos') window.renderPOSProducts();
    if (activeTab === 'settings') window.renderSettingsCategories();

    const contentOverview = document.getElementById('content-overview');
    if (activeTab === 'overview' && contentOverview && !contentOverview.classList.contains('hidden')) {
        window.renderOverview();
    }

    const contentDashboard = document.getElementById('content-dashboard');
    if (activeTab === 'dashboard' && contentDashboard && !contentDashboard.classList.contains('hidden')) {
        window.renderReports();
    }
};

window.listenForData = function() {
    if (!window.transactionsCollection || !window.plansCollection || !window.productsCollection || !window.promotionsCollection) return;
    const loadingOverlay = document.getElementById('loading-overlay');

    // Chống listener trùng khi đăng nhập lại/đổi user
    window.cleanupUserSessionListeners();

    // includeMetadataChanges: nhận cả event metadata (fromCache) để pill trạng thái tự chuyển "synced"
    // khi server đã ack mà dữ liệu không đổi (nếu không bật, pill vàng kẹt mãi)
    window.firestoreUnsubscribes.push(window.transactionsCollection.onSnapshot(snapshot => {
        window.transactions = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
            .sort((a, b) => {
                const dateB = b.createdAt ? window.parseDate(b.createdAt) : window.parseDate(b.date);
                const dateA = a.createdAt ? window.parseDate(a.createdAt) : window.parseDate(a.date);
                return dateB - dateA;
            });
        setItem('transactions', window.transactions).catch(err => console.error("Error writing transactions to IndexedDB:", err));
        if (window.updateSyncStatus) window.updateSyncStatus(navigator.onLine ? (snapshot.metadata.fromCache ? 'cached' : 'synced') : 'offline');
        if (snapshot.docChanges({ includeMetadataChanges: true }).length > 0) window.scheduleRenderAll();
        if (loadingOverlay) loadingOverlay.style.display = 'none';
    }, err => window.showError("Không thể tải lịch sử giao dịch: " + err.message)), { includeMetadataChanges: true });

    window.firestoreUnsubscribes.push(window.plansCollection.onSnapshot(snapshot => {
        window.plans = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
            .sort((a, b) => {
                const dateB = b.createdAt ? window.parseDate(b.createdAt) : window.parseDate(b.date);
                const dateA = a.createdAt ? window.parseDate(a.createdAt) : window.parseDate(a.date);
                return dateB - dateA;
            });
        setItem('plans', window.plans).catch(err => console.error("Error writing plans to IndexedDB:", err));
        if (window.updateSyncStatus) window.updateSyncStatus(navigator.onLine ? (snapshot.metadata.fromCache ? 'cached' : 'synced') : 'offline');
        if (snapshot.docChanges({ includeMetadataChanges: true }).length > 0) window.scheduleRenderAll();
    }, err => window.showError("Không thể tải danh sách kế hoạch: " + err.message)), { includeMetadataChanges: true });

    window.firestoreUnsubscribes.push(window.productsCollection.onSnapshot(snapshot => {
        window.products = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
            .sort((a, b) => a.name.localeCompare(b.name));
        setItem('products', window.products).catch(err => console.error("Error writing products to IndexedDB:", err));
        if (window.updateSyncStatus) window.updateSyncStatus(navigator.onLine ? (snapshot.metadata.fromCache ? 'cached' : 'synced') : 'offline');
        if (snapshot.docChanges({ includeMetadataChanges: true }).length > 0) window.scheduleRenderAll();
        
        const filter = document.getElementById('product-report-filter');
        if (filter) {
            const selectedVals = Array.from(filter.selectedOptions).map(o => o.value).filter(val => val !== '');
            let options = '<option value="">-- Tất cả sản phẩm --</option>';
            window.products.forEach(p => {
                options += `<option value="${window.esc(p.id)}">${window.esc(p.name)}</option>`;
            });
            filter.innerHTML = options;
            // Restore previous selections
            selectedVals.forEach(val => {
                const opt = [...filter.options].find(o => o.value === val);
                if (opt) opt.selected = true;
            });
            // Trigger custom-select re-init if available
            if (filter.dataset.customSelectProcessed) {
                delete filter.dataset.customSelectProcessed;
                filter.style.display = '';
                const container = filter.closest('.custom-select-container');
                if (container) {
                    container.replaceWith(filter);
                }
                // Clean up any legacy grid elements to prevent duplication
                if (filter.parentNode) {
                    filter.parentNode.querySelectorAll('.custom-multiselect-grid').forEach(el => el.remove());
                }
                // Re-init will happen via MutationObserver in custom-select.js
                if (typeof window.initializeAllCustomControls === 'function') window.initializeAllCustomControls();
            }
        }
    }, err => window.showError("Không thể tải danh sách sản phẩm: " + err.message)), { includeMetadataChanges: true });

    window.firestoreUnsubscribes.push(window.promotionsCollection.onSnapshot(snapshot => {
        window.promotions = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
            .sort((a, b) => a.name.localeCompare(b.name));
        setItem('promotions', window.promotions).catch(err => console.error("Error writing promotions to IndexedDB:", err));
        if (window.updateSyncStatus) window.updateSyncStatus(navigator.onLine ? (snapshot.metadata.fromCache ? 'cached' : 'synced') : 'offline');
        if (snapshot.docChanges({ includeMetadataChanges: true }).length > 0) window.renderPromotions();
    }, err => window.showError("Không thể tải danh sách khuyến mại: " + err.message)), { includeMetadataChanges: true });
};

// Dọn dẹp Firestore listeners (tránh listener cũ cập nhật state khi đổi user/logout)
window.cleanupUserSessionListeners = function() {
    (window.firestoreUnsubscribes || []).forEach(unsub => {
        try { unsub(); } catch (e) { /* listener đã hủy */ }
    });
    window.firestoreUnsubscribes = [];
};

// Dọn dẹp toàn bộ phiên: listeners + state + dữ liệu nháp UI
window.cleanupUserSession = function() {
    window.cleanupUserSessionListeners();
    window.transactionsCollection = null;
    window.plansCollection = null;
    window.productsCollection = null;
    window.promotionsCollection = null;
    window.transactions = []; window.plans = []; window.products = []; window.promotions = [];
    window.cart = [];
    window.currentEditingTransaction = null;
    window.currentFormMode = null;
    if (Array.isArray(window.chatHistory)) window.chatHistory = [];
};

// Đăng xuất thống nhất cho MỌI nút logout (header/sidebar/more-menu)
window.handleLogout = function() {
    if (window.auth) window.auth.signOut();
};

window.initSettingsTabs = function() {
    const tabBtns = document.querySelectorAll('.settings-tab-btn');
    const sections = {
        gemini: document.getElementById('settings-group-gemini'),
        categories: document.getElementById('settings-group-categories'),
        telegram: document.getElementById('settings-group-telegram')
    };

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetTab = btn.getAttribute('data-settings-tab');
            
            // Update active states on buttons
            tabBtns.forEach(b => {
                const isActive = b === btn;
                if (isActive) {
                    b.classList.add('settings-tab-btn-active');
                    b.classList.remove('settings-tab-btn-inactive');
                } else {
                    b.classList.remove('settings-tab-btn-active');
                    b.classList.add('settings-tab-btn-inactive');
                }
            });

            // Toggle visibility of sections
            Object.entries(sections).forEach(([name, el]) => {
                if (el) {
                    if (name === targetTab) {
                        el.classList.remove('hidden');
                        el.classList.add('animate-fade-in');
                    } else {
                        el.classList.add('hidden');
                        el.classList.remove('animate-fade-in');
                    }
                }
            });
        });
    });

    // Initialize with first tab active
    const firstBtn = tabBtns[0];
    if (firstBtn) firstBtn.click();
};

// Phase 9c — Back button Android đóng modal thay vì thoát app (trải nghiệm mobile).
// Modal Stack: mỗi modal mở → pushState; bấm Back → popstate → đóng modal mở trên cùng;
// đóng modal bằng nút/Save → tự history.back() để dọn state, không dư entry.
(function () {
    const CLOSE_FNS = {
        'form-modal': 'closeFormModal',
        'product-modal': 'closeProductModal',
        'quick-add-modal': 'closeQuickAddModal',
        'ai-entry-modal': 'closeAiEntryModal',
        'promotion-modal': 'closePromotionModal',
        'complete-plan-modal': 'closeCompletePlanModal',
        'receipt-modal': 'closeReceiptModal',
        'quick-add-pos-modal': 'closeQuickAddPOSModal',
        'confirmation-modal': null, // fallback tự đóng bên dưới
        'import-mode-modal': null  // backup.js đóng qua biến cục bộ — fallback tự đóng
    };
    const ALL_MODALS = Object.keys(CLOSE_FNS);
    const isOpen = id => { const el = document.getElementById(id); return el && !el.classList.contains('hidden'); };
    const topOpenModal = () => ALL_MODALS.filter(isOpen).pop();

    let guard = false; // phân biệt đóng do popstate với đóng do người dùng/nút

    const closeModal = id => {
        const fn = CLOSE_FNS[id];
        if (fn && typeof window[fn] === 'function') { window[fn](); return; }
        // fallback: tự ẩn + reset transition classes
        const el = document.getElementById(id);
        if (!el) return;
        el.classList.add('opacity-0');
        setTimeout(() => el.classList.add('hidden'), 250);
        el.querySelectorAll('.transform').forEach(x => x.classList.add('scale-95', 'opacity-0'));
    };

    window.addEventListener('popstate', (e) => {
        guard = true;
        try {
            const open = topOpenModal();
            if (open) closeModal(open);
        } finally {
            setTimeout(() => { guard = false; }, 80);
        }
    });

    const observer = new MutationObserver(() => {
        if (guard) return;
        const open = topOpenModal();
        const stateId = history.state && history.state.backModal;
        if (open && stateId !== open) {
            history.pushState({ backModal: open }, '');
        } else if (!open && stateId) {
            history.back();
        }
    });
    document.addEventListener('DOMContentLoaded', () => {
        ALL_MODALS.forEach(id => { const el = document.getElementById(id); if (el) observer.observe(el, { attributes: true, attributeFilter: ['class'] }); });
        const sheet = document.getElementById('more-menu-sheet');
        if (sheet) observer.observe(sheet, { attributes: true, attributeFilter: ['class'] });
    });
})();

document.addEventListener('DOMContentLoaded', () => {
    const loginScreen = document.getElementById('login-screen');
    const appContainer = document.getElementById('app-container');
    const loginBtn = document.getElementById('login-btn');
    const userPhoto = document.getElementById('user-photo');
    const userName = document.getElementById('user-name');
    const loadingOverlay = document.getElementById('loading-overlay');

    try {
        if (typeof firebase === 'undefined') throw new Error("Firebase SDK not loaded.");
        
        firebase.initializeApp(window.firebaseConfig);
        window.auth = firebase.auth();
        window.db = firebase.firestore();

        // Offline persistence có chủ đích: đọc/ghi cache khi mất mạng, tự đồng bộ khi có mạng lại
        window.db.enablePersistence({ synchronizeTabs: true })
            .then(() => console.log('[Firestore] Persistence enabled.'))
            .catch(err => console.warn('[Firestore] Persistence not enabled:', err.code));

        // --- Trạng thái đồng bộ (online/offline) ---
        window.updateSyncStatus = function(state) {
            // state: 'synced' | 'cached' (từ cache Firestore, chờ đồng bộ) | 'offline'
            const dot = document.getElementById('sync-status-dot');
            const text = document.getElementById('sync-status-text');
            const pill = document.getElementById('sync-status');
            if (!dot || !text || !pill) return;
            const offline = state === 'offline' || !navigator.onLine;
            // Mobile (<640px) chỉ hiện pill khi cached/offline (cảnh báo quan trọng); synced giữ ẩn cho gọn topbar
            if (state === 'synced' && navigator.onLine) {
                pill.classList.add('hidden');
                pill.classList.remove('flex');
            } else {
                pill.classList.remove('hidden');
                pill.classList.add('flex');
            }
            if (offline) {
                dot.className = 'w-2 h-2 rounded-full bg-rose-500';
                text.textContent = 'Offline — lưu trên máy';
                pill.classList.remove('bg-emerald-500/10', 'text-emerald-600', 'dark:text-emerald-400', 'bg-amber-500/10', 'text-amber-600', 'dark:text-amber-400');
                pill.classList.add('bg-rose-500/10', 'text-rose-600', 'dark:text-rose-400');
            } else if (state === 'cached') {
                dot.className = 'w-2 h-2 rounded-full bg-amber-500 animate-pulse';
                text.textContent = 'Lưu trên máy — chờ đồng bộ';
                pill.classList.remove('bg-emerald-500/10', 'text-emerald-600', 'dark:text-emerald-400', 'bg-rose-500/10', 'text-rose-600', 'dark:text-rose-400');
                pill.classList.add('bg-amber-500/10', 'text-amber-600', 'dark:text-amber-400');
            } else {
                dot.className = 'w-2 h-2 rounded-full bg-emerald-500';
                text.textContent = 'Đã đồng bộ';
                pill.classList.remove('bg-amber-500/10', 'text-amber-600', 'dark:text-amber-400', 'bg-rose-500/10', 'text-rose-600', 'dark:text-rose-400');
                pill.classList.add('bg-emerald-500/10', 'text-emerald-600', 'dark:text-emerald-400');
            }
        };
        window.updateSyncStatus(navigator.onLine ? 'synced' : 'offline');
        window.addEventListener('online', () => window.updateSyncStatus('synced'));
        window.addEventListener('offline', () => window.updateSyncStatus('offline'));

        window.auth.onAuthStateChanged(user => {
            if (user) {
                window.currentUserId = user.uid;
                if (userName) userName.textContent = user.displayName;
                if (userPhoto) userPhoto.src = user.photoURL;
                
                const basePath = `/artifacts/${window.firebaseConfig.projectId}/users/${window.currentUserId}`;
                window.transactionsCollection = window.db.collection(`${basePath}/transactions`);
                window.plansCollection = window.db.collection(`${basePath}/plans`);
                window.productsCollection = window.db.collection(`${basePath}/products`);
                window.promotionsCollection = window.db.collection(`${basePath}/promotions`);
                
                loginScreen?.classList.add('hidden');
                appContainer?.classList.remove('hidden');
                if (loadingOverlay) loadingOverlay.style.display = 'flex';
                window.listenForData();
            } else {
                window.cleanupUserSession();
                window.currentUserId = null;
                window.renderAll();
                appContainer?.classList.add('hidden');
                loginScreen?.classList.remove('hidden');
            }
        });
    } catch (err) {
        if (loginScreen) {
            loginScreen.innerHTML = `<p class="text-red-500 text-center">${err.message}</p>`;
        }
    }

    const signInWithGoogle = () => {
        const provider = new firebase.auth.GoogleAuthProvider();
        window.auth.signInWithPopup(provider).catch(error => window.showToast("Đăng nhập thất bại: " + error.message, "error"));
    };
    loginBtn?.addEventListener('click', signInWithGoogle);
    // Nút logout-btn do theme.js gắn chung qua window.handleLogout (tránh đăng ký 2 lần)

    // Initial setups
    const reportRangeEl = document.getElementById('report-range');
    if (reportRangeEl) reportRangeEl.value = 'week';
    window.initTheme();
    window.switchTab('dashboard'); // Start in the Tổng quan tab (D6)

    // Pause decorative animations when tab is hidden (hiệu năng mobile)
    document.addEventListener('visibilitychange', () => {
        document.body.classList.toggle('animations-paused', document.hidden);
    });

    // Hiển thị phiên bản trong app (login + Cài đặt → Về ứng dụng)
    const loginVersion = document.getElementById('login-version');
    if (loginVersion) loginVersion.textContent = `Phiên bản ${window.APP_VERSION || ''} · ${window.APP_BUILD || ''}`;
    const aboutVersion = document.getElementById('about-app-version');
    if (aboutVersion) aboutVersion.textContent = window.APP_VERSION || '';
    const aboutBuild = document.getElementById('about-app-build');
    if (aboutBuild) aboutBuild.textContent = window.APP_BUILD || '';

    // --- PWA Install (beforeinstallprompt + hướng dẫn iOS) ---
    let deferredInstallPrompt = null;
    const installBtn = document.getElementById('install-app-btn');
    const iosHint = document.getElementById('ios-install-hint');
    const installDone = document.getElementById('install-done-note');
    const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

    if (installBtn) {
        if (isStandalone() || localStorage.getItem('pwa_installed') === '1') {
            installDone?.classList.remove('hidden');
        } else if (isIOS()) {
            iosHint?.classList.remove('hidden');
        }
        installBtn.addEventListener('click', async () => {
            if (!deferredInstallPrompt) return;
            deferredInstallPrompt.prompt();
            const { outcome } = await deferredInstallPrompt.userChoice;
            if (outcome === 'accepted') {
                localStorage.setItem('pwa_installed', '1');
                installBtn.classList.add('hidden');
                installDone?.classList.remove('hidden');
            }
            deferredInstallPrompt = null;
        });
    }
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredInstallPrompt = e;
        if (!isStandalone() && localStorage.getItem('pwa_installed') !== '1') installBtn?.classList.remove('hidden');
    });
    window.addEventListener('appinstalled', () => {
        localStorage.setItem('pwa_installed', '1');
        installBtn?.classList.add('hidden');
        iosHint?.classList.add('hidden');
        installDone?.classList.remove('hidden');
        window.showToast("Đã cài đặt Sổ Thu Chi lên thiết bị!");
    });

    // Nút "Kiểm tra cập nhật" (Cài đặt → Về ứng dụng)
    const checkUpdateBtn = document.getElementById('check-update-btn');
    checkUpdateBtn?.addEventListener('click', async () => {
        checkUpdateBtn.disabled = true;
        checkUpdateBtn.classList.add('opacity-60', 'pointer-events-none');
        const res = await window.checkForAppUpdate();
        checkUpdateBtn.disabled = false;
        checkUpdateBtn.classList.remove('opacity-60', 'pointer-events-none');
        if (res.status === 'update-ready') {
            window.showToast("Có phiên bản mới! Bấm Cập nhật trên banner để tải bản mới.", "error");
        } else if (res.status === 'installing') {
            window.showToast("Đang tải bản cập nhật — thử lại sau vài giây.");
        } else if (res.status === 'offline') {
            window.showToast("Không kiểm tra được — kiểm tra kết nối mạng.", "error");
        } else if (res.status === 'no-sw') {
            window.showToast("Service Worker chưa sẵn sàng, thử lại sau.", "error");
        } else {
            window.showToast(`Bạn đang dùng phiên bản mới nhất (${window.APP_VERSION || ''}).`);
        }
    });

    // --- Thông báo phiên bản mới (banner mềm, người dùng chủ động cập nhật) ---
    const updateBanner = document.getElementById('update-banner');
    const showUpdateBanner = () => updateBanner?.classList.remove('hidden');

    document.getElementById('update-now-btn')?.addEventListener('click', () => {
        // Kích hoạt SW đang chờ trước, sau đó reload để chạy bản mới
        const waiting = navigator.serviceWorker?.controller && window.swRegistration?.waiting;
        if (waiting) {
            waiting.postMessage('SKIP_WAITING');
            let reloaded = false;
            navigator.serviceWorker.addEventListener('controllerchange', () => {
                reloaded = true;
                window.location.reload();
            }, { once: true });
            setTimeout(() => { if (!reloaded) window.location.reload(); }, 1500);
        } else {
            window.location.reload();
        }
    });
    document.getElementById('update-dismiss-btn')?.addEventListener('click', () => updateBanner?.classList.add('hidden'));

    // Nút "Kiểm tra cập nhật" trong Cài đặt → Về ứng dụng (4a feedback: ND chủ động refresh)
    window.checkForAppUpdate = async function () {
        const reg = window.swRegistration;
        if (!reg) return { status: 'no-sw' };
        try { await reg.update(); } catch { return { status: 'offline' }; }
        if (reg.waiting && reg.waiting !== navigator.serviceWorker.controller) {
            showUpdateBanner();
            return { status: 'update-ready' };
        }
        if (reg.installing) return { status: 'installing' };
        return { status: 'up-to-date' };
    };

    // Register Service Worker for PWA and handle automatic updates
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('sw.js')
                .then(reg => {
                    window.swRegistration = reg;

                    // Register Periodic Background Sync if supported
                    if ('periodicSync' in reg) {
                        navigator.permissions.query({ name: 'periodic-background-sync' }).then(status => {
                            if (status.state === 'granted') {
                                reg.periodicSync.register('daily-report-sync', {
                                    minInterval: 6 * 60 * 60 * 1000 // Every 6 hours
                                }).then(() => {
                                    console.log('[Periodic Sync] Registered successfully.');
                                }).catch(err => {
                                    console.error('[Periodic Sync] Registration failed:', err);
                                });
                            } else {
                                console.log('[Periodic Sync] Permission status:', status.state);
                            }
                        }).catch(err => console.error('[Periodic Sync] Permission query error:', err));
                    }

                    const notifyIfUpdate = (worker) => {
                        // Chỉ hiện banner khi có SW CŨ đang điều khiển trang (tức là thật sự là update)
                        if (worker && worker.state === 'installed' && navigator.serviceWorker.controller) {
                            showUpdateBanner();
                        }
                    };

                    reg.onupdatefound = () => {
                        const installingWorker = reg.installing;
                        installingWorker.onstatechange = () => notifyIfUpdate(installingWorker);
                    };

                    // SW đã chờ sẵn từ lần kiểm tra trước
                    if (reg.waiting) notifyIfUpdate(reg.waiting);

                    // Kiểm tra server có SW mới ngay sau khi mở app + mỗi 30 phút
                    setTimeout(() => { reg.update().catch(() => {}); }, 4000);
                    setInterval(() => { reg.update().catch(() => {}); }, 30 * 60 * 1000);
                })
                .catch(err => console.error('Service Worker registration failed:', err));
        });
    }

    if (typeof window.initTelegramEventListeners === 'function') {
        window.initTelegramEventListeners();
    }

    if (typeof window.initSettingsTabs === 'function') {
        window.initSettingsTabs();
    }
});
