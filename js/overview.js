// --- OVERVIEW (TỔNG QUAN) — màn mặc định (D6/D7) ---
// KPI qua computeFinancials (nguồn sự thật duy nhất); charts Chart.js; esc() mọi dữ liệu người dùng.

(function () {
    let trendChart = null, expensePie = null;
    let lastChartSig = null;
    const LOW_STOCK_THRESHOLD = 10;

    const getRange = () => localStorage.getItem('ov_range') || 'day';
    const setRange = (r) => localStorage.setItem('ov_range', r);

    function filterByRange(txs, range) {
        if (range === 'all') return txs;
        const now = new Date();
        return txs.filter(t => {
            const d = window.parseDate(t.createdAt || t.date);
            if (isNaN(d.getTime())) return false;
            if (range === 'day') {
                return window.toDateInputVN(d) === window.getTodayVN();
            }
            if (range === 'week') {
                const diff = (now - d) / (1000 * 60 * 60 * 24);
                return diff <= 7 && diff >= 0;
            }
            if (range === 'month') {
                return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
            }
            return true;
        });
    }

    function updateGreeting() {
        const el = document.getElementById('overview-greeting');
        if (!el) return;
        const h = new Date().getHours();
        const part = h < 11 ? 'buổi sáng' : (h < 14 ? 'buổi trưa' : (h < 18 ? 'buổi chiều' : 'buổi tối'));
        const name = (document.getElementById('user-name')?.textContent || '').trim();
        el.textContent = `Chào ${part}${name ? ', ' + name : ''}!`;
        const dateEl = document.getElementById('overview-date');
        if (dateEl) dateEl.textContent = new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: window.TZ_VN });
    }

    // Phase 6.1: kỳ trước cùng độ dài (so sánh KPI)
    function filterByPrevRange(txs, range) {
        const now = new Date();
        const prev = new Date(now);
        if (range === 'day') prev.setDate(now.getDate() - 1);
        else if (range === 'week') prev.setDate(now.getDate() - 7);
        else if (range === 'month') prev.setMonth(now.getMonth() - 1);
        else return []; // 'all' — không so sánh
        return txs.filter(t => {
            const d = window.parseDate(t.createdAt || t.date);
            if (isNaN(d.getTime())) return false;
            if (range === 'day') return window.toDateInputVN(d) === window.toDateInputVN(prev);
            if (range === 'week') {
                const diff = (prev - d) / (1000 * 60 * 60 * 24);
                return diff <= 7 && diff >= 0;
            }
            if (range === 'month') {
                return d.getFullYear() === prev.getFullYear() && d.getMonth() === prev.getMonth();
            }
            return false;
        });
    }

    // Trả về text + class cho badge so sánh. isGoodHigher: true nếu tăng là tốt (thu/doanh thu/LN), false nếu tăng là xấu (chi)
    function deltaBadge(cur, prev, isGoodHigher) {
        const el = document.createElement('div');
        if (prev === 0 && cur === 0) return null;
        let text, good;
        if (prev === 0) {
            text = '✨ Kỳ đầu có số liệu';
            good = isGoodHigher;
        } else {
            const pct = ((cur - prev) / prev) * 100;
            if (Math.abs(pct) < 0.05) return null; // ngang nhau — ẩn badge
            const arrow = pct > 0 ? '▲' : '▼';
            const pctStr = Math.abs(Math.round(pct * 10) / 10) + '%';
            text = `${arrow} ${pctStr} so với kỳ trước`;
            good = isGoodHigher ? pct > 0 : pct < 0;
        }
        el.textContent = text;
        el.className = good
            ? 'text-[10px] font-bold mt-1 text-emerald-600 dark:text-emerald-400'
            : 'text-[10px] font-bold mt-1 text-rose-600 dark:text-rose-400';
        return el;
    }

    // Phase 6.2: Ngân sách chi theo danh mục (localStorage 'category_budgets')
    const getBudgets = () => {
        try { return JSON.parse(localStorage.getItem('category_budgets')) || {}; } catch { return {}; }
    };
    window.getCategoryBudgets = getBudgets;

    function renderBudgets(txs, range) {
        const section = document.getElementById('overview-budgets');
        const list = document.getElementById('overview-budget-list');
        if (!section || !list) return;
        const budgets = getBudgets();
        const entries = Object.entries(budgets).filter(([, v]) => Number(v) > 0);
        if (entries.length === 0) { section.classList.add('hidden'); list.innerHTML = ''; return; }
        section.classList.remove('hidden');

        // Chi theo danh mục trong kỳ hiện tại
        const spentByCat = {};
        txs.forEach(t => {
            if (t.type !== 'expense') return;
            const cat = t.category || 'Khác';
            spentByCat[cat] = (spentByCat[cat] || 0) + Math.round(Number(t.amount) || 0);
        });

        const periodName = { day: 'hôm nay', week: '7 ngày qua', month: 'tháng này' }[range] || 'kỳ';
        list.innerHTML = entries
            .map(([cat, budget]) => {
                const spent = spentByCat[cat] || 0;
                const pct = budget > 0 ? Math.min(Math.round((spent / budget) * 100), 999) : 0;
                const barColor = pct >= 100 ? 'bg-rose-500' : (pct >= 70 ? 'bg-amber-500' : 'bg-emerald-500');
                const textColor = pct >= 100 ? 'text-rose-600 dark:text-rose-400' : (pct >= 70 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400');
                const overWarn = pct >= 100 ? ' — vượt!' : '';
                return `<div>
                    <div class="flex justify-between text-xs mb-1">
                        <span class="font-semibold text-slate-700 dark:text-slate-200 truncate">${window.esc(cat)}</span>
                        <span class="${textColor} font-bold shrink-0">${pct}%${overWarn}</span>
                    </div>
                    <div class="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                        <div class="h-full rounded-full ${barColor} transition-all duration-500" style="width:${Math.min(pct, 100)}%"></div>
                    </div>
                    <div class="flex justify-between text-[10px] text-slate-400 mt-1">
                        <span>${window.formatCurrency(spent)} đã chi ${periodName}</span>
                        <span>Ngân sách ${window.formatCurrency(budget)}</span>
                    </div>
                </div>`;
            })
            .join('');
    }

    function renderKPIs(txs, prevTxs, range) {
        const fin = window.computeFinancials(txs);
        const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = window.formatCurrency(v); };
        set('ov-income', fin.totalIncome);
        set('ov-expense', fin.totalExpense);
        set('ov-net', fin.netCashflow);
        set('ov-sales', fin.salesRevenue);
        set('ov-gross', fin.grossProfit);
        const netEl = document.getElementById('ov-net');
        if (netEl) netEl.classList.toggle('text-rose-600', fin.netCashflow < 0);

        // 6.1: badge so sánh kỳ trước
        const finPrev = window.computeFinancials(prevTxs || []);
        const deltas = [
            ['ov-income-delta', fin.totalIncome, finPrev.totalIncome, true],
            ['ov-expense-delta', fin.totalExpense, finPrev.totalExpense, false],
            ['ov-net-delta', fin.netCashflow, finPrev.netCashflow, true],
            ['ov-sales-delta', fin.salesRevenue, finPrev.salesRevenue, true],
            ['ov-gross-delta', fin.grossProfit, finPrev.grossProfit, true]
        ];
        deltas.forEach(([id, cur, prev, goodHigher]) => {
            const el = document.getElementById(id);
            if (!el) return;
            if (range === 'all') { el.classList.add('hidden'); el.textContent = ''; return; }
            const badge = deltaBadge(cur, prev, goodHigher);
            if (badge) {
                el.textContent = badge.textContent;
                el.className = badge.className;
                el.classList.remove('hidden');
            } else {
                el.classList.add('hidden');
            }
        });
    }

    function renderTrendChart(isDark) {
        const ctx = document.getElementById('ov-trend-chart');
        if (!ctx || typeof Chart === 'undefined') return;
        // giữ instance để update-in-place (Phase 9)

        const byDate = {};
        (window.transactions || []).forEach(t => {
            const d = window.parseDate(t.createdAt || t.date);
            if (isNaN(d.getTime())) return;
            const key = window.toDateInputVN(d);
            if (!byDate[key]) byDate[key] = { income: 0, expense: 0 };
            byDate[key][t.type === 'income' ? 'income' : 'expense'] += Math.round(Number(t.amount) || 0);
        });
        const dates = Object.keys(byDate).sort().slice(-14);
        const emptyEl = ctx.parentElement?.querySelector('.ov-empty');
        if (emptyEl) emptyEl.remove();
        if (dates.length === 0) {
            ctx.style.display = 'none';
            const parent = ctx.parentElement;
            if (parent) {
                const empty = document.createElement('div');
                empty.className = 'ov-empty absolute inset-0 flex items-center justify-center text-xs text-slate-400';
                empty.textContent = 'Chưa có dữ liệu thu chi';
                parent.appendChild(empty);
            }
            return;
        }
        ctx.style.display = '';
        const labels = dates.map(k => {
            const [y, m, dd] = k.split('-');
            return `${dd}/${m}`;
        });

        trendChart = window.upsertChart(trendChart, ctx.getContext('2d'), {
            type: 'bar',
            data: {
                labels,
                datasets: [
                    { label: 'Thu', data: dates.map(k => byDate[k].income), backgroundColor: isDark ? 'rgba(16,185,129,0.7)' : 'rgba(16,185,129,0.85)', borderRadius: 6, maxBarThickness: 22 },
                    { label: 'Chi', data: dates.map(k => byDate[k].expense), backgroundColor: isDark ? 'rgba(244,63,94,0.65)' : 'rgba(244,63,94,0.8)', borderRadius: 6, maxBarThickness: 22 }
                ]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: {
                    legend: { labels: { color: isDark ? '#94a3b8' : '#64748b', boxWidth: 12, font: { size: 11 } } },
                    tooltip: window.chartTooltipOptions({ label: c => ` ${c.dataset.label}: ${window.formatCurrency(c.parsed.y)}`, padding: 10, cornerRadius: 10 })
                },
                scales: {
                    x: { ticks: { color: isDark ? '#64748b' : '#94a3b8', font: { size: 10 } }, grid: { display: false } },
                    y: { ticks: { color: isDark ? '#64748b' : '#94a3b8', font: { size: 10 }, callback: v => window.formatCurrency(v) }, grid: { color: isDark ? 'rgba(30,41,59,0.5)' : 'rgba(226,232,240,0.6)' }, beginAtZero: true }
                }
            }
        });
    }

    function renderExpensePie(txs, isDark) {
        const ctx = document.getElementById('ov-expense-pie');
        const legendEl = document.getElementById('ov-expense-legend');
        if (!ctx) return;
        // giữ instance để update-in-place (Phase 9)

        const expenses = txs.filter(t => t.type === 'expense');
        if (expenses.length === 0) {
            if (legendEl) legendEl.innerHTML = '<div class="col-span-2 text-center text-slate-400 py-4 text-xs">Không có khoản chi trong kỳ</div>';
            return;
        }
        const byCat = expenses.reduce((acc, t) => {
            const cat = t.category || 'Khác';
            acc[cat] = (acc[cat] || 0) + Math.round(Number(t.amount) || 0);
            return acc;
        }, {});
        const colors = ['#ef4444', '#f97316', '#eab308', '#ec4899', '#8b5cf6', '#a855f7', '#f43f5e', '#14b8a6'];
        const labels = Object.keys(byCat);
        const total = Object.values(byCat).reduce((s, v) => s + v, 0);

        expensePie = window.upsertChart(expensePie, ctx.getContext('2d'), {
            type: 'doughnut',
            data: {
                labels,
                datasets: [{
                    data: Object.values(byCat),
                    backgroundColor: labels.map((_, i) => colors[i % colors.length] + (isDark ? 'cc' : 'dd')),
                    borderColor: isDark ? '#0f172a' : '#ffffff',
                    borderWidth: isDark ? 3 : 2,
                    hoverOffset: 8
                }]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: window.chartTooltipOptions({ label: c => ` ${window.formatCurrency(c.parsed)} (${total ? ((c.parsed / total) * 100).toFixed(1) : 0}%)`, padding: 10, cornerRadius: 10 })
                },
                cutout: '65%'
            }
        });
        if (legendEl) {
            legendEl.innerHTML = labels.map((cat, i) => `
                <div class="flex items-center gap-1.5 min-w-0">
                    <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${colors[i % colors.length]}"></span>
                    <span class="truncate" title="${window.esc(cat)}">${window.esc(cat)}</span>
                    <span class="ml-auto font-bold whitespace-nowrap">${((byCat[cat] / total) * 100).toFixed(0)}%</span>
                </div>`).join('');
        }
    }

    function renderRecentTx() {
        const el = document.getElementById('ov-recent-tx');
        if (!el) return;
        const recent = [...(window.transactions || [])]
            .sort((a, b) => (window.parseDate(b.createdAt || b.date)) - (window.parseDate(a.createdAt || a.date)))
            .slice(0, 5);
        if (recent.length === 0) {
            el.innerHTML = '<div class="text-center text-xs text-slate-400 py-6">Chưa có giao dịch nào. Nhấn nút + để thêm.</div>';
            return;
        }
        el.innerHTML = recent.map(t => {
            const isIncome = t.type === 'income';
            const title = t.note ? t.note : (t.category || (isIncome ? 'Thu' : 'Chi'));
            const dateStr = window.formatDisplayDateTime(t.createdAt, t.date);
            return `
                <div class="flex items-center gap-3 p-2 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800/50 transition">
                    <div class="w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${isIncome ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'}">
                        <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="${isIncome ? 'M12 19V5m0 0l-7 7m7-7l7 7' : 'M12 5v14m0 0l7-7m-7 7l-7-7'}" /></svg>
                    </div>
                    <div class="min-w-0 flex-1">
                        <p class="text-sm font-semibold truncate">${window.esc(title)}</p>
                        <p class="text-[11px] text-slate-400">${window.esc(dateStr)}</p>
                    </div>
                    <p class="text-sm font-bold whitespace-nowrap ${isIncome ? 'text-emerald-600 dark:text-emerald-500' : 'text-rose-600 dark:text-rose-500'}">${isIncome ? '+' : '−'}${window.formatCurrency(t.amount)}</p>
                </div>`;
        }).join('');
    }

    function renderStockAlerts() {
        const el = document.getElementById('ov-stock-alerts');
        if (!el) return;
        const low = (window.products || [])
            .filter(p => Number(p.stock) <= LOW_STOCK_THRESHOLD)
            .sort((a, b) => Number(a.stock) - Number(b.stock))
            .slice(0, 5);
        if (low.length === 0) {
            el.innerHTML = '<div class="text-center text-xs text-slate-400 py-6">Tồn kho ổn định. Không sản phẩm nào sắp hết hàng.</div>';
            return;
        }
        el.innerHTML = low.map(p => {
            const out = Number(p.stock) <= 0;
            return `
                <div class="flex items-center gap-3 p-2 rounded-xl ${out ? 'bg-rose-500/5' : 'bg-amber-500/5'}">
                    <span class="w-2.5 h-2.5 rounded-full shrink-0 ${out ? 'bg-rose-500' : 'bg-amber-500'}"></span>
                    <p class="text-sm font-semibold truncate flex-1">${window.esc(p.name)}</p>
                    <span class="text-xs font-bold whitespace-nowrap ${out ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'}">${out ? 'Hết hàng' : `Còn ${p.stock}`}</span>
                </div>`;
        }).join('');
    }

    window.renderOverview = function () {
        updateGreeting();
        const range = getRange();
        document.querySelectorAll('#overview-range-pills .report-pill').forEach(btn => {
            const active = btn.dataset.ovRange === range;
            btn.classList.toggle('bg-brand-500/10', active);
            btn.classList.toggle('border-brand-500', active);
            btn.classList.toggle('text-brand-600', active);
            btn.classList.toggle('dark:text-brand-400', active);
            btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        const txs = filterByRange(window.transactions || [], range);
        const prevTxs = filterByPrevRange(window.transactions || [], range);
        renderKPIs(txs, prevTxs, range);
        renderBudgets(txs, range);

        // Chart chỉ vẽ lại khi dữ liệu thực sự đổi (hiệu năng 3f)
        const sig = `${range}:${txs.length}:${(txs[0]?.id || '')}:${(txs[txs.length - 1]?.id || '')}:${document.documentElement.classList.contains('dark')}`;
        if (sig !== lastChartSig) {
            lastChartSig = sig;
            const isDark = document.documentElement.classList.contains('dark');
            renderTrendChart(isDark);
            renderExpensePie(txs, isDark);
        }

        renderRecentTx();
        renderStockAlerts();
    };

    // Link "Đặt ngân sách" → mở tab Cài đặt, cuộn tới phần ngân sách
    document.getElementById('ov-budget-edit-link')?.addEventListener('click', (e) => {
        e.preventDefault();
        if (typeof window.switchTab === 'function') window.switchTab('settings');
        requestAnimationFrame(() => {
            const section = document.getElementById('budget-settings-section');
            section?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            section?.classList.add('ring-2', 'ring-brand-500/40');
            setTimeout(() => section?.classList.remove('ring-2', 'ring-brand-500/40'), 2500);
        });
    });

    // ================= QUICK ADD 1 CHẠM (3.5) =================
    let isQuickAddSaving = false;

    // Gợi ý danh mục: tần suất dùng trong lịch sử trước, mặc định sau
    function suggestCategories(type) {
        const freq = {};
        (window.transactions || []).forEach(t => {
            if (t.type === type && t.category) freq[t.category] = (freq[t.category] || 0) + 1;
        });
        const hist = Object.keys(freq).sort((a, b) => freq[b] - freq[a]);
        const defaults = (window.categories?.[type] || []).filter(c => !hist.includes(c));
        return [...hist, ...defaults];
    }

    function renderQuickAddCategories(type) {
        const sel = document.getElementById('qa-category');
        if (!sel) return;
        const cats = suggestCategories(type);
        sel.innerHTML = cats.map(c => `<option value="${window.esc(c)}">${window.esc(c)}</option>`).join('');
        if (cats.length === 0) sel.innerHTML = '<option value="Khác">Khác</option>';
    }

    function updateQuickAddPreview() {
        const amount = document.getElementById('qa-amount')?.value;
        const preview = document.getElementById('qa-amount-preview');
        if (preview) preview.textContent = +amount > 0 ? window.formatCurrency(+amount) : '';
    }

    window.openQuickAddModal = function () {
        const modal = document.getElementById('quick-add-modal');
        if (!modal) return;
        document.querySelector('input[name="qa-type"][value="expense"]').checked = true;
        renderQuickAddCategories('expense');
        const amount = document.getElementById('qa-amount');
        const note = document.getElementById('qa-note');
        if (amount) amount.value = '';
        if (note) note.value = '';
        updateQuickAddPreview();
        modal.classList.remove('hidden');
        requestAnimationFrame(() => {
            modal.classList.remove('opacity-0');
            modal.querySelector('.transform')?.classList.remove('scale-95');
        });
        setTimeout(() => amount?.focus(), 150);
    };

    window.closeQuickAddModal = function () {
        const modal = document.getElementById('quick-add-modal');
        if (!modal) return;
        modal.classList.add('opacity-0');
        modal.querySelector('.transform')?.classList.add('scale-95');
        setTimeout(() => modal.classList.add('hidden'), 200);
        // Trả focus về điểm kích hoạt (a11y 3.6)
        const fabBtn = document.getElementById('quick-add-btn');
        if (fabBtn && document.activeElement === document.body) fabBtn.focus();
    };

    function initQuickAdd() {
        const modal = document.getElementById('quick-add-modal');
        if (!modal) return;

        modal.querySelectorAll('input[name="qa-type"]').forEach(radio => {
            radio.addEventListener('change', () => {
                renderQuickAddCategories(radio.value);
            });
        });
        document.getElementById('qa-amount')?.addEventListener('input', updateQuickAddPreview);
        document.getElementById('qa-cancel-btn')?.addEventListener('click', window.closeQuickAddModal);

        document.getElementById('quick-add-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (isQuickAddSaving) return; // chống double-submit
            const type = modal.querySelector('input[name="qa-type"]:checked').value;
            const amount = Math.round(+document.getElementById('qa-amount').value || 0);
            const category = document.getElementById('qa-category').value || 'Khác';
            const note = document.getElementById('qa-note').value.trim();

            if (amount <= 0) return window.showToast("Vui lòng nhập số tiền lớn hơn 0.", "error");
            if (!window.transactionsCollection) return window.showToast("Chưa kết nối dữ liệu. Vui lòng đợi đồng bộ.", "error");

            isQuickAddSaving = true;
            const saveBtn = document.getElementById('qa-save-btn');
            saveBtn.disabled = true;
            saveBtn.textContent = 'Đang lưu...';
            try {
                const data = {
                    type, amount, category,
                    description: note || (type === 'income' ? 'Thu nhanh' : 'Chi nhanh'),
                    date: window.getTodayVN(),
                    createdAt: new Date().toISOString(),
                    productId: null, quantity: null,
                    customerName: '', customerNote: '',
                    promoId: null, discountAmount: 0,
                    exportZero: false, exportReason: ''
                };
                const ref = await window.transactionsCollection.add(data);
                window.closeQuickAddModal();
                if (typeof window.sendTelegramManualAlert === 'function') window.sendTelegramManualAlert(data);
                if (typeof window.queueTelegramTxAlert === 'function') window.queueTelegramTxAlert('add', data);
                window.showToastUndo(`Đã thêm ${type === 'income' ? 'khoản thu' : 'khoản chi'} ${window.formatCurrency(amount)}`, async () => {
                    try {
                        // An toàn: quick-add không đụng tồn kho → undo = xóa thẳng
                        await window.transactionsCollection.doc(ref.id).delete();
                        window.showToast("Đã hoàn tác giao dịch.");
                    } catch (err) {
                        window.showToast("Không thể hoàn tác: " + err.message, "error");
                    }
                });
                window.renderOverview();
            } catch (err) {
                window.showToast("Lỗi khi lưu: " + err.message, "error");
            } finally {
                isQuickAddSaving = false;
                saveBtn.disabled = false;
                saveBtn.textContent = 'Lưu';
            }
        });
    }

    document.addEventListener('DOMContentLoaded', () => {
        initQuickAdd();
        document.querySelectorAll('#overview-range-pills .report-pill').forEach(btn => {
            btn.addEventListener('click', () => {
                setRange(btn.dataset.ovRange);
                window.renderOverview();
            });
        });
        document.getElementById('ov-view-all-tx')?.addEventListener('click', () => window.switchTab('history'));
        document.getElementById('ov-view-stock')?.addEventListener('click', () => window.switchTab('products'));
    });
})();
