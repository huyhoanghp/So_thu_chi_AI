// --- BACKUP / RESTORE (4.3) ---
// Export JSON versioned (loại secrets) + XLSX nhiều sheet; import có xác nhận thêm/thay/hợp nhất + kiểm schema.

(function () {
    const SCHEMA_VERSION = 1;
    const APP_TAG = 'so-thu-chi-pro-backup';

    const getCategories = () => {
        try { return JSON.parse(localStorage.getItem('user_categories')) || null; } catch { return null; }
    };

    window.buildBackupPayload = function () {
        return {
            app: APP_TAG,
            schemaVersion: SCHEMA_VERSION,
            appVersion: window.APP_VERSION || '',
            appBuild: window.APP_BUILD || '',
            exportedAt: new Date().toISOString(),
            meta: {
                transactions: (window.transactions || []).length,
                products: (window.products || []).length,
                plans: (window.plans || []).length,
                promotions: (window.promotions || []).length
            },
            // KHÔNG chứa secrets: Gemini key, Telegram token, chat history
            data: {
                transactions: window.transactions || [],
                products: window.products || [],
                plans: window.plans || [],
                promotions: window.promotions || []
            },
            settings: {
                userCategories: getCategories()
            }
        };
    };

    function downloadBlob(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
    }

    window.exportBackupJSON = function () {
        try {
            const payload = window.buildBackupPayload();
            const total = payload.meta.transactions + payload.meta.products + payload.meta.plans + payload.meta.promotions;
            if (total === 0) return window.showToast("Chưa có dữ liệu nào để sao lưu.", "error");
            const d = new Date();
            const pad = n => String(n).padStart(2, '0');
            const fname = `so-thu-chi-backup-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.json`;
            downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }), fname);
            window.showToast(`Đã xuất bản sao lưu (${total} bản ghi) — giữ file ở nơi an toàn!`);
        } catch (err) {
            window.showToast("Lỗi xuất backup: " + err.message, "error");
        }
    };

    window.exportBackupXLSX = function () {
        try {
            if (typeof XLSX === 'undefined') return window.showToast("Thư viện XLSX chưa tải xong.", "error");
            const wb = XLSX.utils.book_new();
            const toAoA = (rows, headers) => [headers, ...rows];
            XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(toAoA(
                (window.transactions || []).map(t => {
                    const d = window.parseDate(t.createdAt || t.date);
                    return [
                        t.id || '', t.type === 'income' ? 'Thu' : 'Chi', t.description || '', t.category || '',
                        Math.round(Number(t.amount) || 0), isNaN(d) ? '' : d.toLocaleString('vi-VN'), t.customerName || '', t.isPos ? 'POS' : ''
                    ];
                }),
                ['ID', 'Loại', 'Nội dung', 'Danh mục', 'Số tiền', 'Thời điểm', 'Khách hàng', 'Nguồn']
            )), 'GiaoDich');
            XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(toAoA(
                (window.products || []).map(p => [p.id || '', p.name || '', Math.round(Number(p.sellingPrice) || 0), Math.round(Number(p.costPrice) || 0), Number(p.stock) || 0]),
                ['ID', 'Tên', 'Giá bán', 'Giá vốn', 'Tồn kho']
            )), 'SanPham');
            XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(toAoA(
                (window.plans || []).map(p => [p.id || '', p.name || p.title || '', Math.round(Number(p.targetAmount) || 0), Math.round(Number(p.currentAmount) || 0)]),
                ['ID', 'Tên', 'Mục tiêu', 'Đã đạt']
            )), 'KeHoach');
            XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(toAoA(
                (window.promotions || []).map(p => [p.id || '', p.name || '', p.description || '']),
                ['ID', 'Tên', 'Mô tả']
            )), 'KhuyenMai');
            const d = new Date();
            const pad = n => String(n).padStart(2, '0');
            XLSX.writeFile(wb, `so-thu-chi-xlsx-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}.xlsx`);
            window.showToast("Đã xuất Excel nhiều sheet!");
        } catch (err) {
            window.showToast("Lỗi xuất Excel: " + err.message, "error");
        }
    };

    // --- IMPORT ---
    function validatePayload(payload) {
        if (!payload || typeof payload !== 'object') return 'File không phải JSON hợp lệ.';
        if (payload.app !== APP_TAG) return 'File không phải bản sao lưu của Sổ Thu Chi.';
        if (payload.schemaVersion !== SCHEMA_VERSION) return `Schema phiên bản ${payload.schemaVersion} không được hỗ trợ (cần ${SCHEMA_VERSION}).`;
        if (!payload.data || typeof payload.data !== 'object') return 'Thiếu phần dữ liệu (data).';
        return null;
    }

    function chunk(arr, size) {
        const out = [];
        for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
        return out;
    }

    async function batchWrite(collectionRef, docs) {
        // Firebase batch tối đa 500 ops — chia chunk 450
        for (const part of chunk(docs, 450)) {
            const batch = window.db.batch();
            part.forEach(({ id, data }) => {
                const ref = id ? collectionRef.doc(id) : collectionRef.doc();
                const { id: _omit, ...clean } = data;
                batch.set(ref, clean);
            });
            await batch.commit();
        }
    }

    async function deleteAll(collectionRef, currentDocs) {
        const ids = (currentDocs || []).map(d => d.id).filter(Boolean);
        for (const part of chunk(ids, 450)) {
            const batch = window.db.batch();
            part.forEach(id => batch.delete(collectionRef.doc(id)));
            await batch.commit();
        }
    }

    const COLLECTION_MAP = {
        transactions: () => window.transactionsCollection,
        products: () => window.productsCollection,
        plans: () => window.plansCollection,
        promotions: () => window.promotionsCollection
    };

    window.executeBackupImport = async function (payload, mode) {
        // mode: 'merge' (hợp nhất theo id) | 'replace' (thay thế toàn bộ)
        const summary = [];
        for (const key of ['transactions', 'products', 'plans', 'promotions']) {
            const incoming = Array.isArray(payload.data[key]) ? payload.data[key] : [];
            const colRef = COLLECTION_MAP[key]();
            if (!colRef) { summary.push(`${key}: bỏ qua (chưa kết nối)`); continue; }
            const current = window[key] || [];
            if (mode === 'replace') {
                await deleteAll(colRef, current);
                await batchWrite(colRef, incoming.map(d => ({ id: d.id, data: d })));
                summary.push(`${key}: thay ${current.length} → ${incoming.length}`);
            } else {
                const existingIds = new Set(current.map(d => d.id).filter(Boolean));
                const toAdd = incoming.filter(d => !d.id || !existingIds.has(d.id));
                await batchWrite(colRef, toAdd.map(d => ({ id: d.id, data: d })));
                summary.push(`${key}: +${toAdd.length} (bỏ qua trùng ${incoming.length - toAdd.length})`);
            }
        }
        // Khôi phục danh mục tùy chỉnh (local, không secret)
        if (payload.settings?.userCategories) {
            localStorage.setItem('user_categories', JSON.stringify(payload.settings.userCategories));
            if (typeof window.renderSettingsCategories === 'function') window.renderSettingsCategories();
        }
        return summary;
    };

    window.importBackupFile = async function (file) {
        try {
            const text = await file.text();
            let payload;
            try { payload = JSON.parse(text); } catch { return window.showToast("File không phải JSON hợp lệ.", "error"); }
            const err = validatePayload(payload);
            if (err) return window.showToast(err, "error");

            const m = payload.meta || {};
            const total = m.transactions + m.products + m.plans + m.promotions;
            if (total === 0) return window.showToast("Bản sao lưu trống — không có gì để nhập.", "error");

            // Modal chọn chế độ nhập (hợp nhất / thay thế / hủy)
            const modal = document.getElementById('import-mode-modal');
            if (!modal) return window.showToast("Modal nhập chưa sẵn sàng.", "error");
            document.getElementById('import-mode-desc').textContent =
                `Bản sao lưu ${payload.exportedAt ? new Date(payload.exportedAt).toLocaleString('vi-VN') : ''}: ` +
                `${m.transactions || 0} giao dịch · ${m.products || 0} sản phẩm · ${m.plans || 0} kế hoạch · ${m.promotions || 0} khuyến mại.`;
            modal.classList.remove('hidden');
            requestAnimationFrame(() => {
                modal.classList.remove('opacity-0');
                modal.querySelector('.transform')?.classList.remove('scale-95');
            });

            const close = () => {
                modal.classList.add('opacity-0');
                modal.querySelector('.transform')?.classList.add('scale-95');
                setTimeout(() => modal.classList.add('hidden'), 200);
            };

            document.getElementById('import-merge-btn').onclick = async () => {
                close();
                try {
                    const s = await window.executeBackupImport(payload, 'merge');
                    window.showToast("Hợp nhất xong: " + s.join(' · '));
                } catch (e) { window.showToast("Lỗi hợp nhất: " + e.message, "error"); }
            };
            document.getElementById('import-replace-btn').onclick = () => {
                // Thay thế phá dữ liệu — xác nhận thêm 1 bước
                close();
                if (typeof window.openConfirmationModal === 'function') {
                    window.openConfirmationModal(
                        'XÓA TOÀN BỘ dữ liệu hiện tại (giao dịch, sản phẩm, kế hoạch, khuyến mại) rồi ghi đè bằng bản sao lưu? Không thể hoàn tác.',
                        async () => {
                            try {
                                const s = await window.executeBackupImport(payload, 'replace');
                                window.showToast("Đã thay thế: " + s.join(' · '));
                            } catch (e) { window.showToast("Lỗi thay thế: " + e.message, "error"); }
                        },
                        'Xóa & Thay thế',
                        'Thay thế toàn bộ?'
                    );
                } else {
                    window.executeBackupImport(payload, 'replace').then(s => window.showToast("Đã thay thế: " + s.join(' · ')));
                }
            };
            document.getElementById('import-cancel-btn').onclick = close;
            document.getElementById('import-mode-backdrop').onclick = close;
            modal.onclick = (e) => { if (e.target === modal) close(); };
        } catch (err) {
            window.showToast("Lỗi đọc file: " + err.message, "error");
        }
    };

    // Wire UI
    document.addEventListener('DOMContentLoaded', () => {
        document.getElementById('export-backup-json-btn')?.addEventListener('click', window.exportBackupJSON);
        document.getElementById('export-backup-xlsx-btn')?.addEventListener('click', window.exportBackupXLSX);
        const fileInput = document.getElementById('import-backup-input');
        document.getElementById('import-backup-btn')?.addEventListener('click', () => fileInput?.click());
        fileInput?.addEventListener('change', () => {
            const f = fileInput.files && fileInput.files[0];
            if (f) window.importBackupFile(f);
            fileInput.value = '';
        });
    });
})();
