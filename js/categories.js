// --- CATEGORIES MANAGEMENT MODULE ---

window.updateCategoryOptions = function() {
    const categorySelect = document.getElementById('category');
    const formModal = document.getElementById('form-modal');
    if (!categorySelect || !formModal) return;

    const selectedType = formModal.querySelector('input[name="type"]:checked').value;
    const currentCategory = categorySelect.value;
    
    // Phase 9c: esc() tên danh mục (user-controlled) chống XSS qua innerHTML
    categorySelect.innerHTML = window.categories[selectedType].map(c => {
        const esc = window.esc;
        const val = typeof esc === 'function' ? esc(c) : c;
        return `<option value="${val}">${val}</option>`;
    }).join('');
    if (window.categories[selectedType].includes(currentCategory)) {
        categorySelect.value = currentCategory;
    }
    
    if (window.updateFormFieldsVisibility) {
        window.updateFormFieldsVisibility();
    }
};

window.renderSettingsCategories = function() {
    const settingsGeminiKey = document.getElementById('settings-gemini-key');
    const settingsIncomeCategories = document.getElementById('settings-income-categories');
    const settingsExpenseCategories = document.getElementById('settings-expense-categories');
    
    if (settingsGeminiKey) settingsGeminiKey.value = window.geminiApiKey || '';

    if (settingsIncomeCategories) {
        settingsIncomeCategories.innerHTML = '';
        window.categories.income.forEach(cat => {
            const div = document.createElement('div');
            div.className = 'flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700/60 text-sm';
            div.innerHTML = `
                <span class="font-medium">${window.esc(cat)}</span>
                <button class="text-rose-500 hover:text-rose-700 hover:bg-rose-500/10 px-2 py-0.5 rounded-lg transition font-bold" data-category="${window.esc(cat)}" data-type="income">✕</button>
            `;
            settingsIncomeCategories.appendChild(div);
        });
    }

    if (settingsExpenseCategories) {
        settingsExpenseCategories.innerHTML = '';
        window.categories.expense.forEach(cat => {
            const div = document.createElement('div');
            div.className = 'flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700/60 text-sm';
            div.innerHTML = `
                <span class="font-medium">${window.esc(cat)}</span>
                <button class="text-rose-500 hover:text-rose-700 hover:bg-rose-500/10 px-2 py-0.5 rounded-lg transition font-bold" data-category="${window.esc(cat)}" data-type="expense">✕</button>
            `;
            settingsExpenseCategories.appendChild(div);
        });
    }

    // Bind delete buttons
    settingsIncomeCategories?.querySelectorAll('button').forEach(btn => {
        btn.addEventListener('click', (e) => window.removeCategory('income', e.currentTarget.dataset.category));
    });
    settingsExpenseCategories?.querySelectorAll('button').forEach(btn => {
        btn.addEventListener('click', (e) => window.removeCategory('expense', e.currentTarget.dataset.category));
    });

    // Ngân sách chi theo danh mục (Phase 6.2)
    window.renderBudgetSettings();
};

// Ngân sách theo danh mục: localStorage 'category_budgets' (per-device, không phải secret)
window.renderBudgetSettings = function () {
    const container = document.getElementById('budget-settings-list');
    if (!container) return;
    let budgets = {};
    try { budgets = JSON.parse(localStorage.getItem('category_budgets')) || {}; } catch { budgets = {}; }
    container.innerHTML = (window.categories.expense || []).map(cat => {
        const val = budgets[cat] || '';
        return `<div class="flex items-center gap-2">
            <span class="text-sm font-medium flex-1 truncate">${window.esc(cat)}</span>
            <input type="number" min="0" step="1000" inputmode="numeric" data-budget-cat="${window.esc(cat)}" value="${val}" placeholder="0 ₫"
                class="budget-input w-28 sm:w-36 px-3 py-1.5 border border-gray-200 dark:border-slate-700 dark:bg-slate-900 dark:text-white rounded-xl text-sm text-right focus:outline-none focus:ring-2 focus:ring-brand-500" />
        </div>`;
    }).join('');
    container.querySelectorAll('.budget-input').forEach(input => {
        input.addEventListener('change', () => {
            const cat = input.dataset.budgetCat;
            let budgets = {};
            try { budgets = JSON.parse(localStorage.getItem('category_budgets')) || {}; } catch { budgets = {}; }
            const v = Math.max(0, Math.round(Number(input.value) || 0));
            if (v > 0) budgets[cat] = v; else delete budgets[cat];
            localStorage.setItem('category_budgets', JSON.stringify(budgets));
            if (typeof window.renderOverview === 'function') window.renderOverview();
        });
    });
};

window.removeCategory = function(type, categoryName) {
    if (window.categories[type].length <= 1) {
        window.showToast('Không thể xóa danh mục cuối cùng.', 'error');
        return;
    }
    if (type === 'income' && categoryName === 'Bán hàng') {
        window.showToast('Không thể xóa danh mục hệ thống "Bán hàng".', 'error');
        return;
    }
    if (type === 'expense' && categoryName === 'Nhập hàng') {
        window.showToast('Không thể xóa danh mục hệ thống "Nhập hàng".', 'error');
        return;
    }

    window.openConfirmationModal(`Bạn có muốn xóa danh mục ${type === 'income' ? 'thu' : 'chi'} "${categoryName}"?`, () => {
        window.categories[type] = window.categories[type].filter(c => c !== categoryName);
        localStorage.setItem('user_categories', JSON.stringify(window.categories));
        window.renderSettingsCategories();
        window.showToast('Đã xóa danh mục.');
    }, 'Xóa');
};

document.addEventListener('DOMContentLoaded', () => {
    const saveGeminiKeyBtn = document.getElementById('save-gemini-key-btn');
    const settingsGeminiKey = document.getElementById('settings-gemini-key');
    const addIncomeCategoryBtn = document.getElementById('add-income-category-btn');
    const newIncomeCategory = document.getElementById('new-income-category');
    const addExpenseCategoryBtn = document.getElementById('add-expense-category-btn');
    const newExpenseCategory = document.getElementById('new-expense-category');

    saveGeminiKeyBtn?.addEventListener('click', () => {
        const key = settingsGeminiKey?.value.trim();
        if (key) {
            localStorage.setItem('gemini_api_key', key);
            window.geminiApiKey = key;
            window.showToast('Đã lưu Gemini API Key!');
        } else {
            localStorage.removeItem('gemini_api_key');
            window.geminiApiKey = '';
            window.showToast('Đã xóa Gemini API Key!');
        }
    });

    addIncomeCategoryBtn?.addEventListener('click', () => {
        const val = newIncomeCategory?.value.trim();
        if (!val) return window.showToast('Vui lòng nhập tên danh mục.', 'error');
        if (window.categories.income.includes(val)) return window.showToast('Danh mục đã tồn tại.', 'error');
        window.categories.income.push(val);
        localStorage.setItem('user_categories', JSON.stringify(window.categories));
        if (newIncomeCategory) newIncomeCategory.value = '';
        window.renderSettingsCategories();
        window.showToast('Đã thêm danh mục thu.');
    });

    addExpenseCategoryBtn?.addEventListener('click', () => {
        const val = newExpenseCategory?.value.trim();
        if (!val) return window.showToast('Vui lòng nhập tên danh mục.', 'error');
        if (window.categories.expense.includes(val)) return window.showToast('Danh mục đã tồn tại.', 'error');
        window.categories.expense.push(val);
        localStorage.setItem('user_categories', JSON.stringify(window.categories));
        if (newExpenseCategory) newExpenseCategory.value = '';
        window.renderSettingsCategories();
        window.showToast('Đã thêm danh mục chi.');
    });
});
