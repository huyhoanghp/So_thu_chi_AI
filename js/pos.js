// --- POINT OF SALE (POS) SALES SYSTEM MODULE ---

window.cart = [];

// Render Product List in POS Grid
// Hiệu năng Phase 9: render tối đa 60 card/lần + nút "Hiện thêm" (reset khi đổi từ khóa)
const POS_PAGE_SIZE = 60;
let posRenderLimit = POS_PAGE_SIZE;
let posLastTerm = null;

window.renderPOSProducts = function() {
    const posProductGrid = document.getElementById('pos-product-grid');
    const posEmptyState = document.getElementById('pos-empty-state');
    const searchPosInput = document.getElementById('search-pos-products');
    if (!posProductGrid) return;

    const term = (searchPosInput?.value || '').toLowerCase().trim();
    if (term !== posLastTerm) {
        posLastTerm = term;
        posRenderLimit = POS_PAGE_SIZE;
    }
    const source = window.products.filter(p => {
        if (!term) return true;
        return p.name.toLowerCase().includes(term);
    });

    posProductGrid.innerHTML = '';
    const frag = document.createDocumentFragment();
    if (posEmptyState) {
        posEmptyState.style.display = source.length === 0 ? 'block' : 'none';
    }

    const visible = source.slice(0, posRenderLimit);
    visible.forEach(product => {
        const div = document.createElement('div');
        div.className = 'product-card bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800/80 p-2.5 sm:p-4 rounded-2xl shadow-sm flex flex-col justify-between hover:shadow-md transition duration-200 active:scale-95';
        div.dataset.productId = product.id;
        
        const isOutOfStock = product.stock <= 0;
        const stockColor = product.stock > 10 ? 'text-emerald-600 dark:text-emerald-500' : (product.stock > 0 ? 'text-amber-500' : 'text-rose-600 dark:text-rose-500');
        
        const imageHtml = product.image 
            ? `<img src="${product.image}" class="w-full h-full object-cover">`
            : `<svg xmlns="http://www.w3.org/2000/svg" class="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>`;

        div.innerHTML = `
            <div>
                <div class="relative h-20 sm:h-28 w-full bg-slate-100 dark:bg-slate-800 rounded-xl mb-2 sm:mb-3 flex items-center justify-center text-slate-400 overflow-hidden">
                    ${imageHtml}
                    <!-- Badge count (+X) -->
                    <div class="pos-badge absolute top-2 right-2 bg-brand-600 text-white text-[11px] font-extrabold w-6 h-6 rounded-full flex items-center justify-center shadow-md opacity-0 transition-all duration-200 transform scale-75"></div>
                </div>
                <h4 class="font-bold text-slate-800 dark:text-slate-200 text-[13px] sm:text-sm leading-snug line-clamp-2">${window.esc(product.name)}</h4>
                <p class="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 sm:mt-1">Tồn: <span class="${stockColor} font-semibold">${isOutOfStock ? 'Hết' : product.stock}</span></p>
            </div>
            <div class="mt-2 sm:mt-4 flex items-center justify-between gap-1.5 sm:gap-2">
                <span class="text-emerald-600 dark:text-emerald-400 font-extrabold text-sm sm:text-base">${window.formatCurrency(product.sellingPrice)}</span>
                <button class="bg-brand-600 hover:bg-brand-700 text-white font-bold p-2 rounded-xl transition flex items-center justify-center shadow-sm disabled:opacity-50" ${isOutOfStock ? 'disabled' : ''} title="Thêm vào giỏ" aria-label="Thêm ${window.esc(product.name)} vào giỏ">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4.5 w-4.5" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clip-rule="evenodd" /></svg>
                </button>
            </div>
        `;

        if (isOutOfStock) {
            div.classList.add('opacity-50', 'cursor-not-allowed');
            div.addEventListener('click', (e) => {
                window.showToast("Sản phẩm này đã hết hàng!", "error");
            });
        } else {
            div.classList.add('cursor-pointer');
            div.addEventListener('click', () => {
                window.addProductToCart(product);
            });
        }

        frag.appendChild(div);
    });

    // Nút "Hiện thêm" khi còn sản phẩm chưa render (Phase 9)
    const oldMore = document.getElementById('pos-load-more');
    if (oldMore) oldMore.remove();
    if (source.length > visible.length) {
        const more = document.createElement('button');
        more.id = 'pos-load-more';
        more.className = 'col-span-full py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 text-brand-600 dark:text-brand-400 font-bold text-sm transition hover:bg-slate-200 dark:hover:bg-slate-700';
        more.textContent = `Hiện thêm ${Math.min(POS_PAGE_SIZE, source.length - visible.length)} sản phẩm (còn ${source.length - visible.length})`;
        more.addEventListener('click', () => {
            posRenderLimit += POS_PAGE_SIZE;
            window.renderPOSProducts();
        });
        frag.appendChild(more);
    }

    posProductGrid.appendChild(frag);

    if (window.updatePOSProductBadges) window.updatePOSProductBadges();
};

window.updatePOSProductBadges = function() {
    const cards = document.querySelectorAll('#pos-product-grid .product-card');
    cards.forEach(card => {
        const pId = card.dataset.productId;
        const cartItem = window.cart.find(item => item.product.id === pId);
        const badge = card.querySelector('.pos-badge');
        if (!badge) return;
        
        if (cartItem && cartItem.quantity > 0) {
            badge.textContent = `+${cartItem.quantity}`;
            badge.classList.remove('opacity-0', 'scale-75');
            badge.classList.add('opacity-100', 'scale-100');
        } else {
            badge.textContent = '';
            badge.classList.remove('opacity-100', 'scale-100');
            badge.classList.add('opacity-0', 'scale-75');
        }
    });
};

// Add product to cart
window.addProductToCart = function(product) {
    const existing = window.cart.find(item => item.product.id === product.id);
    if (existing) {
        if (existing.quantity >= product.stock) {
            window.showToast(`Chỉ có ${product.stock} sản phẩm trong kho.`, "error");
            return;
        }
        existing.quantity += 1;
    } else {
        window.cart.push({ product, quantity: 1 });
    }
    window.renderCart();
};

// Update cart quantity
window.updateCartQuantity = function(productId, delta) {
    const item = window.cart.find(i => i.product.id === productId);
    if (!item) return;

    item.quantity += delta;
    if (item.quantity > item.product.stock && delta > 0) {
        window.showToast(`Chỉ có ${item.product.stock} sản phẩm trong kho.`, "error");
        item.quantity = item.product.stock;
    }

    if (item.quantity <= 0) {
        window.removeFromCart(productId);
    } else {
        window.renderCart();
    }
};

// Remove from cart
window.removeFromCart = function(productId) {
    window.cart = window.cart.filter(item => item.product.id !== productId);
    window.renderCart();
};

// Clear cart
window.clearCart = function() {
    window.cart = [];
    const customerNameInput = document.getElementById('pos-customer-name');
    const customerNoteInput = document.getElementById('pos-customer-note');
    if (customerNameInput) customerNameInput.value = '';
    if (customerNoteInput) customerNoteInput.value = '';
    window.renderCart();
};

// Calculate Cart totals with automatic promotions
window.calculateCart = function() {
    let subtotal = 0;
    let totalDiscount = 0;
    const now = new Date();

    const items = window.cart.map(item => {
        const itemSubtotal = item.product.sellingPrice * item.quantity;
        subtotal += itemSubtotal;

        // Auto check promotions using best match
        const best = window.getBestPromotion
            ? window.getBestPromotion(item.product, item.quantity, now)
            : { promoId: null, discountAmount: 0 };

        const itemDiscount = best.discountAmount;
        const appliedPromoId = best.promoId;

        totalDiscount += itemDiscount;

        return {
            ...item,
            subtotal: itemSubtotal,
            discount: itemDiscount,
            total: Math.max(0, itemSubtotal - itemDiscount),
            promoId: appliedPromoId
        };
    });

    const total = Math.max(0, subtotal - totalDiscount);
    return { items, subtotal, totalDiscount, total };
};

// Render Cart HTML
window.renderCart = function() {
    const cartItemsList = document.getElementById('pos-cart-items');
    const posSubtotalEl = document.getElementById('pos-subtotal');
    const posDiscountEl = document.getElementById('pos-discount');
    const posTotalEl = document.getElementById('pos-total');
    const checkoutBtn = document.getElementById('pos-checkout-btn');

    if (!cartItemsList) return;

    cartItemsList.innerHTML = '';
    const calc = window.calculateCart();

    // Mini bar giỏ hàng trên mobile (3f + 6d/6f) — hiện khi có món, ở MỌI tab (nhắc giỏ chờ;
    // click ở tab khác tự quay về POS). Nằm ngoài fab-container; z-index dưới FAB nên không
    // chặn nút "+". Khi không ở tab POS: thu hẹp phải chừa chỗ cho FAB (pos-cartbar-narrow).
    const cartbar = document.getElementById('pos-cartbar');
    if (cartbar) {
        if (calc.items.length > 0) {
            document.getElementById('pos-cartbar-count').textContent = `${calc.items.reduce((s, i) => s + i.quantity, 0)} món`;
            document.getElementById('pos-cartbar-total').textContent = window.formatCurrency(calc.total);
            const inPos = document.getElementById('content-pos') && !document.getElementById('content-pos').classList.contains('hidden');
            cartbar.classList.toggle('pos-cartbar-narrow', !inPos);
            cartbar.classList.remove('hidden');
        } else {
            cartbar.classList.add('hidden');
        }
    }

    if (calc.items.length === 0) {
        cartItemsList.innerHTML = '<li class="text-center py-8 text-slate-400 text-xs">Giỏ hàng trống</li>';
        if (checkoutBtn) checkoutBtn.disabled = true;
    } else {
        if (checkoutBtn) checkoutBtn.disabled = false;
        
        calc.items.forEach(item => {
            const li = document.createElement('li');
            li.className = 'py-3 border-b border-gray-200 dark:border-slate-800/80 flex items-center justify-between gap-3';
            
            const promoBadge = item.promoId ? '<span class="inline-block text-[9px] font-bold bg-brand-500/10 text-brand-600 dark:text-brand-400 px-1.5 py-0.5 rounded-md">KM</span>' : '';
            
            li.innerHTML = `
                <div class="flex-grow min-w-0">
                    <h5 class="font-semibold text-sm text-slate-800 dark:text-slate-200 truncate flex items-center gap-1.5">
                        ${window.esc(item.product.name)}
                        ${promoBadge}
                    </h5>
                    <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        ${window.formatCurrency(item.product.sellingPrice)}
                        ${item.discount > 0 ? `<span class="line-through text-slate-400 ml-1.5">${window.formatCurrency(item.subtotal)}</span>` : ''}
                    </p>
                </div>
                <div class="flex items-center gap-2.5">
                    <div class="flex items-center border border-gray-200 dark:border-slate-700 rounded-xl overflow-hidden bg-slate-50 dark:bg-slate-800/60">
                        <button class="px-2 py-1 text-slate-650 hover:bg-gray-200 dark:hover:bg-slate-800 transition" data-action="minus">-</button>
                        <span class="px-2.5 text-xs font-bold text-slate-800 dark:text-slate-200">${item.quantity}</span>
                        <button class="px-2 py-1 text-slate-650 hover:bg-gray-200 dark:hover:bg-slate-800 transition" data-action="plus">+</button>
                    </div>
                    <button class="text-rose-500 hover:bg-rose-500/10 p-1.5 rounded-xl transition" data-action="remove">
                        ✕
                    </button>
                </div>
            `;

            li.querySelector('[data-action="minus"]').addEventListener('click', () => window.updateCartQuantity(item.product.id, -1));
            li.querySelector('[data-action="plus"]').addEventListener('click', () => window.updateCartQuantity(item.product.id, 1));
            li.querySelector('[data-action="remove"]').addEventListener('click', () => window.removeFromCart(item.product.id));

            cartItemsList.appendChild(li);
        });
    }

    if (posSubtotalEl) posSubtotalEl.textContent = window.formatCurrency(calc.subtotal);
    if (posDiscountEl) posDiscountEl.textContent = window.formatCurrency(calc.totalDiscount);
    if (posTotalEl) posTotalEl.textContent = window.formatCurrency(calc.total);
    if (window.updatePOSProductBadges) window.updatePOSProductBadges();
};

// Checkout Giỏ Hàng
window._posPendingCheckoutKey = null;

// Sanitize dữ liệu trước khi ghi Firestore: loại mọi object không plain
// (fix lỗi "Expected type ... but it was: a custom object" khi có giá trị lạ từ promotion/product)
window.sanitizeForFirestore = function (obj) {
    return JSON.parse(JSON.stringify(obj));
};

window.checkoutCart = async function() {
    if (window.cart.length === 0) return;

    const calc = window.calculateCart();
    const customerNameInput = document.getElementById('pos-customer-name');
    const customerNoteInput = document.getElementById('pos-customer-note');

    const customerName = customerNameInput?.value.trim() || '';
    const customerNote = customerNoteInput?.value.trim() || '';

    // Description contains summary of items sold
    const itemDescriptions = calc.items.map(i => `${i.quantity}x ${i.product.name}`).join(', ');
    const description = `Bán hàng (POS): ${itemDescriptions}`;

    const checkoutBtn = document.getElementById('pos-checkout-btn');

    const executeCheckout = async (allowOversell) => {
        if (checkoutBtn) { checkoutBtn.disabled = true; }

        // Idempotency: retry cùng một ý định thanh toán dùng chung key
        // → giao dịch thật sự đã ghi ở lần trước sẽ bị phát hiện, không tính tiền 2 lần
        let checkoutKey = window._posPendingCheckoutKey;
        if (!checkoutKey) {
            checkoutKey = 'pos_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
            window._posPendingCheckoutKey = checkoutKey;
        }

        // OFFLINE: Firestore runTransaction không hoạt động khi mất mạng — ghi trực tiếp
        // qua persistence queue (tự đồng bộ + flush khi có mạng lại). Không kiểm trùng/kho
        // real-time được: chấp nhận rủi ro thấp để người bán vẫn bán được khi wifi chập chờn.
        if (!navigator.onLine) {
            try {
                const todayStr = window.getTodayVN();
                const nowIso = new Date().toISOString();
                const items = calc.items.map(item => {
                    const isVirtual = item.product.id && String(item.product.id).startsWith('quick_');
                    if (!isVirtual) {
                        // FieldValue.increment: nhiều đơn chờ đồng bộ cùng sản phẩm vẫn trừ đúng cộng dồn
                        window.productsCollection.doc(item.product.id).update({
                            stock: firebase.firestore.FieldValue.increment(-item.quantity)
                        }).catch(() => {});
                    }
                    return {
                        productId: item.product.id,
                        productName: item.product.name,
                        quantity: item.quantity,
                        price: item.product.sellingPrice,
                        costPrice: item.product.costPrice || 0,
                        discount: item.discount,
                        total: item.total,
                        promoId: item.promoId || null
                    };
                });
                const txData = {
                    type: 'income',
                    category: 'Bán hàng',
                    description: description,
                    amount: calc.total,
                    discountAmount: calc.totalDiscount,
                    date: todayStr,
                    createdAt: nowIso,
                    customerName: customerName,
                    customerNote: customerNote,
                    isPos: true,
                    checkoutKey: checkoutKey,
                    items: items,
                    savedOffline: true
                };
                await window.transactionsCollection.doc(checkoutKey).set(window.sanitizeForFirestore(txData));
                window._posPendingCheckoutKey = null;
                window.showToast("Đã lưu trên máy (mất mạng) — sẽ tự đồng bộ khi có mạng!");
                window.showReceipt(txData, calc.items);
                if (typeof window.queueTelegramTxAlert === 'function') {
                    window.queueTelegramTxAlert('add', { description, amount: calc.total, discountAmount: calc.totalDiscount, date: todayStr, createdAt: nowIso, isPos: true });
                }
                window.clearCart();
            } catch (err) {
                window.showToast(`Lỗi lưu offline: ${err.message} — dữ liệu vẫn giữ nguyên để thử lại.`, "error");
            } finally {
                if (checkoutBtn) { checkoutBtn.disabled = false; }
            }
            return;
        }

        try {
            const todayStr = window.getTodayVN();
            const nowIso = new Date().toISOString();
            // Dùng checkoutKey làm DOCUMENT ID — idempotent tự nhiên (ghi 2 lần = 1 doc)
            const txRef = window.transactionsCollection.doc(checkoutKey);

            // Snapshot tồn kho mỗi item để ghi vào giao dịch (lịch sử không đổi khi sửa SP)
            const items = calc.items.map(item => ({
                productId: item.product.id,
                productName: item.product.name,
                quantity: item.quantity,
                price: item.product.sellingPrice,
                costPrice: item.product.costPrice || 0,
                discount: item.discount,
                total: item.total,
                promoId: item.promoId || null
            }));

            // Trừ kho bằng FieldValue.increment (server-side atomic) — KHÔNG đọc kho trong
            // transaction nữa: bán nhiều sản phẩm trước đây phải N lần round-trip đọc kho
            // → mạng chậm dễ chết deadline. Giờ transaction chỉ: 1 read (check trùng) + N write.
            const stockUpdates = calc.items
                .filter(item => !(item.product.id && String(item.product.id).startsWith('quick_')))
                .map(item => ({
                    ref: window.productsCollection.doc(item.product.id),
                    delta: -item.quantity
                }));

            const commitTx = () => window.db.runTransaction(async (t) => {
                // Check trùng bằng get DOCUMENT (Transaction.get với QUERY bị lỗi
                // "Expected type 'Vd', but it was: a custom Pd object" trên SDK compat 9.22.2 — đã kiểm chứng)
                const dupDoc = await t.get(txRef);
                if (dupDoc.exists) {
                    const err = new Error('ALREADY_COMMITTED');
                    err.code = 'ALREADY_COMMITTED';
                    throw err;
                }
                const txData = window.sanitizeForFirestore({
                    type: 'income',
                    category: 'Bán hàng',
                    description: description,
                    amount: calc.total,
                    discountAmount: calc.totalDiscount,
                    date: todayStr,
                    createdAt: nowIso,
                    customerName: customerName,
                    customerNote: customerNote,
                    isPos: true,
                    checkoutKey: checkoutKey,
                    items: items
                });
                t.set(txRef, txData);
                stockUpdates.forEach(su => {
                    t.update(su.ref, { stock: firebase.firestore.FieldValue.increment(su.delta) });
                });
                return txData;
            });

            // Retry tự động 3 lần cho lỗi mạng/deadline (đơn nhiều món qua mạng chậm)
            let txData = null, lastErr = null;
            for (let attempt = 1; attempt <= 3; attempt++) {
                try {
                    txData = await commitTx();
                    lastErr = null;
                    break;
                } catch (e) {
                    lastErr = e;
                    if (e.code === 'ALREADY_COMMITTED') break;
                    if (attempt < 3) await new Promise(r => setTimeout(r, 600 * attempt));
                }
            }

            if (lastErr) throw lastErr;

            window._posPendingCheckoutKey = null;
            window.showToast("Thanh toán thành công!");
            window.showReceipt({ description, amount: calc.total, discountAmount: calc.totalDiscount, date: todayStr, createdAt: nowIso, customerName, customerNote }, calc.items);
            if (typeof window.sendTelegramPOSAlert === 'function') {
                window.sendTelegramPOSAlert({ description, amount: calc.total, discountAmount: calc.totalDiscount, date: todayStr, createdAt: nowIso, customerName, customerNote, items: calc.items.map(i => ({ productName: i.product.name, quantity: i.quantity, total: i.total })) });
            }
            if (typeof window.queueTelegramTxAlert === 'function') {
                window.queueTelegramTxAlert('add', { description, amount: calc.total, discountAmount: calc.totalDiscount, date: todayStr, createdAt: nowIso, isPos: true });
            }
            window.clearCart();
        } catch (err) {
            if (err.code === 'ALREADY_COMMITTED') {
                window._posPendingCheckoutKey = null;
                window.showToast("Đơn này đã được ghi nhận trước đó — không tính tiền trùng.", "error");
                window.clearCart();
            } else if (err.code === 'INSUFFICIENT_STOCK') {
                window._posPendingCheckoutKey = null;
                window.showToast(err.message + " Vui lòng kiểm tra lại tồn kho.", "error");
            } else {
                // Giữ pendingCheckoutKey để retry sau không bị tính 2 lần (doc id idempotent)
                const netErr = /transaction|network|unavailable|deadline|offline|failed to|interrupted/i.test(err.message || '');
                window.showToast(netErr
                    ? "Không ghi được sau 3 lần thử — kiểm tra mạng rồi bấm Thanh toán lại (không sợ tính trùng)."
                    : `Lỗi thanh toán: ${err.message}`, "error");
            }
        } finally {
            if (checkoutBtn) { checkoutBtn.disabled = false; }
        }
    };

    // Check stock issues (theo snapshot client — xác nhận chủ động của người bán)
    const stockIssues = calc.items.filter(i => i.quantity > i.product.stock);
    if (stockIssues.length > 0) {
        const issueNames = stockIssues.map(i => i.product.name).join(', ');
        window.openConfirmationModal(
            `Sản phẩm: ${issueNames} có số lượng bán vượt quá tồn kho. Bạn có chắc muốn tiếp tục không?`,
            () => executeCheckout(true),
            "Vẫn bán"
        );
    } else {
        await executeCheckout(false);
    }
};

// Render invoice print layout
window.showReceipt = function(tx, items) {
    const receiptModal = document.getElementById('receipt-modal');
    const receiptBody = document.getElementById('receipt-body');
    if (!receiptModal || !receiptBody) return;

    let itemsHtml = '';
    let totalDiscount = tx.discountAmount || 0;
    let subtotal = tx.amount + totalDiscount;

    items.forEach(item => {
        itemsHtml += `
            <div class="flex justify-between text-xs py-1 border-b border-dashed border-slate-200 dark:border-slate-800">
                <span class="font-medium">${item.product.name} (x${item.quantity})</span>
                <span>${window.formatCurrency(item.total)}</span>
            </div>
        `;
    });

    receiptBody.innerHTML = `
        <div class="text-center mb-4">
            <h3 class="font-bold text-lg text-slate-800 dark:text-slate-200">HÓA ĐƠN BÁN LẺ</h3>
            <p class="text-[10px] text-slate-400 mt-0.5">Ngày: ${window.formatDisplayDateTime(tx.createdAt, tx.date)}</p>
        </div>
        <div class="space-y-1.5 text-xs mb-4 text-slate-650 dark:text-slate-400">
            ${tx.customerName ? `<p><strong>Khách hàng:</strong> ${window.esc(tx.customerName)}</p>` : ''}
            ${tx.customerNote ? `<p><strong>Ghi chú:</strong> ${window.esc(tx.customerNote)}</p>` : ''}
        </div>
        <div class="border-t border-b border-slate-300 dark:border-slate-700 py-2 mb-4 space-y-1">
            <div class="flex justify-between text-xs font-bold mb-1">
                <span>Tên món</span>
                <span>Thành tiền</span>
            </div>
            ${itemsHtml}
        </div>
        <div class="space-y-1.5 text-xs mb-4">
            <div class="flex justify-between text-slate-650 dark:text-slate-400">
                <span>Tạm tính:</span>
                <span>${window.formatCurrency(subtotal)}</span>
            </div>
            ${totalDiscount > 0 ? `
            <div class="flex justify-between text-rose-500">
                <span>Giảm giá khuyến mại:</span>
                <span>-${window.formatCurrency(totalDiscount)}</span>
            </div>` : ''}
            <div class="flex justify-between text-base font-extrabold text-slate-800 dark:text-slate-200 border-t border-dashed border-slate-200 dark:border-slate-800 pt-2">
                <span>TỔNG CỘNG:</span>
                <span>${window.formatCurrency(tx.amount)}</span>
            </div>
        </div>
        <div class="text-center mt-6">
            <p class="text-[11px] font-bold text-brand-600 dark:text-brand-400">CẢM ƠN QUÝ KHÁCH & HẸN GẶP LẠI!</p>
        </div>
    `;

    receiptModal.classList.remove('hidden');
    setTimeout(() => receiptModal.classList.remove('opacity-0'), 10);
};

// Close receipt
window.closeReceiptModal = function() {
    const receiptModal = document.getElementById('receipt-modal');
    if (!receiptModal) return;
    receiptModal.classList.add('opacity-0');
    setTimeout(() => receiptModal.classList.add('hidden'), 300);
};

// Print Invoice
window.printReceipt = function() {
    window.print();
};

// --- POS QUICK ADD (BÁN NHANH) FUNCTIONS ---
window.openQuickAddPOSModal = function() {
    const modal = document.getElementById('quick-add-pos-modal');
    const form = document.getElementById('quick-add-pos-form');
    if (!modal || !form) return;
    form.reset();
    document.getElementById('quick-pos-qty').value = 1;
    modal.classList.remove('hidden');
    setTimeout(() => modal.classList.remove('opacity-0'), 10);
};

window.closeQuickAddPOSModal = function() {
    const modal = document.getElementById('quick-add-pos-modal');
    if (!modal) return;
    modal.classList.add('opacity-0');
    setTimeout(() => modal.classList.add('hidden'), 300);
};

window.handleQuickAddPOSSubmit = function(e) {
    e.preventDefault();
    const name = document.getElementById('quick-pos-name').value.trim();
    const price = Math.round(+document.getElementById('quick-pos-price').value || 0);
    const qty = Math.round(+document.getElementById('quick-pos-qty').value || 0);

    if (!name || price <= 0) {
        return window.showToast("Vui lòng nhập tên và giá bán hợp lệ.", "error");
    }
    if (!Number.isFinite(qty) || qty <= 0) {
        return window.showToast("Số lượng phải là số nguyên dương.", "error");
    }

    const virtualProduct = {
        id: 'quick_' + Date.now(),
        name: name,
        sellingPrice: price,
        costPrice: 0,
        stock: 99999,
        isVirtual: true
    };

    const existing = window.cart.find(item => item.product.isVirtual && item.product.name === name && item.product.sellingPrice === price);
    if (existing) {
        existing.quantity += qty;
    } else {
        window.cart.push({ product: virtualProduct, quantity: qty });
    }

    window.renderCart();
    window.closeQuickAddPOSModal();
    window.showToast("Đã thêm món vào giỏ hàng.");
};

document.addEventListener('DOMContentLoaded', () => {
    const searchPosInput = document.getElementById('search-pos-products');
    const clearCartBtn = document.getElementById('pos-clear-btn');
    const checkoutBtn = document.getElementById('pos-checkout-btn');
    const receiptCloseBtn = document.getElementById('receipt-close-btn');
    const receiptPrintBtn = document.getElementById('receipt-print-btn');
    const quickAddPOSBtn = document.getElementById('pos-quick-add-btn');
    const quickAddPOSForm = document.getElementById('quick-add-pos-form');

    searchPosInput?.addEventListener('input', window.debounce(() => window.renderPOSProducts(), 300));
    document.getElementById('pos-cartbar')?.addEventListener('click', () => {
        const panel = document.getElementById('pos-cart-panel');
        if (!panel) return;
        // Cartbar có thể hiện khi đang ở tab khác (nhắc giỏ chờ thanh toán) — quay lại POS trước rồi mới cuộn tới giỏ
        if (panel.offsetParent === null) {
            if (typeof window.switchTab === 'function') window.switchTab('pos');
            setTimeout(() => panel.scrollIntoView({ behavior: 'smooth', block: 'start' }), 250);
        } else {
            panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    });
    clearCartBtn?.addEventListener('click', window.clearCart);
    checkoutBtn?.addEventListener('click', window.checkoutCart);
    receiptCloseBtn?.addEventListener('click', window.closeReceiptModal);
    receiptPrintBtn?.addEventListener('click', window.printReceipt);
    
    quickAddPOSBtn?.addEventListener('click', window.openQuickAddPOSModal);
    quickAddPOSForm?.addEventListener('submit', window.handleQuickAddPOSSubmit);
    quickAddPOSForm?.querySelectorAll('.cancel-btn').forEach(btn => {
        btn.addEventListener('click', window.closeQuickAddPOSModal);
    });
});

