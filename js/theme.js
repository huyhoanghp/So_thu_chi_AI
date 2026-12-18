// --- THEME & NAVIGATION CONTROLS ---

window.initTheme = function() {
    const savedTheme = localStorage.getItem('theme') || 'dark'; // Default to dark mode
    if (savedTheme === 'dark') {
        document.documentElement.classList.add('dark');
        window.showMoonIcon(false);
    } else {
        document.documentElement.classList.remove('dark');
        window.showMoonIcon(true);
    }
};

window.showMoonIcon = function(showMoon) {
    const themeIconSun = document.getElementById('theme-icon-sun');
    const themeIconMoon = document.getElementById('theme-icon-moon');
    const mThemeIconSun = document.getElementById('m-theme-icon-sun');
    const mThemeIconMoon = document.getElementById('m-theme-icon-moon');

    if (showMoon) {
        themeIconSun?.classList.add('hidden');
        themeIconMoon?.classList.remove('hidden');
        mThemeIconSun?.classList.add('hidden');
        mThemeIconMoon?.classList.remove('hidden');
    } else {
        themeIconSun?.classList.remove('hidden');
        themeIconMoon?.classList.add('hidden');
        mThemeIconSun?.classList.remove('hidden');
        mThemeIconMoon?.classList.add('hidden');
    }
};

window.toggleTheme = function() {
    const isDark = document.documentElement.classList.contains('dark');
    if (isDark) {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('theme', 'light');
        window.showMoonIcon(true);
    } else {
        document.documentElement.classList.add('dark');
        localStorage.setItem('theme', 'dark');
        window.showMoonIcon(false);
    }
    // Render lại charts Tổng quan nếu tab đang mở (đúng màu theme mới)
    const ov = document.getElementById('content-overview');
    if (ov && !ov.classList.contains('hidden') && window.renderOverview) {
        window.renderOverview();
    }
};

// Bind Theme Toggle Buttons on DOM Load
document.addEventListener('DOMContentLoaded', () => {
    const themeToggleBtn = document.getElementById('theme-toggle-btn');
    const mobileThemeToggleBtn = document.getElementById('mobile-theme-toggle-btn');
    
    themeToggleBtn?.addEventListener('click', window.toggleTheme);
    mobileThemeToggleBtn?.addEventListener('click', window.toggleTheme);

    // Mobile Sidebar Drawer (có backdrop chạm để đóng — 3f)
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const sidebarEl = document.querySelector('aside');
    const sidebarBackdrop = document.getElementById('mobile-sidebar-backdrop');

    const setSidebarOpen = (open) => {
        if (!sidebarEl) return;
        sidebarEl.classList.toggle('hidden', !open);
        sidebarEl.classList.toggle('flex', open);
        sidebarBackdrop?.classList.toggle('hidden', !open);
    };

    mobileMenuBtn?.addEventListener('click', () => {
        const willOpen = sidebarEl?.classList.contains('hidden');
        setSidebarOpen(willOpen);
    });

    sidebarBackdrop?.addEventListener('click', () => setSidebarOpen(false));

    sidebarEl?.addEventListener('click', (e) => {
        if (e.target.closest('a')) {
            if (window.innerWidth < 768) {
                setSidebarOpen(false);
            }
        }
    });

    // Mobile "Xem thêm" Bottom Sheet Drawer
    const bottomTabMore = document.getElementById('bottom-tab-more');
    const moreMenuSheet = document.getElementById('more-menu-sheet');
    const moreMenuBackdrop = document.getElementById('more-menu-backdrop');
    const closeMoreMenuBtn = document.getElementById('close-more-menu-btn');

    const toggleMoreMenu = () => {
        if (moreMenuSheet) {
            moreMenuSheet.classList.toggle('hidden-sheet');
            moreMenuSheet.classList.toggle('show-sheet');
        }
        moreMenuBackdrop?.classList.toggle('hidden');
    };

    bottomTabMore?.addEventListener('click', (e) => {
        e.preventDefault();
        toggleMoreMenu();
    });

    moreMenuBackdrop?.addEventListener('click', toggleMoreMenu);
    closeMoreMenuBtn?.addEventListener('click', toggleMoreMenu);

    // Close bottom sheet if any link inside is clicked
    moreMenuSheet?.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
            toggleMoreMenu();
        });
    });

    // --- Floating Action Button (FAB) ---
    const fabToggleBtn = document.getElementById('fab-toggle-btn');
    const fabActions = document.getElementById('fab-actions');
    const fabBackdrop = document.getElementById('fab-backdrop');

    const fabToggle = () => {
        if (fabActions && fabToggleBtn && fabBackdrop) {
            const opening = fabActions.classList.contains('invisible');
            fabActions.classList.toggle('opacity-0');
            fabActions.classList.toggle('-translate-y-4');
            fabActions.classList.toggle('invisible');
            fabToggleBtn.classList.toggle('rotate-45');
            fabToggleBtn.classList.toggle('opacity-10');
            fabToggleBtn.classList.toggle('pointer-events-none');
            fabBackdrop.classList.toggle('hidden');
            // Mở menu FAB → ẩn cartbar tạm (không che các nút hành động); đóng → khôi phục
            const cartbar = document.getElementById('pos-cartbar');
            if (cartbar) {
                if (opening) cartbar.classList.add('hidden');
                else if (typeof window.renderCart === 'function') window.renderCart();
            }
        }
    };
    fabToggleBtn?.addEventListener('click', fabToggle);
    fabBackdrop?.addEventListener('click', fabToggle);

    const closeFab = () => {
        if (fabActions && !fabActions.classList.contains('invisible')) {
            fabToggle();
        }
    };

    // FAB Action clicks
    document.getElementById('add-plan-btn')?.addEventListener('click', () => {
        closeFab();
        window.openFormModal?.('addPlan');
    });
    document.getElementById('add-transaction-btn')?.addEventListener('click', () => {
        closeFab();
        window.openFormModal?.('addTransaction');
    });
    document.getElementById('add-ai-btn')?.addEventListener('click', () => {
        closeFab();
        window.openAiEntryModal?.();
    });
    document.getElementById('quick-add-btn')?.addEventListener('click', () => {
        closeFab();
        window.openQuickAddModal?.();
    });

    // --- Tab Links Navigation ---
    const tabMappings = {
        overview: ['side-tab-overview', 'bottom-tab-overview'],
        pos: ['side-tab-pos', 'bottom-tab-pos'],
        plan: ['side-tab-plan', 'bottom-tab-plan'],
        products: ['side-tab-products', 'bottom-tab-products'],
        history: ['side-tab-history', 'bottom-tab-history'],
        promotions: ['side-tab-promotions', 'bottom-tab-promotions'],
        dashboard: ['side-tab-dashboard', 'bottom-tab-dashboard'],
        settings: ['side-tab-settings', 'bottom-tab-settings']
    };

    Object.keys(tabMappings).forEach(tab => {
        tabMappings[tab].forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                el.addEventListener('click', (e) => {
                    e.preventDefault();
                    window.switchTab(tab);
                });
            }
        });
    });

    // --- Logout Buttons (thống nhất 1 hàm, dọn state/listener trong onAuthStateChanged) ---
    const logoutButtons = ['logout-btn', 'sidebar-logout-btn', 'bottom-logout-btn'];
    logoutButtons.forEach(id => {
        document.getElementById(id)?.addEventListener('click', (e) => {
            e.preventDefault();
            window.handleLogout();
        });
    });

    // --- Close Modals on Backdrop Click ---
    const modalMappings = [
        { id: 'form-modal', closeFn: () => window.closeFormModal?.() },
        { id: 'product-modal', closeFn: () => window.closeProductModal?.() },
        { id: 'complete-plan-modal', closeFn: () => window.closeCompletePlanModal?.() },
        { id: 'confirmation-modal', closeFn: () => window.closeConfirmationModal?.() },
        { id: 'receipt-modal', closeFn: () => window.closeReceiptModal?.() },
        { id: 'ai-entry-modal', closeFn: () => window.closeAiEntryModal?.() },
        { id: 'promotion-modal', closeFn: () => window.closePromotionModal?.() },
        { id: 'quick-add-pos-modal', closeFn: () => window.closeQuickAddPOSModal?.() },
        { id: 'quick-add-modal', closeFn: () => window.closeQuickAddModal?.() }
    ];

    modalMappings.forEach(mapping => {
        const modalEl = document.getElementById(mapping.id);
        modalEl?.addEventListener('click', (e) => {
            if (e.target === modalEl) {
                mapping.closeFn();
            }
        });
    });

    // --- Close Topmost Visible Modal on Escape (a11y) ---
    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        const openModal = modalMappings
            .map(m => document.getElementById(m.id))
            .find(el => el && !el.classList.contains('hidden'));
        if (openModal) {
            const mapping = modalMappings.find(m => m.id === openModal.id);
            mapping?.closeFn();
        }
    });
});
