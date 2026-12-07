/**
 * NKhoi Shop — Admin Panel Revamp Module (Modern SaaS Dashboard Engine)
 * High-performance, modular Vanilla JS controller for all 18 admin views.
 */
(() => {
  'use strict';

  const $ = s => document.querySelector(s);
  const $$ = s => document.querySelectorAll(s);
  window.$ = $;
  window.$$ = $$;

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  const money = n => Number(n || 0).toLocaleString('vi-VN') + 'đ';
  const moneyVnd = n => Number(n || 0).toLocaleString('vi-VN') + ' VND';

  const formatBuffRate = (rate, rateType) => {
    const r = Number(rate || 0);
    if (rateType === 'per_1000' || rateType === 'per_thousand') {
      return money(Math.round(r)) + ' / 1.000 lượt';
    }
    if (r < 0.01) {
      return r.toFixed(4).replace(/\.?0+$/, '') + 'đ / lượt';
    }
    if (r < 1) {
      return r.toFixed(3).replace(/\.?0+$/, '') + 'đ / lượt';
    }
    if (r < 100) {
      return r.toFixed(2).replace(/\.?0+$/, '') + 'đ / lượt';
    }
    return money(Math.round(r)) + ' / lượt';
  };

  const toast = (msg, type = 'info') => {
    if (window.NKhoi && typeof window.NKhoi.toast === 'function') {
      window.NKhoi.toast(msg, type);
    } else if (typeof window.toast === 'function') {
      window.toast(msg, type);
    } else {
      alert(msg);
    }
  };

  const copyText = async (text, label = 'nội dung') => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      toast(`Đã sao chép ${label}!`, 'success');
      return true;
    } catch {
      prompt(`Sao chép ${label}:`, text);
      return false;
    }
  };

  const api = async (url, options = {}) => {
    if (window.NKhoi && typeof window.NKhoi.api === 'function') {
      return window.NKhoi.api(url, options);
    }
    const opts = { ...options };
    if (opts.body && typeof opts.body === 'object' && !(opts.body instanceof FormData)) {
      opts.body = JSON.stringify(opts.body);
    }
    const headers = { ...(opts.headers || {}) };
    if (!(opts.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    const res = await fetch(url, {
      credentials: 'same-origin',
      headers,
      ...opts
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Có lỗi xảy ra.');
    return data;
  };

  const getCurrentUser = () => {
    if (window.NKhoi && typeof window.NKhoi.getCurrentUser === 'function') {
      return window.NKhoi.getCurrentUser();
    }
    return window.currentUser || null;
  };

  const openModal = (html, extraClass = '') => {
    if (window.NKhoi && typeof window.NKhoi.openModal === 'function') {
      window.NKhoi.openModal(html, extraClass);
    } else if (typeof window.openModal === 'function') {
      window.openModal(html, extraClass);
    }
  };

  const closeModal = () => {
    if (window.NKhoi && typeof window.NKhoi.closeModal === 'function') {
      window.NKhoi.closeModal();
    } else if (typeof window.closeModal === 'function') {
      window.closeModal();
    }
  };

  // State cache
  const AdminState = {
    currentTab: 'summary',
    summaryData: null,
    productsCache: [],
    ordersCache: [],
    usersCache: [],
    topupsCache: [],
    thapcamServicesCache: [],
    thapcamOrdersCache: [],
    productFilter: { cat: 'all', search: '', stock: 'all' },
    orderFilter: { search: '', status: 'all' },
    userFilter: { search: '', role: 'all' },
    topupFilter: { status: 'all', search: '' },
    leaderboardState: { period: 'all', tab: 'depositors', search: '' }
  };

  /**
   * Main Router & View Switcher
   */
  async function showAdminDashboard(tab = 'summary') {
    const user = getCurrentUser();
    if (!user || !['admin', 'shop_admin'].includes(user.role)) {
      toast('Bạn không có quyền quản trị.', 'error');
      if (window.showStorefrontView) window.showStorefrontView();
      return;
    }

    AdminState.currentTab = tab;
    window._isAdminFullView = true;
    window._isCustDashFullView = false;

    $('#storefrontView')?.classList.add('hidden');
    $('#customerDashboardView')?.classList.add('hidden');
    $('#settingsPageView')?.classList.add('hidden');
    const ad = $('#adminDashboardView');
    if (ad) {
      ad.classList.remove('hidden');
      ad.classList.remove('view-fade-slide-in');
      void ad.offsetWidth;
      ad.classList.add('view-fade-slide-in');
    }

    // Active state in sidebar
    $$('#adminFullNav [data-admin-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.adminTab === tab);
    });

    // Close mobile drawer if open
    closeMobileSidebar();
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const target = $('#adminFullViewport');
    if (!target) return;

    // Refresh Sidebar Badges
    refreshPendingBadges();

    // Render tab view
    try {
      switch (tab) {
        case 'summary':
          await renderSummaryView(target);
          break;
        case 'leaderboard':
          await renderLeaderboardView(target);
          break;
        case 'products':
          await renderProductsView(target);
          break;
        case 'orders':
          await renderOrdersView(target);
          break;
        case 'topups':
          await renderTopupsView(target);
          break;
        case 'card':
          await renderCardView(target);
          break;
        case 'bank':
          await renderBankView(target);
          break;
        case 'users':
          await renderUsersView(target);
          break;
        case 'child-panels':
          await renderChildPanelsView(target);
          break;
        case 'affiliate':
          await renderAffiliateView(target);
          break;
        case 'vouchers':
          await renderVouchersView(target);
          break;
        case 'subso1':
          await renderSubso1View(target);
          break;
        case 'hupsms':
          await renderHupSMSView(target);
          break;
        case 'ai-services':
          await renderAIServicesView(target);
          break;
        case 'tele-broadcast':
          await renderTeleBroadcastView(target);
          break;
        case 'branding':
          await renderBrandingView(target);
          break;
        case 'settings':
          await renderSettingsView(target);
          break;
        default:
          await renderSummaryView(target);
      }
    } catch (err) {
      target.innerHTML = `
        <div class="admin-box" style="text-align:center;padding:40px">
          <div style="font-size:36px;margin-bottom:10px">⚠️</div>
          <h3 style="color:var(--red);margin-bottom:8px">Có lỗi khi tải dữ liệu</h3>
          <p style="color:var(--text-muted);font-size:13px">${esc(err.message)}</p>
          <button type="button" class="btn btn-primary btn-sm" onclick="window.AdminModule.show('${esc(tab)}')">Thử lại</button>
        </div>
      `;
    }
  }

  /**
   * Pending Badges on Sidebar
   */
  async function refreshPendingBadges() {
    try {
      const summary = await api('/api/admin/summary');
      AdminState.summaryData = summary;
      const topupBadge = $('#adminSidebarTopupBadge');
      if (topupBadge) {
        if (summary.pendingTopups > 0) {
          topupBadge.textContent = summary.pendingTopups;
          topupBadge.classList.remove('hidden');
        } else {
          topupBadge.classList.add('hidden');
        }
      }
    } catch (e) {}
  }

  function closeMobileSidebar() {
    const sb = $('#adminFullSidebar');
    const bd = $('#adminSidebarBackdrop');
    if (sb) sb.classList.remove('mobile-open');
    if (bd) bd.classList.add('hidden');
  }

  function toggleMobileSidebar() {
    const sb = $('#adminFullSidebar');
    let bd = $('#adminSidebarBackdrop');
    if (!bd) {
      bd = document.createElement('div');
      bd.id = 'adminSidebarBackdrop';
      bd.className = 'admin-sidebar-backdrop hidden';
      bd.onclick = closeMobileSidebar;
      document.body.appendChild(bd);
    }
    const isOpen = sb?.classList.toggle('mobile-open');
    bd.classList.toggle('hidden', !isOpen);
  }

  /**
   * =========================================================================
   * VIEW 1: SUMMARY / DASHBOARD 2.0
   * =========================================================================
   */
  async function renderSummaryView(target) {
    target.innerHTML = '<div class="loading" style="padding:40px;text-align:center">Đang tải số liệu tổng quan quản trị…</div>';
    const [summary, orders] = await Promise.all([
      api('/api/admin/summary'),
      api('/api/admin/orders').catch(() => [])
    ]);

    AdminState.summaryData = summary;
    AdminState.ordersCache = orders;
    const user = getCurrentUser() || { username: 'Admin', role: 'admin' };

    // Calculate revenue metrics
    let totalRevenue = 0;
    let todayRevenue = 0;
    const todayStr = new Date().toISOString().split('T')[0];

    const getOrderTotal = o => (o.total != null ? Number(o.total) : (Number(o.price || 0) * Number(o.quantity || 1)));

    orders.forEach(o => {
      const itemRev = getOrderTotal(o);
      totalRevenue += itemRev;
      if (o.created_at && String(o.created_at).includes(todayStr)) {
        todayRevenue += itemRev;
      }
    });

    target.innerHTML = `
      <div class="admin-dashboard-container">
        <!-- Header Strip -->
        <div class="admin-header-box">
          <div class="admin-header-info">
            <span class="role-pill role-admin">🛡️ TỔNG QUẢN TRỊ NKHOI</span>
            <h2>Chào Mừng Trở Lại, ${esc(user.username)}!</h2>
            <p>Giám sát dòng tiền, đơn hàng, kho số và hoạt động người dùng theo thời gian thực 24/7.</p>
          </div>
          <div class="admin-header-actions">
            <button type="button" class="btn btn-primary btn-sm" onclick="window.AdminModule.openCreateProductModal()">
              <span>➕</span> Thêm Sản Phẩm Mới
            </button>
            <button type="button" class="btn btn-ghost btn-sm" onclick="window.AdminModule.show('topups')">
              <span>💰</span> Duyệt Nạp (${summary.pendingTopups || 0})
            </button>
          </div>
        </div>

        <!-- KPI Grid 2.0 -->
        <div class="admin-kpis-grid" id="adminFullKpisContainer">
          <div class="admin-kpi-card" onclick="window.AdminModule.show('products')">
            <div class="kpi-icon">📦</div>
            <div class="kpi-data">
              <span class="kpi-label">Sản Phẩm Đang Bán</span>
              <b class="kpi-val">${summary.products || 0}</b>
              <span class="kpi-sub">Bấm để quản lý kho</span>
            </div>
          </div>
          <div class="admin-kpi-card" onclick="window.AdminModule.show('orders')">
            <div class="kpi-icon">🛒</div>
            <div class="kpi-data">
              <span class="kpi-label">Tổng Đơn Hàng</span>
              <b class="kpi-val">${summary.orders || 0}</b>
              <span class="kpi-sub">Hôm nay: ${orders.filter(o => o.created_at && String(o.created_at).includes(todayStr)).length} đơn</span>
            </div>
          </div>
          <div class="admin-kpi-card" onclick="window.AdminModule.show('users')">
            <div class="kpi-icon">👥</div>
            <div class="kpi-data">
              <span class="kpi-label">Thành Viên Đăng Ký</span>
              <b class="kpi-val">${summary.users || 0}</b>
              <span class="kpi-sub">Bấm để xem danh sách</span>
            </div>
          </div>
          <div class="admin-kpi-card" onclick="window.AdminModule.show('topups')">
            <div class="kpi-icon" style="color:var(--green)">💰</div>
            <div class="kpi-data">
              <span class="kpi-label">Nạp VietQR Chờ Duyệt</span>
              <b class="kpi-val" style="color:var(--green)">${summary.pendingTopups || 0}</b>
              <span class="kpi-sub">Cần xử lý ngay</span>
            </div>
          </div>
          <div class="admin-kpi-card" onclick="window.AdminModule.show('child-panels')">
            <div class="kpi-icon" style="color:var(--primary)">🌐</div>
            <div class="kpi-data">
              <span class="kpi-label">Web Con Đại Lý</span>
              <b class="kpi-val">${summary.childPanels || 0}</b>
              <span class="kpi-sub">Hệ thống mạng lưới</span>
            </div>
          </div>
        </div>

        <!-- Quick Action Strip -->
        <div class="admin-quick-strip">
          <div class="admin-quick-btn" onclick="window.AdminModule.openCreateProductModal()">
            <div class="quick-icon">📦</div>
            <div>
              <div>Thêm Sản Phẩm</div>
              <small style="color:var(--text-dim);font-weight:400">Tạo mới kho tài khoản</small>
            </div>
          </div>
          <div class="admin-quick-btn" onclick="window.AdminModule.show('topups')">
            <div class="quick-icon">⚡</div>
            <div>
              <div>Duyệt Nạp Nhanh</div>
              <small style="color:var(--text-dim);font-weight:400">Xác nhận giao dịch Napas</small>
            </div>
          </div>
          <div class="admin-quick-btn" onclick="window.AdminModule.show('card')">
            <div class="quick-icon">💳</div>
            <div>
              <div>Đổi Thẻ Cào</div>
              <small style="color:var(--text-dim);font-weight:400">Đối soát gạch thẻ tự động</small>
            </div>
          </div>
          <div class="admin-quick-btn" onclick="window.AdminModule.show('tele-broadcast')">
            <div class="quick-icon">📢</div>
            <div>
              <div>Gửi Tin Telegram</div>
              <small style="color:var(--text-dim);font-weight:400">Broadcast bot thông báo</small>
            </div>
          </div>
        </div>

        <!-- Marquee Ticker Notice Strip (Chữ chạy dưới thanh menu trên cùng trang) -->
        <div class="admin-box" style="margin-top:16px;padding:12px 18px;background:rgba(15,23,42,0.8);border:1px solid rgba(56,189,248,0.3);border-radius:12px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px">
          <div style="display:flex;align-items:center;gap:10px;flex:1;min-width:260px">
            <span style="font-size:20px">📢</span>
            <div>
              <div style="font-size:12px;font-weight:700;color:#38bdf8">Chữ chạy dưới thanh menu trên cùng trang (Marquee Banner):</div>
              <div style="font-size:13px;font-weight:800;color:#f8fafc;margin-top:2px">
                ${summary.shopNotice ? `<span class="rainbow-marquee-text marquee-style-${esc(summary.shopNoticeStyle || 'rainbow')}">${esc(summary.shopNotice)}</span>` : '<span style="color:#94a3b8;font-weight:400">Đang để trống (chữ chạy tắt)</span>'}
              </div>
            </div>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" style="color:#38bdf8;border:1px solid rgba(56,189,248,0.35);font-weight:700;display:inline-flex;align-items:center;gap:6px" onclick="window.AdminModule.show('branding')">
            <span>✏️ Đổi chữ chạy</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:13px;height:13px"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
          </button>
        </div>

        <!-- Revenue Analytics 7-day Line Chart -->
        <div class="admin-box">
          <div class="admin-box-header">
            <div class="admin-box-title">
              <span>📈</span> Biểu Đồ Doanh Thu Bán Hàng (7 Ngày Gần Nhất)
            </div>
            <div style="font-size:13px;color:var(--text-muted)">
              Hôm nay: <b style="color:var(--green)">${money(todayRevenue)}</b> · Tổng tích lũy: <b style="color:var(--primary)">${money(totalRevenue)}</b>
            </div>
          </div>
          <div style="height:220px;position:relative;width:100%">
            <canvas id="adminFullRevenueCanvas" style="width:100%;height:100%;display:block"></canvas>
          </div>
        </div>

        <!-- Recent Orders Table Preview -->
        <div class="admin-box">
          <div class="admin-box-header">
            <div class="admin-box-title">
              <span>🛒</span> Đơn Hàng Mới Nhất
            </div>
            <button type="button" class="btn btn-ghost btn-sm" onclick="window.AdminModule.show('orders')">Xem Tất Cả ↗</button>
          </div>
          <div class="admin-table-responsive">
            <table class="admin-table admin-table-mobile-card">
              <thead>
                <tr>
                  <th>Mã Đơn</th>
                  <th>Thời Gian</th>
                  <th>Khách Hàng</th>
                  <th>Sản Phẩm</th>
                  <th>Số Lượng</th>
                  <th>Tổng Tiền</th>
                  <th>Thao Tác</th>
                </tr>
              </thead>
              <tbody>
                ${orders.slice(0, 5).map(o => `
                  <tr>
                    <td data-label="Mã Đơn"><b style="font-family:var(--font-mono);color:var(--primary)">#${o.id}</b></td>
                    <td data-label="Thời Gian"><small style="color:var(--text-muted)">${esc(o.created_at || '—')}</small></td>
                    <td data-label="Khách Hàng"><b>${esc(o.username || 'Khách')}</b></td>
                    <td data-label="Sản Phẩm">${esc(o.product_name || o.name || 'Sản phẩm')}</td>
                    <td data-label="Số Lượng">${o.quantity || 1}</td>
                    <td data-label="Tổng Tiền"><b style="color:var(--green)">${money(o.total != null ? Number(o.total) : (Number(o.price || 0) * Number(o.quantity || 1)))}</b></td>
                    <td data-label="Thao Tác">
                      <button type="button" class="btn btn-ghost btn-xs" onclick="window.AdminModule.showOrderDetails(${o.id})">Chi Tiết</button>
                    </td>
                  </tr>
                `).join('') || '<tr><td colspan="7" style="text-align:center;padding:24px;color:var(--text-muted)">Chưa có đơn hàng nào</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    // Render Canvas chart with fallback
    setTimeout(() => {
      const canvas = $('#adminFullRevenueCanvas');
      if (canvas && window.NKhoiCharts) {
        const days = [];
        const labels = [];
        const dataPoints = [];
        for (let i = 6; i >= 0; i--) {
          const d = new Date();
          d.setDate(d.getDate() - i);
          const dateStr = d.toISOString().split('T')[0];
          const labelStr = (d.getDate() < 10 ? '0' : '') + d.getDate() + '/' + (d.getMonth() + 1);
          labels.push(labelStr);
          days.push(dateStr);
          dataPoints.push(0);
        }
        if (Array.isArray(orders)) {
          orders.forEach(o => {
            if (o.created_at) {
              const oDate = String(o.created_at).split(' ')[0] || String(o.created_at).split('T')[0];
              const idx = days.indexOf(oDate);
              if (idx !== -1) {
                dataPoints[idx] += (o.total != null ? Number(o.total) : (Number(o.price || 0) * Number(o.quantity || 1)));
              }
            }
          });
        }
        window.NKhoiCharts.renderLineChart(canvas, labels, dataPoints, 'Doanh thu 7 ngày');
      }
    }, 150);
  }

  /**
   * =========================================================================
   * VIEW 2: PRODUCTS MANAGEMENT (PRO INVENTORY & BATCH STOCK)
   * =========================================================================
   */
  async function renderProductsView(target) {
    target.innerHTML = '<div class="loading" style="padding:40px;text-align:center">Đang tải danh sách sản phẩm…</div>';
    const products = await api('/api/admin/products');
    AdminState.productsCache = products;

    // Get categories
    const categories = Array.from(new Set(products.map(p => p.category).filter(Boolean)));

    target.innerHTML = `
      <div class="admin-dashboard-container">
        <!-- Header -->
        <div class="admin-header-box">
          <div class="admin-header-info">
            <span class="role-pill role-admin">📦 KHO HÀNG &amp; SẢN PHẨM</span>
            <h2>Quản Lý Sản Phẩm &amp; Tài Khoản MMO</h2>
            <p>Tổng cộng: <b>${products.length}</b> sản phẩm. Thêm, sửa giá, nạp kho tài khoản (Acc/Code/Mail) và bật/tắt bán tức thì.</p>
          </div>
          <div class="admin-header-actions">
            <button type="button" class="btn btn-primary" onclick="window.AdminModule.openCreateProductModal()">
              <span>➕</span> Thêm Sản Phẩm Mới
            </button>
          </div>
        </div>

        <!-- Filter Toolbar -->
        <div class="admin-box" style="padding:16px 20px">
          <div class="admin-toolbar">
            <div class="admin-search-box">
              <span>🔍</span>
              <input type="text" id="adminProdSearchInp" placeholder="Tìm theo tên sản phẩm, mã, ghi chú..." value="${esc(AdminState.productFilter.search)}">
            </div>
            <div class="admin-filters">
              <select id="adminProdCatFilter" class="input" style="padding:7px 12px;font-size:12.5px;background:var(--panel)">
                <option value="all">Tất cả danh mục (${products.length})</option>
                ${categories.map(c => `<option value="${esc(c)}" ${AdminState.productFilter.cat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
              </select>
              <select id="adminProdStockFilter" class="input" style="padding:7px 12px;font-size:12.5px;background:var(--panel)">
                <option value="all">Tất cả trạng thái kho</option>
                <option value="in_stock" ${AdminState.productFilter.stock === 'in_stock' ? 'selected' : ''}>Còn hàng</option>
                <option value="out_stock" ${AdminState.productFilter.stock === 'out_stock' ? 'selected' : ''}>Hết hàng</option>
              </select>
            </div>
          </div>

          <!-- Product Table -->
          <div class="admin-table-responsive">
            <table class="admin-table admin-table-mobile-card" id="adminProductTable">
              <thead>
                <tr>
                  <th style="width:60px">ID</th>
                  <th>Tên Sản Phẩm</th>
                  <th>Danh Mục</th>
                  <th>Giá Bán</th>
                  <th>Tồn Kho</th>
                  <th>Trạng Thái</th>
                  <th style="text-align:right">Thao Tác</th>
                </tr>
              </thead>
              <tbody id="adminProductTableBody">
                <!-- Injected via filterProducts() -->
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    // Filter bindings
    const searchInp = $('#adminProdSearchInp');
    const catFilter = $('#adminProdCatFilter');
    const stockFilter = $('#adminProdStockFilter');

    const updateFilter = () => {
      AdminState.productFilter.search = searchInp.value.trim().toLowerCase();
      AdminState.productFilter.cat = catFilter.value;
      AdminState.productFilter.stock = stockFilter.value;
      filterAndRenderProducts();
    };

    searchInp?.addEventListener('input', updateFilter);
    catFilter?.addEventListener('change', updateFilter);
    stockFilter?.addEventListener('change', updateFilter);

    filterAndRenderProducts();
  }

  function filterAndRenderProducts() {
    const tbody = $('#adminProductTableBody');
    if (!tbody) return;

    const { search, cat, stock } = AdminState.productFilter;
    const filtered = AdminState.productsCache.filter(p => {
      const matchSearch = !search || (p.name && p.name.toLowerCase().includes(search)) || (p.description && p.description.toLowerCase().includes(search));
      const matchCat = cat === 'all' || p.category === cat;
      const matchStock = stock === 'all' || (stock === 'in_stock' ? (p.stock > 0 || p.stock === -1) : p.stock === 0);
      return matchSearch && matchCat && matchStock;
    });

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:30px;color:var(--text-muted)">Không tìm thấy sản phẩm nào phù hợp bộ lọc</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered.map(p => {
      const stockBadge = p.stock === -1
        ? `<span class="admin-badge badge-success" title="Không giới hạn số lượng (Bàn giao tự động 24/7)">Không giới hạn (-1)</span>`
        : (p.stock > 10 
          ? `<span class="admin-badge badge-success">${p.stock}</span>`
          : (p.stock > 0 ? `<span class="admin-badge badge-warning">${p.stock}</span>` : `<span class="admin-badge badge-danger">Hết hàng</span>`));

      const activeBadge = p.active 
        ? `<span class="admin-badge badge-success">Đang bán</span>` 
        : `<span class="admin-badge badge-danger">Tạm dừng</span>`;

      return `
        <tr>
          <td data-label="ID"><b style="font-family:var(--font-mono);color:var(--primary)">#${p.id}</b></td>
          <td data-label="Tên Sản Phẩm">
            <div style="display:flex;align-items:center;gap:10px">
              ${p.image ? `<img src="${esc(p.image)}" style="width:36px;height:36px;object-fit:cover;border-radius:6px;border:1px solid var(--border)" onerror="this.style.display='none'">` : ''}
              <div>
                <b style="color:var(--text)">${esc(p.name)}</b>
                ${p.badge ? `<span style="font-size:10px;background:#ef4444;color:var(--text);padding:1px 5px;border-radius:4px;margin-left:6px;font-weight:700">${esc(p.badge)}</span>` : ''}
              </div>
            </div>
          </td>
          <td data-label="Danh Mục"><span style="color:var(--text-muted);font-size:12px">${esc(p.category || 'Chung')}</span></td>
          <td data-label="Giá Bán">
            <b style="color:var(--green)">${money(p.price)}</b>
            ${p.original_price > p.price ? `<span style="font-size:11px;color:var(--text-dim);text-decoration:line-through;margin-left:4px">${money(p.original_price)}</span>` : ''}
          </td>
          <td data-label="Tồn Kho">${stockBadge}</td>
          <td data-label="Trạng Thái">${activeBadge}</td>
          <td data-label="Thao Tác" style="text-align:right">
            <div style="display:inline-flex;gap:6px">
              <button type="button" class="btn btn-ghost btn-xs" onclick="window.AdminModule.openEditProductModal(${p.id})">✏️ Sửa</button>
              <button type="button" class="btn btn-ghost btn-xs" style="color:var(--red)" onclick="window.AdminModule.deleteProduct(${p.id}, '${esc(p.name)}')">🗑️ Xóa</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  /**
   * REUSABLE IMAGE UPLOAD & PREVIEW HELPER
   */
  async function compressImageIfNeeded(file, maxDimension = 1600, quality = 0.85) {
    if (!file || file.size <= 600 * 1024 || file.type === 'image/gif' || file.type === 'image/svg+xml') {
      return file;
    }
    return new Promise(resolve => {
      try {
        const reader = new FileReader();
        reader.onload = e => {
          const img = new Image();
          img.onload = () => {
            try {
              let width = img.width;
              let height = img.height;
              if (width > maxDimension || height > maxDimension) {
                if (width > height) {
                  height = Math.round((height * maxDimension) / width);
                  width = maxDimension;
                } else {
                  width = Math.round((width * maxDimension) / height);
                  height = maxDimension;
                }
              }
              const canvas = document.createElement('canvas');
              canvas.width = width;
              canvas.height = height;
              const ctx = canvas.getContext('2d');
              ctx.drawImage(img, 0, 0, width, height);
              canvas.toBlob(blob => {
                if (blob && blob.size < file.size) {
                  const ext = file.name.split('.').pop() || 'jpg';
                  const compFile = new File([blob], file.name.replace(/\.[^.]+$/, '') + '.' + ext, {
                    type: file.type || 'image/jpeg'
                  });
                  resolve(compFile);
                } else {
                  resolve(file);
                }
              }, file.type === 'image/png' ? 'image/png' : 'image/jpeg', quality);
            } catch (_) {
              resolve(file);
            }
          };
          img.onerror = () => resolve(file);
          img.src = e.target.result;
        };
        reader.onerror = () => resolve(file);
        reader.readAsDataURL(file);
      } catch (_) {
        resolve(file);
      }
    });
  }

  async function handleImageUpload(inputElem, targetInputSelector, previewSelector) {
    const rawFile = inputElem?.files?.[0];
    if (!rawFile) return;

    const isImage = (rawFile.type && rawFile.type.startsWith('image/')) || /\.(png|jpe?g|webp|gif|svg|bmp)$/i.test(rawFile.name);
    if (!isImage) {
      toast('Chỉ chấp nhận file hình ảnh (.jpg, .png, .webp, .gif)!', 'error');
      inputElem.value = '';
      return;
    }

    if (rawFile.size > 20 * 1024 * 1024) {
      toast('Dung lượng ảnh tối đa 20MB!', 'error');
      inputElem.value = '';
      return;
    }

    // Visual feedback on the label button
    const labelBtn = inputElem.closest('label');
    const labelSpan = labelBtn ? labelBtn.querySelector('span') : null;
    const oldText = labelSpan ? labelSpan.textContent : '';
    if (labelSpan) labelSpan.textContent = 'Đang tải lên…';

    try {
      toast('Đang xử lý & tải ảnh lên máy chủ…', 'info');
      const fileToUpload = await compressImageIfNeeded(rawFile);
      const fd = new FormData();
      fd.append('file', fileToUpload);
      const res = await fetch('/api/upload', {
        method: 'POST',
        credentials: 'same-origin',
        body: fd
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Tải ảnh thất bại (Mã lỗi ${res.status})`);

      const targetInput = document.querySelector(targetInputSelector);
      if (targetInput) {
        targetInput.value = data.url;
        targetInput.dispatchEvent(new Event('input', { bubbles: true }));
      }

      updateImgPreview(data.url, previewSelector);
      toast('Đã tải và đính kèm ảnh thành công!', 'success');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      if (labelSpan && oldText) labelSpan.textContent = oldText;
      inputElem.value = '';
    }
  }

  function updateImgPreview(url, previewSelector) {
    const container = $(previewSelector);
    if (!container) return;
    const cleanUrl = String(url || '').trim();
    if (cleanUrl) {
      container.style.display = 'block';
      let img = container.querySelector('img');
      if (!img) {
        img = document.createElement('img');
        img.alt = 'Preview';
        img.style.width = '100%';
        img.style.height = '100%';
        img.style.objectFit = 'cover';
        container.appendChild(img);
      }
      img.src = cleanUrl;
      img.onerror = () => { container.style.display = 'none'; };
    } else {
      container.style.display = 'none';
    }
  }

  /**
   * CREATE PRODUCT MODAL
   */
  function openCreateProductModal() {
    openModal(`
      <div class="admin-modal-custom">
        <div class="modal-head" style="margin-bottom:18px">
          <div style="font-size:18px;font-weight:800;color:var(--text);display:flex;align-items:center;gap:8px">
            <span>➕</span> Thêm Sản Phẩm Mới Vào Kho
          </div>
          <p style="font-size:12.5px;color:var(--text-muted);margin:3px 0 0">Điền thông tin và tải danh sách tài khoản/key bàn giao tự động cho khách.</p>
        </div>

        <form id="createProductForm" class="form" style="display:flex;flex-direction:column;gap:16px">
          <div class="admin-form-grid">
            <div class="admin-field">
              <label>Tên Sản Phẩm (*)</label>
              <input type="text" name="name" required placeholder="Ví dụ: ChatGPT Plus 1 Tháng, Clone Zalo Trust...">
            </div>
            <div class="admin-field">
              <label>Danh Mục (*)</label>
              <input type="text" name="category" required placeholder="Ví dụ: Tài Khoản Zalo, Source Bot, Tool MMO...">
            </div>
            <div class="admin-field">
              <label>Giá Bán Khách (VND) (*)</label>
              <input type="number" name="price" required min="0" step="1000" placeholder="50000">
            </div>
            <div class="admin-field">
              <label>Giá Gốc Niêm Yết (Gạch ngang nếu có)</label>
              <input type="number" name="original_price" min="0" step="1000" placeholder="100000">
            </div>
            <div class="admin-field">
              <label>Số Lượng Tồn Kho (-1: Không giới hạn)</label>
              <input type="number" name="stock" id="createProdStockInp" value="-1" min="-1" placeholder="-1">
            </div>
            <div class="admin-field" style="grid-column: 1 / -1">
              <label>Ảnh Thumbnail Sản Phẩm</label>
              <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
                <input type="text" name="image" id="createProdImgInput" placeholder="https://example.com/image.png hoặc bấm tải ảnh từ máy" style="flex:1;min-width:200px" oninput="window.AdminModule.updateImgPreview(this.value, '#createProdImgPreview')">
                <label class="btn btn-ghost btn-sm" style="cursor:pointer;display:inline-flex;align-items:center;gap:4px;margin:0">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                  <span>Tải Ảnh Lên</span>
                  <input type="file" id="createProdFileInput" accept="image/*" style="display:none" onchange="window.AdminModule.handleImageUpload(this, '#createProdImgInput', '#createProdImgPreview')">
                </label>
                <div id="createProdImgPreview" style="display:none;width:40px;height:40px;border-radius:6px;overflow:hidden;border:1px solid var(--border);background:var(--bg-subtle)">
                  <img src="" alt="Preview" style="width:100%;height:100%;object-fit:cover">
                </div>
              </div>
            </div>
          </div>

          <!-- Kho Số: Batch Acc Import -->
          <div class="admin-bulk-box">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
              <label style="font-size:12.5px;font-weight:700;color:var(--primary)">
                📥 Nhập Kho Tài Khoản / Key Bàn Giao (Tự Động Trừ Dòng Khi Bán)
              </label>
              <span id="bulkAccCount" style="font-size:11.5px;color:var(--text-muted)">0 tài khoản</span>
            </div>
            <textarea name="delivery_url" id="bulkAccTextarea" placeholder="Mỗi dòng 1 tài khoản hoặc 1 key:&#10;user1|pass1|2fa1&#10;user2|pass2|2fa2&#10;user3|pass3|2fa3"></textarea>
            <small style="color:var(--text-dim);font-size:11px">Hệ thống sẽ tự động giao 1 dòng cho khách mỗi khi có đơn mua thành công.</small>
          </div>

          <div class="admin-field">
            <label>Ghi Chú Hướng Dẫn Sau Khi Khách Nhận Hàng</label>
            <textarea name="delivery_note" rows="2" placeholder="Ví dụ: Đăng nhập tại website abc.com. Bảo hành 1 đổi 1 trong 24h nếu sai pass."></textarea>
          </div>

          <div class="admin-field">
            <label>Mô Tả Chi Tiết Sản Phẩm</label>
            <textarea name="description" rows="3" placeholder="Giới thiệu tính năng, thông số sản phẩm..."></textarea>
          </div>

          <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">
            <label style="display:inline-flex;align-items:center;gap:8px;font-size:13px;cursor:pointer">
              <input type="checkbox" name="active" value="1" checked style="accent-color:var(--primary)">
              <b>Đang Bật Bán Ngay</b>
            </label>
            <label style="display:inline-flex;align-items:center;gap:8px;font-size:13px;cursor:pointer">
              <input type="checkbox" name="allow_note" value="1" style="accent-color:var(--primary)">
              <span>Cho phép khách gửi ghi chú</span>
            </label>
          </div>

          <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:10px">
            <button type="button" class="btn btn-ghost" onclick="window.AdminModule.closeModal()">Hủy Bỏ</button>
            <button type="submit" class="btn btn-primary" id="btnSaveNewProduct">Lưu &amp; Đăng Bán ↗</button>
          </div>
        </form>
      </div>
    `, 'admin-modal-wide');

    // Auto update stock when pasting accs
    const bulkTa = $('#bulkAccTextarea');
    const bulkCount = $('#bulkAccCount');
    const stockInp = $('#createProdStockInp');

    bulkTa?.addEventListener('input', () => {
      const lines = bulkTa.value.split('\n').map(l => l.trim()).filter(Boolean);
      bulkCount.textContent = `${lines.length} tài khoản`;
      if (lines.length > 0) {
        stockInp.value = lines.length;
      }
    });

    $('#createProductForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const f = new FormData(e.target);
      const btn = $('#btnSaveNewProduct');
      if (btn) { btn.disabled = true; btn.textContent = 'Đang lưu…'; }

      try {
        await api('/api/admin/products', {
          method: 'POST',
          body: {
            name: f.get('name'),
            category: (f.get('category') || '').trim(),
            price: Number(f.get('price')),
            original_price: Number(f.get('original_price') || 0),
            stock: Number(f.get('stock')),
            description: f.get('description'),
            delivery_url: f.get('delivery_url'),
            delivery_note: f.get('delivery_note'),
            active: f.get('active') === '1',
            allow_note: f.get('allow_note') === '1',
            image: (f.get('image') || '').trim()
          }
        });
        toast('Thêm sản phẩm thành công!', 'success');
        closeModal();
        showAdminDashboard('products');
      } catch (err) {
        toast(err.message, 'error');
        if (btn) { btn.disabled = false; btn.textContent = 'Lưu & Đăng Bán ↗'; }
      }
    });
  }

  /**
   * EDIT PRODUCT MODAL
   */
  function openEditProductModal(productId) {
    const p = AdminState.productsCache.find(x => x.id === productId);
    if (!p) {
      toast('Không tìm thấy thông tin sản phẩm!', 'error');
      return;
    }

    openModal(`
      <div class="admin-modal-custom">
        <div class="modal-head" style="margin-bottom:18px">
          <div style="font-size:18px;font-weight:800;color:var(--text);display:flex;align-items:center;gap:8px">
            <span>✏️</span> Chỉnh Sửa Sản Phẩm #${p.id}: ${esc(p.name)}
          </div>
        </div>

        <form id="editProductForm" class="form" style="display:flex;flex-direction:column;gap:16px">
          <div class="admin-form-grid">
            <div class="admin-field">
              <label>Tên Sản Phẩm (*)</label>
              <input type="text" name="name" required value="${esc(p.name)}">
            </div>
            <div class="admin-field">
              <label>Danh Mục (*)</label>
              <input type="text" name="category" required value="${esc(p.category || '')}">
            </div>
            <div class="admin-field">
              <label>Giá Bán (VND) (*)</label>
              <input type="number" name="price" required min="0" step="1000" value="${p.price}">
            </div>
            <div class="admin-field">
              <label>Giá Gốc Niêm Yết (VND)</label>
              <input type="number" name="original_price" min="0" step="1000" value="${p.original_price || 0}">
            </div>
            <div class="admin-field">
              <label>Số Lượng Tồn Kho (-1: Không giới hạn)</label>
              <input type="number" name="stock" id="editProdStockInp" value="${p.stock}" min="-1">
            </div>
            <div class="admin-field" style="grid-column: 1 / -1">
              <label>Ảnh Thumbnail Sản Phẩm</label>
              <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
                <input type="text" name="image" id="editProdImgInput" value="${esc(p.image || '')}" placeholder="https://example.com/image.png hoặc tải lên từ máy" style="flex:1;min-width:200px" oninput="window.AdminModule.updateImgPreview(this.value, '#editProdImgPreview')">
                <label class="btn btn-ghost btn-sm" style="cursor:pointer;display:inline-flex;align-items:center;gap:4px;margin:0">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                  <span>Tải Ảnh Lên</span>
                  <input type="file" id="editProdFileInput" accept="image/*" style="display:none" onchange="window.AdminModule.handleImageUpload(this, '#editProdImgInput', '#editProdImgPreview')">
                </label>
                <div id="editProdImgPreview" style="${p.image ? 'display:block;' : 'display:none;'}width:40px;height:40px;border-radius:6px;overflow:hidden;border:1px solid var(--border);background:var(--bg-subtle)">
                  <img src="${esc(p.image || '')}" alt="Preview" style="width:100%;height:100%;object-fit:cover">
                </div>
              </div>
            </div>
          </div>

          <!-- Kho Số: Batch Acc Import -->
          <div class="admin-bulk-box">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
              <label style="font-size:12.5px;font-weight:700;color:var(--primary)">
                📥 Nội Dung Kho Hàng / Tài Khoản Bàn Giao
              </label>
              <span id="bulkAccCountEdit" style="font-size:11.5px;color:var(--text-muted)">Đếm dòng tự động</span>
            </div>
            <textarea name="delivery_url" id="bulkAccTextareaEdit" rows="5">${esc(p.delivery_url || '')}</textarea>
          </div>

          <div class="admin-field">
            <label>Ghi Chú Hướng Dẫn Sau Khi Mua</label>
            <textarea name="delivery_note" rows="2">${esc(p.delivery_note || '')}</textarea>
          </div>

          <div class="admin-field">
            <label>Mô Tả Sản Phẩm</label>
            <textarea name="description" rows="3">${esc(p.description || '')}</textarea>
          </div>

          <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">
            <label style="display:inline-flex;align-items:center;gap:8px;font-size:13px;cursor:pointer">
              <input type="checkbox" name="active" value="1" ${p.active ? 'checked' : ''} style="accent-color:var(--primary)">
              <b>Đang Bật Bán</b>
            </label>
            <label style="display:inline-flex;align-items:center;gap:8px;font-size:13px;cursor:pointer">
              <input type="checkbox" name="allow_note" value="1" ${p.allow_note ? 'checked' : ''} style="accent-color:var(--primary)">
              <span>Cho phép khách gửi ghi chú</span>
            </label>
          </div>

          <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:10px">
            <button type="button" class="btn btn-ghost" onclick="window.AdminModule.closeModal()">Hủy Bỏ</button>
            <button type="submit" class="btn btn-primary" id="btnSaveEditProduct">Lưu Thay Đổi ↗</button>
          </div>
        </form>
      </div>
    `, 'admin-modal-wide');

    const bulkTa = $('#bulkAccTextareaEdit');
    const bulkCount = $('#bulkAccCountEdit');
    const stockInp = $('#editProdStockInp');

    const countLines = () => {
      const lines = bulkTa.value.split('\n').map(l => l.trim()).filter(Boolean);
      bulkCount.textContent = `${lines.length} tài khoản trong kho`;
    };
    bulkTa?.addEventListener('input', countLines);
    countLines();

    $('#editProductForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const f = new FormData(e.target);
      const btn = $('#btnSaveEditProduct');
      if (btn) { btn.disabled = true; btn.textContent = 'Đang lưu…'; }

      try {
        await api(`/api/admin/products/${p.id}`, {
          method: 'PATCH',
          body: {
            name: f.get('name'),
            category: (f.get('category') || '').trim(),
            price: Number(f.get('price')),
            original_price: Number(f.get('original_price') || 0),
            stock: Number(f.get('stock')),
            description: f.get('description'),
            delivery_url: f.get('delivery_url'),
            delivery_note: f.get('delivery_note'),
            active: f.get('active') === '1',
            allow_note: f.get('allow_note') === '1',
            image: (f.get('image') || '').trim()
          }
        });
        toast('Cập nhật sản phẩm thành công!', 'success');
        closeModal();
        showAdminDashboard('products');
      } catch (err) {
        toast(err.message, 'error');
        if (btn) { btn.disabled = false; btn.textContent = 'Lưu Thay Đổi ↗'; }
      }
    });
  }

  async function deleteProduct(id, name) {
    if (!confirm(`Bạn có chắc chắn muốn xóa sản phẩm "${name}" (#${id})? Thao tác này không thể hoàn tác.`)) {
      return;
    }
    try {
      await api(`/api/admin/products/${id}`, { method: 'DELETE' });
      toast('Đã xóa sản phẩm.', 'success');
      showAdminDashboard('products');
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  /**
   * =========================================================================
   * VIEW 3: ORDERS MANAGEMENT
   * =========================================================================
   */
  const ORDER_STATUS_MAP = {
    awaiting_payment: { label: 'Chờ thanh toán', icon: '⏳', color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
    pending: { label: 'Chờ xử lý', icon: '🕒', color: '#eab308', bg: 'rgba(234,179,8,0.12)' },
    paid: { label: 'Đã thanh toán', icon: '💳', color: '#10b981', bg: 'rgba(16,185,129,0.12)' },
    processing: { label: 'Đang xử lý', icon: '⚙️', color: '#3b82f6', bg: 'rgba(59,130,246,0.12)' },
    completed: { label: 'Hoàn tất', icon: '✅', color: '#059669', bg: 'rgba(5,150,105,0.12)' },
    cancelled: { label: 'Đã hủy', icon: '❌', color: '#ef4444', bg: 'rgba(239,68,68,0.12)' }
  };

  const getOrderTotal = o => (o.total != null ? Number(o.total) : (Number(o.price || 0) * Number(o.quantity || 1)));

  async function renderOrdersView(target) {
    target.innerHTML = '<div class="loading" style="padding:40px;text-align:center">Đang tải lịch sử đơn hàng…</div>';
    let orders = [];
    try {
      const res = await api('/api/admin/orders');
      orders = Array.isArray(res) ? res : (res && Array.isArray(res.orders) ? res.orders : []);
      AdminState.ordersCache = orders;
    } catch (err) {
      console.error('Failed to load admin orders:', err);
      target.innerHTML = `
        <div class="admin-dashboard-container">
          <div class="admin-box" style="padding:32px;text-align:center">
            <div style="font-size:32px;margin-bottom:12px">⚠️</div>
            <div style="font-size:16px;font-weight:700;color:var(--danger)">Có lỗi khi tải danh sách đơn hàng</div>
            <p style="color:var(--text-muted);margin:8px 0 16px">${esc(err.message || 'Lỗi mạng hoặc máy chủ')}</p>
            <button type="button" class="btn btn-primary btn-sm" onclick="window.AdminModule.show('orders')">🔄 Thử Lại</button>
          </div>
        </div>
      `;
      return;
    }

    target.innerHTML = `
      <div class="admin-dashboard-container">
        <div class="admin-header-box">
          <div class="admin-header-info">
            <span class="role-pill role-admin">🛒 QUẢN LÝ ĐƠN HÀNG</span>
            <h2>Đơn Hàng Kho Số &amp; Dịch Vụ</h2>
            <p>Tổng cộng: <b>${orders.length}</b> đơn đã phát sinh. Tra cứu mã đơn, tài khoản bàn giao và xử lý bảo hành cho khách.</p>
          </div>
        </div>

        <div class="admin-box" style="padding:16px 20px">
          <div class="admin-toolbar" style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between">
            <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;flex:1">
              <div class="admin-search-box" style="min-width:240px;flex:1">
                <span>🔍</span>
                <input type="text" id="adminOrderSearchInp" placeholder="Tìm theo mã đơn #ID, khách hàng, sản phẩm..." value="${esc(AdminState.orderFilter.search)}">
              </div>
              <select id="adminOrderStatusFilter" class="input" style="padding:8px 12px;font-size:12.5px;min-width:160px;background:var(--panel)">
                <option value="all" ${AdminState.orderFilter.status === 'all' ? 'selected' : ''}>Tất cả trạng thái</option>
                <option value="awaiting_payment" ${AdminState.orderFilter.status === 'awaiting_payment' ? 'selected' : ''}>⏳ Chờ thanh toán</option>
                <option value="pending" ${AdminState.orderFilter.status === 'pending' ? 'selected' : ''}>🕒 Chờ xử lý</option>
                <option value="paid" ${AdminState.orderFilter.status === 'paid' ? 'selected' : ''}>💳 Đã thanh toán</option>
                <option value="processing" ${AdminState.orderFilter.status === 'processing' ? 'selected' : ''}>⚙️ Đang xử lý</option>
                <option value="completed" ${AdminState.orderFilter.status === 'completed' ? 'selected' : ''}>✅ Hoàn tất</option>
                <option value="cancelled" ${AdminState.orderFilter.status === 'cancelled' ? 'selected' : ''}>❌ Đã hủy</option>
              </select>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" onclick="window.AdminModule.show('orders')" title="Tải lại danh sách">🔄 Làm mới</button>
          </div>

          <div class="admin-table-responsive" style="margin-top:14px">
            <table class="admin-table admin-table-mobile-card">
              <thead>
                <tr>
                  <th style="width:70px">Mã Đơn</th>
                  <th>Thời Gian</th>
                  <th>Khách Hàng</th>
                  <th>Sản Phẩm</th>
                  <th>Số Lượng</th>
                  <th>Tổng Tiền</th>
                  <th>PTTT</th>
                  <th style="min-width:140px">Trạng Thái</th>
                  <th style="text-align:right">Thao Tác</th>
                </tr>
              </thead>
              <tbody id="adminOrderTableBody">
                <!-- Injected via filterAndRenderOrders() -->
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    const searchInp = $('#adminOrderSearchInp');
    searchInp?.addEventListener('input', () => {
      AdminState.orderFilter.search = searchInp.value.trim().toLowerCase();
      filterAndRenderOrders();
    });

    const statusFilter = $('#adminOrderStatusFilter');
    statusFilter?.addEventListener('change', () => {
      AdminState.orderFilter.status = statusFilter.value;
      filterAndRenderOrders();
    });

    filterAndRenderOrders();
  }

  function filterAndRenderOrders() {
    const tbody = $('#adminOrderTableBody');
    if (!tbody) return;

    const { search, status } = AdminState.orderFilter;
    const orders = Array.isArray(AdminState.ordersCache) ? AdminState.ordersCache : [];
    const filtered = orders.filter(o => {
      if (status && status !== 'all' && o.status !== status) return false;
      if (!search) return true;
      const sId = String(o.id || '');
      const sUser = String(o.username || '').toLowerCase();
      const sProd = String(o.product_name || o.name || '').toLowerCase();
      const sNote = String(o.customer_note || '').toLowerCase();
      const sVoucher = String(o.voucher_code || '').toLowerCase();
      return sId.includes(search) || sUser.includes(search) || sProd.includes(search) || sNote.includes(search) || sVoucher.includes(search);
    });

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="9" style="text-align:center;padding:30px;color:var(--text-muted)">Không tìm thấy đơn hàng nào phù hợp</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered.map(o => {
      const orderTotal = getOrderTotal(o);
      const payMethodLabel = o.payment_method === 'wallet' ? 'Ví Shop' : (o.payment_method === 'bank' ? 'VietQR' : (o.payment_method || '—'));

      return `
        <tr>
          <td data-label="Mã Đơn"><b style="font-family:var(--font-mono);color:var(--primary)">#${o.id}</b></td>
          <td data-label="Thời Gian"><small style="color:var(--text-muted);white-space:nowrap">${esc(o.created_at || '—')}</small></td>
          <td data-label="Khách Hàng"><b>${esc(o.username || 'Khách')}</b></td>
          <td data-label="Sản Phẩm"><span title="${esc(o.product_name || o.name || 'Sản phẩm')}">${esc(o.product_name || o.name || 'Sản phẩm')}</span></td>
          <td data-label="Số Lượng">${o.quantity || 1}</td>
          <td data-label="Tổng Tiền"><b style="color:var(--green);font-size:13.5px">${money(orderTotal)}</b></td>
          <td data-label="PTTT"><span class="badge" style="font-size:10.5px">${esc(payMethodLabel)}</span></td>
          <td data-label="Trạng Thái">
            <select class="input" style="padding:4px 8px;font-size:11px;background:var(--panel);font-weight:600;min-width:130px;cursor:pointer" onchange="window.AdminModule.updateOrderStatus(${o.id}, this.value)">
              <option value="awaiting_payment" ${o.status === 'awaiting_payment' ? 'selected' : ''}>⏳ Chờ thanh toán</option>
              <option value="pending" ${o.status === 'pending' ? 'selected' : ''}>🕒 Chờ xử lý</option>
              <option value="paid" ${o.status === 'paid' ? 'selected' : ''}>💳 Đã thanh toán</option>
              <option value="processing" ${o.status === 'processing' ? 'selected' : ''}>⚙️ Đang xử lý</option>
              <option value="completed" ${o.status === 'completed' ? 'selected' : ''}>✅ Hoàn tất</option>
              <option value="cancelled" ${o.status === 'cancelled' ? 'selected' : ''}>❌ Đã hủy</option>
            </select>
          </td>
          <td data-label="Thao Tác" style="text-align:right">
            <button type="button" class="btn btn-ghost btn-xs" onclick="window.AdminModule.showOrderDetails(${o.id})">🔍 Chi Tiết</button>
          </td>
        </tr>
      `;
    }).join('');
  }

  function showOrderDetails(orderId) {
    const orders = Array.isArray(AdminState.ordersCache) ? AdminState.ordersCache : [];
    const o = orders.find(x => x.id === orderId);
    if (!o) {
      toast('Không tìm thấy thông tin đơn hàng!', 'error');
      return;
    }

    const orderTotal = getOrderTotal(o);
    const payMethodLabel = o.payment_method === 'wallet' ? 'Ví Số Dư Shop' : (o.payment_method === 'bank' ? 'Chuyển Khoản VietQR NAPAS' : (o.payment_method || 'Mặc định'));
    const st = ORDER_STATUS_MAP[o.status] || { label: o.status || 'Chưa xác định', icon: 'ℹ️', color: 'var(--text)', bg: 'var(--bg-subtle)' };

    openModal(`
      <div class="admin-modal-custom">
        <div class="modal-head" style="margin-bottom:16px">
          <div style="font-size:18px;font-weight:800;color:var(--text);display:flex;align-items:center;gap:8px">
            <span>🛒</span> Chi Tiết Đơn Hàng #${o.id}
          </div>
          <p style="font-size:12.5px;color:var(--text-muted);margin:3px 0 0">Thời gian tạo: ${esc(o.created_at || '—')}</p>
        </div>

        <div style="display:flex;flex-direction:column;gap:14px">
          <div style="background:var(--bg-subtle);padding:14px;border-radius:10px;border:1px solid var(--border);display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;font-size:13px">
            <div><span style="color:var(--text-muted)">Khách hàng:</span> <b>${esc(o.username || 'Khách')}</b> (ID: ${o.user_id || '—'})</div>
            <div><span style="color:var(--text-muted)">Sản phẩm:</span> <b>${esc(o.product_name || o.name || 'Sản phẩm')}</b></div>
            <div><span style="color:var(--text-muted)">Số lượng:</span> <b>${o.quantity || 1}</b></div>
            <div><span style="color:var(--text-muted)">PT Thanh toán:</span> <b>${esc(payMethodLabel)}</b></div>
            <div><span style="color:var(--text-muted)">Tổng thanh toán:</span> <b style="color:var(--green);font-size:15px">${money(orderTotal)}</b></div>
            <div>
              <span style="color:var(--text-muted)">Trạng thái:</span>
              <span style="font-size:11.5px;font-weight:700;color:${st.color};background:${st.bg};padding:2px 8px;border-radius:4px;display:inline-block;margin-left:4px">
                ${st.icon} ${st.label}
              </span>
            </div>
            ${o.voucher_code ? `
              <div style="grid-column:1/-1;color:#c084fc;background:rgba(168,85,247,0.1);padding:6px 10px;border-radius:6px;font-size:12.5px">
                🎟️ Đã áp dụng mã giảm giá: <b>${esc(o.voucher_code)}</b> (-${money(o.discount_amount || 0)})
              </div>
            ` : ''}
          </div>

          ${o.customer_note ? `
            <div style="background:rgba(245,158,11,0.08);border:1px solid rgba(245,158,11,0.25);border-radius:10px;padding:12px">
              <div style="font-size:12px;font-weight:700;color:var(--amber);margin-bottom:4px">📝 Ghi Chú Khách Gửi:</div>
              <div style="font-size:13px;color:var(--text)">${esc(o.customer_note)}</div>
            </div>
          ` : ''}

          ${o.customer_image ? `
            <div style="background:var(--bg-subtle);border:1px solid var(--border);border-radius:10px;padding:12px">
              <div style="font-size:12px;font-weight:700;color:var(--primary);margin-bottom:6px">📸 Ảnh Bill / Giao Dịch Khách Tải Lên:</div>
              <a href="${esc(o.customer_image)}" target="_blank" rel="noopener noreferrer">
                <img src="${esc(o.customer_image)}" alt="Bill thanh toán" style="max-height:220px;max-width:100%;border-radius:8px;object-fit:contain;border:1px solid var(--border);display:block">
              </a>
              <div style="font-size:11px;color:var(--text-muted);margin-top:4px">(Nhấp vào ảnh để mở xem toàn màn hình)</div>
            </div>
          ` : ''}

          <!-- Delivery content -->
          <div class="admin-bulk-box">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <b style="font-size:12.5px;color:var(--primary)">📦 Nội Dung Bàn Giao Cho Khách:</b>
              <button type="button" class="btn btn-ghost btn-xs" onclick="window.AdminModule.copyText('${esc(o.delivery_content || o.delivery_url || '')}', 'nội dung bàn giao')">📋 Copy</button>
            </div>
            <textarea readonly rows="4" style="background:var(--panel);color:var(--text);font-family:var(--font-mono);font-size:12px">${esc(o.delivery_content || o.delivery_url || 'Chưa có nội dung bàn giao hoặc xử lý tự động/trực tiếp.')}</textarea>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;flex-wrap:wrap;gap:10px">
            <div style="display:flex;align-items:center;gap:8px">
              <span style="font-size:12px;color:var(--text-muted)">Đổi trạng thái:</span>
              <select class="input" style="padding:4px 8px;font-size:12px;background:var(--panel);font-weight:600" onchange="window.AdminModule.updateOrderStatus(${o.id}, this.value)">
                <option value="awaiting_payment" ${o.status === 'awaiting_payment' ? 'selected' : ''}>⏳ Chờ thanh toán</option>
                <option value="pending" ${o.status === 'pending' ? 'selected' : ''}>🕒 Chờ xử lý</option>
                <option value="paid" ${o.status === 'paid' ? 'selected' : ''}>💳 Đã thanh toán</option>
                <option value="processing" ${o.status === 'processing' ? 'selected' : ''}>⚙️ Đang xử lý</option>
                <option value="completed" ${o.status === 'completed' ? 'selected' : ''}>✅ Hoàn tất</option>
                <option value="cancelled" ${o.status === 'cancelled' ? 'selected' : ''}>❌ Đã hủy</option>
              </select>
            </div>
            <button type="button" class="btn btn-primary btn-sm" onclick="window.AdminModule.closeModal()">Đóng</button>
          </div>
        </div>
      </div>
    `, 'admin-modal-wide');
  }

  async function updateOrderStatus(id, status) {
    try {
      await api(`/api/admin/orders/${id}`, {
        method: 'PATCH',
        body: { status }
      });
      toast('Đã cập nhật trạng thái đơn #' + id, 'success');
      const orders = Array.isArray(AdminState.ordersCache) ? AdminState.ordersCache : [];
      const o = orders.find(x => x.id === id);
      if (o) o.status = status;
    } catch (e) {
      toast(e.message || 'Cập nhật trạng thái thất bại', 'error');
      filterAndRenderOrders();
    }
  }

  /**
   * =========================================================================
   * VIEW 4: TOPUPS & CASHFLOW (QUẢN LÝ DÒNG TIỀN & DUYỆT NẠP VIETQR)
   * =========================================================================
   */
  async function renderTopupsView(target) {
    target.innerHTML = '<div class="loading" style="padding:40px;text-align:center">Đang tải dữ liệu dòng tiền và lịch sử nạp…</div>';
    let topups = [];
    try {
      const res = await api('/api/admin/topups');
      topups = Array.isArray(res) ? res : (res && Array.isArray(res.topups) ? res.topups : []);
      AdminState.topupsCache = topups;
    } catch (err) {
      console.error('Failed to load topups:', err);
      target.innerHTML = `
        <div class="admin-dashboard-container">
          <div class="admin-box" style="padding:32px;text-align:center">
            <div style="font-size:32px;margin-bottom:12px">⚠️</div>
            <div style="font-size:16px;font-weight:700;color:var(--danger)">Có lỗi khi tải dữ liệu dòng tiền</div>
            <p style="color:var(--text-muted);margin:8px 0 16px">${esc(err.message || 'Lỗi mạng hoặc máy chủ')}</p>
            <button type="button" class="btn btn-primary btn-sm" onclick="window.AdminModule.show('topups')">🔄 Thử Lại</button>
          </div>
        </div>
      `;
      return;
    }

    const pendingCount = topups.filter(t => t.status === 'pending').length;
    const approvedList = topups.filter(t => ['approved', 'completed'].includes(t.status));
    const approvedCount = approvedList.length;
    const rejectedCount = topups.filter(t => t.status === 'rejected').length;
    const cancelledCount = topups.filter(t => t.status === 'cancelled').length;
    const totalApprovedMoney = approvedList.reduce((sum, t) => sum + Number(t.amount || 0), 0);

    target.innerHTML = `
      <div class="admin-dashboard-container">
        <!-- Header Strip -->
        <div class="admin-header-box">
          <div class="admin-header-info">
            <span class="role-pill role-admin">💰 QUẢN LÝ DÒNG TIỀN &amp; DUYỆT NẠP</span>
            <h2>Dòng Tiền &amp; Duyệt Nạp VietQR Napas</h2>
            <p>Giám sát dòng tiền vào, xác nhận chuyển khoản ngân hàng và cộng số dư ví cho thành viên nhanh chóng 24/7.</p>
          </div>
          <div class="admin-header-actions">
            <button type="button" class="btn btn-primary btn-sm" onclick="window.AdminModule.show('topups')">
              🔄 Làm Mới Dòng Tiền
            </button>
          </div>
        </div>

        <!-- KPI Metrics Grid -->
        <div class="admin-kpis-grid" style="grid-template-columns:repeat(auto-fit, minmax(200px, 1fr));margin-bottom:18px">
          <div class="admin-kpi-card">
            <div class="kpi-icon" style="color:var(--green)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:24px;height:24px"><circle cx="12" cy="12" r="10"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><line x1="12" y1="6" x2="12" y2="18"/></svg>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Tổng Tiền Nạp Thành Công</span>
              <b class="kpi-val" style="color:var(--green);font-size:18px">${moneyVnd(totalApprovedMoney)}</b>
              <span class="kpi-sub">${approvedCount} giao dịch đã duyệt thành công</span>
            </div>
          </div>
          <div class="admin-kpi-card" onclick="window.AdminModule.setTopupFilter('pending')" style="cursor:pointer">
            <div class="kpi-icon" style="color:var(--yellow)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:24px;height:24px"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Chờ Duyệt Tiền</span>
              <b class="kpi-val" style="color:${pendingCount > 0 ? 'var(--yellow)' : 'var(--text)'};font-size:18px">${pendingCount} Lệnh</b>
              <span class="kpi-sub">${pendingCount > 0 ? 'Cần xử lý cộng tiền' : 'Đã duyệt hết'}</span>
            </div>
          </div>
          <div class="admin-kpi-card">
            <div class="kpi-icon" style="color:var(--primary)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:24px;height:24px"><rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Tổng Số Lệnh Giao Dịch</span>
              <b class="kpi-val" style="font-size:18px">${topups.length} Lệnh</b>
              <span class="kpi-sub">Gồm nạp, hủy, từ chối</span>
            </div>
          </div>
        </div>

        <div class="admin-box" style="padding:16px 20px">
          <div class="admin-toolbar" style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between">
            <div class="admin-filters" style="display:flex;flex-wrap:wrap;gap:8px">
              <button type="button" class="admin-filter-chip ${AdminState.topupFilter.status === 'all' ? 'active' : ''}" onclick="window.AdminModule.setTopupFilter('all')">
                Tất Cả (${topups.length})
              </button>
              <button type="button" class="admin-filter-chip ${AdminState.topupFilter.status === 'pending' ? 'active' : ''}" onclick="window.AdminModule.setTopupFilter('pending')">
                ⏳ Chờ Duyệt (${pendingCount})
              </button>
              <button type="button" class="admin-filter-chip ${AdminState.topupFilter.status === 'approved' ? 'active' : ''}" onclick="window.AdminModule.setTopupFilter('approved')">
                ✅ Đã Duyệt (${approvedCount})
              </button>
              <button type="button" class="admin-filter-chip ${AdminState.topupFilter.status === 'rejected' ? 'active' : ''}" onclick="window.AdminModule.setTopupFilter('rejected')">
                ❌ Từ Chối (${rejectedCount})
              </button>
              <button type="button" class="admin-filter-chip ${AdminState.topupFilter.status === 'cancelled' ? 'active' : ''}" onclick="window.AdminModule.setTopupFilter('cancelled')">
                🚫 Đã Hủy (${cancelledCount})
              </button>
            </div>
            <div class="admin-search-box" style="min-width:260px;flex:1;max-width:380px">
              <span>🔍</span>
              <input type="text" id="adminTopupSearchInp" placeholder="Tìm theo mã #ID, khách, nội dung..." value="${esc(AdminState.topupFilter.search || '')}">
            </div>
          </div>

          <div class="admin-table-responsive" style="margin-top:14px">
            <table class="admin-table admin-table-mobile-card">
              <thead>
                <tr>
                  <th style="width:70px">Mã GD</th>
                  <th>Thời Gian</th>
                  <th>Khách Hàng</th>
                  <th>Số Tiền</th>
                  <th>Nội Dung Chuyển Khoản</th>
                  <th>Trạng Thái</th>
                  <th style="text-align:right">Thao Tác</th>
                </tr>
              </thead>
              <tbody id="adminTopupTableBody">
                <!-- Injected via filterAndRenderTopups() -->
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    const searchInp = $('#adminTopupSearchInp');
    searchInp?.addEventListener('input', () => {
      AdminState.topupFilter.search = searchInp.value.trim().toLowerCase();
      filterAndRenderTopups();
    });

    filterAndRenderTopups();
  }

  function setTopupFilter(st) {
    AdminState.topupFilter.status = st;
    $$('.admin-filter-chip').forEach(c => {
      c.classList.remove('active');
      const txt = c.textContent.toLowerCase();
      if (st === 'all' && txt.includes('tất cả')) c.classList.add('active');
      else if (st === 'pending' && txt.includes('chờ duyệt')) c.classList.add('active');
      else if (st === 'approved' && txt.includes('đã duyệt')) c.classList.add('active');
      else if (st === 'rejected' && txt.includes('từ chối')) c.classList.add('active');
      else if (st === 'cancelled' && txt.includes('đã hủy')) c.classList.add('active');
    });
    filterAndRenderTopups();
  }

  function filterAndRenderTopups() {
    const tbody = $('#adminTopupTableBody');
    if (!tbody) return;

    const { status, search } = AdminState.topupFilter;
    const topups = Array.isArray(AdminState.topupsCache) ? AdminState.topupsCache : [];
    const filtered = topups.filter(t => {
      if (status && status !== 'all') {
        if (status === 'approved' && !['approved', 'completed'].includes(t.status)) return false;
        if (status !== 'approved' && t.status !== status) return false;
      }
      if (!search) return true;
      const sId = String(t.id || '');
      const sUser = String(t.username || '').toLowerCase();
      const sNote = String(t.note || t.transfer_code || '').toLowerCase();
      const sAmt = String(t.amount || '');
      return sId.includes(search) || sUser.includes(search) || sNote.includes(search) || sAmt.includes(search);
    });

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:30px;color:var(--text-muted)">Không tìm thấy giao dịch dòng tiền nào</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered.map(t => {
      const isPending = t.status === 'pending';
      const isApproved = ['approved', 'completed'].includes(t.status);
      const isRejected = t.status === 'rejected';
      const isCancelled = t.status === 'cancelled';

      let statusBadge = `<span class="admin-badge badge-info">${esc(t.status || '—')}</span>`;
      if (isPending) {
        statusBadge = `<span class="admin-badge badge-warning">⏳ Chờ duyệt</span>`;
      } else if (isApproved) {
        statusBadge = `<span class="admin-badge badge-success">✅ Đã duyệt</span>`;
      } else if (isRejected) {
        statusBadge = `<span class="admin-badge badge-danger">❌ Đã từ chối</span>`;
      } else if (isCancelled) {
        statusBadge = `<span class="admin-badge" style="background:rgba(148,163,184,0.15);color:#94a3b8">🚫 Đã hủy</span>`;
      }

      return `
        <tr>
          <td data-label="Mã GD"><b style="font-family:var(--font-mono);color:var(--primary)">#${t.id}</b></td>
          <td data-label="Thời Gian"><small style="color:var(--text-muted);white-space:nowrap">${esc(t.created_at || '—')}</small></td>
          <td data-label="Khách Hàng"><b>${esc(t.username || 'Khách')}</b> (ID: ${t.user_id || '—'})</td>
          <td data-label="Số Tiền"><b style="color:var(--green);font-size:15px">${money(t.amount)}</b></td>
          <td data-label="Nội Dung"><span style="font-family:var(--font-mono);color:var(--primary);word-break:break-word">${esc(t.note || t.transfer_code || '—')}</span></td>
          <td data-label="Trạng Thái">${statusBadge}</td>
          <td data-label="Thao Tác" style="text-align:right">
            ${isPending ? `
              <div style="display:inline-flex;gap:6px">
                <button type="button" class="btn btn-primary btn-xs" onclick="window.AdminModule.approveTopup(${t.id}, ${t.amount}, '${esc(t.username)}')">✅ Duyệt</button>
                <button type="button" class="btn btn-ghost btn-xs" style="color:var(--red)" onclick="window.AdminModule.rejectTopup(${t.id})">❌ Từ Chối</button>
              </div>
            ` : `<small style="color:var(--text-dim);font-weight:600">${isApproved ? 'Đã cộng tiền' : 'Đã kết thúc'}</small>`}
          </td>
        </tr>
      `;
    }).join('');
  }

  async function approveTopup(id, amount, username) {
    if (!confirm(`Xác nhận DUYỆT NẠP ${money(amount)} cho tài khoản "${username}" (#${id})?`)) return;
    try {
      await api(`/api/admin/topups/${id}/approve`, { method: 'POST' });
      toast('Đã duyệt nạp tiền thành công!', 'success');
      showAdminDashboard('topups');
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  async function rejectTopup(id) {
    if (!confirm(`Xác nhận TỪ CHỐI nạp tiền giao dịch #${id}?`)) return;
    try {
      await api(`/api/admin/topups/${id}/reject`, { method: 'POST' });
      toast('Đã từ chối giao dịch nạp tiền.', 'info');
      showAdminDashboard('topups');
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  /**
   * =========================================================================
   * VIEW 5: USERS MANAGEMENT
   * =========================================================================
   */
  async function renderUsersView(target) {
    target.innerHTML = '<div class="loading" style="padding:40px;text-align:center">Đang tải danh sách thành viên…</div>';
    
    let users = [];
    try {
      const res = await api('/api/admin/users');
      if (Array.isArray(res)) {
        users = res;
      } else if (res && Array.isArray(res.users)) {
        users = res.users;
      }
    } catch (err) {
      target.innerHTML = `
        <div class="admin-box" style="text-align:center;padding:40px">
          <div style="font-size:36px;margin-bottom:10px">⚠️</div>
          <h3 style="color:var(--red);margin-bottom:8px">Có lỗi khi tải danh sách người dùng</h3>
          <p style="color:var(--text-muted);font-size:13px">${esc(err.message)}</p>
          <button type="button" class="btn btn-primary btn-sm" onclick="window.AdminModule.show('users')">Thử lại</button>
        </div>
      `;
      return;
    }

    try {
      const lb = await api('/api/admin/leaderboard?period=all').catch(() => null);
      if (lb && lb.topDepositors && Array.isArray(lb.topDepositors)) {
        const depMap = new Map();
        lb.topDepositors.forEach(d => {
          if (d && d.id) depMap.set(d.id, Number(d.total_deposited || 0));
        });
        users.forEach(u => {
          const dep = depMap.get(u.id);
          u.total_deposited = (dep !== undefined) ? dep : Number(u.total_deposited || u.total_deposit || 0);
          u.total_deposit = u.total_deposited;
        });
      }
    } catch (_) {}

    AdminState.usersCache = users;
    if (!AdminState.userFilter) AdminState.userFilter = { search: '', role: 'all' };

    target.innerHTML = `
      <div class="admin-dashboard-container">
        <div class="admin-header-box">
          <div class="admin-header-info">
            <span class="role-pill role-admin">👥 QUẢN LÝ THÀNH VIÊN</span>
            <h2>Danh Sách Người Dùng Shop</h2>
            <p>Tổng cộng: <b>${users.length}</b> tài khoản. Quản lý số dư, phân cấp bậc VIP, đổi vai trò và khóa tài khoản vi phạm.</p>
          </div>
        </div>

        <div class="admin-box" style="padding:16px 20px">
          <div class="admin-toolbar">
            <div class="admin-search-box">
              <span>🔍</span>
              <input type="text" id="adminUserSearchInp" placeholder="Tìm theo username, email, số điện thoại, ID..." value="${esc((AdminState.userFilter && AdminState.userFilter.search) || '')}">
            </div>
          </div>

          <div class="admin-table-responsive">
            <table class="admin-table admin-table-mobile-card">
              <thead>
                <tr>
                  <th style="width:60px">ID</th>
                  <th>Tài Khoản</th>
                  <th>Số Dư Ví</th>
                  <th>Tổng Nạp</th>
                  <th>Vai Trò</th>
                  <th>Trạng Thái</th>
                  <th style="text-align:right">Thao Tác</th>
                </tr>
              </thead>
              <tbody id="adminUserTableBody">
                <!-- Injected via filterAndRenderUsers() -->
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    const searchInp = $('#adminUserSearchInp');
    searchInp?.addEventListener('input', () => {
      AdminState.userFilter.search = searchInp.value.trim().toLowerCase();
      filterAndRenderUsers();
    });

    filterAndRenderUsers();
  }

  function filterAndRenderUsers() {
    const tbody = $('#adminUserTableBody');
    if (!tbody) return;

    const search = String((AdminState.userFilter && AdminState.userFilter.search) || '').trim().toLowerCase();
    const users = Array.isArray(AdminState.usersCache) ? AdminState.usersCache : [];

    const filtered = users.filter(u => {
      if (!u) return false;
      if (!search) return true;
      const un = String(u.username || '').toLowerCase();
      const em = String(u.email || '').toLowerCase();
      const ph = String(u.phone || '').toLowerCase();
      const idStr = String(u.id || '');
      return un.includes(search) || em.includes(search) || ph.includes(search) || idStr === search;
    });

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:30px;color:var(--text-muted)">Không tìm thấy người dùng nào</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered.map(u => `
      <tr>
        <td data-label="ID"><b style="font-family:var(--font-mono);color:var(--primary)">#${u.id}</b></td>
        <td data-label="Tài Khoản">
          <b>${esc(u.username)}</b>
          ${u.email ? `<div style="font-size:11px;color:var(--text-muted)">${esc(u.email)}</div>` : ''}
        </td>
        <td data-label="Số Dư Ví"><b style="color:var(--green)">${moneyVnd(u.balance)}</b></td>
        <td data-label="Tổng Nạp"><b style="color:var(--text)">${money(u.total_deposited || u.total_deposit || 0)}</b></td>
        <td data-label="Vai Trò">
          <select class="input" style="padding:4px 8px;font-size:11.5px;background:var(--panel)" onchange="window.AdminModule.updateUserRole(${u.id}, this.value)">
            <option value="user" ${u.role === 'user' ? 'selected' : ''}>Khách thường</option>
            <option value="shop_admin" ${u.role === 'shop_admin' ? 'selected' : ''}>Quản Trị Shop</option>
            <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Tổng Quản Trị</option>
          </select>
        </td>
        <td data-label="Trạng Thái">
          <button type="button" class="admin-badge ${u.is_blocked ? 'badge-danger' : 'badge-success'}" style="cursor:pointer;border:none" onclick="window.AdminModule.toggleUserBlock(${u.id}, ${Boolean(u.is_blocked)})">
            ${u.is_blocked ? '🔒 Đã Khóa' : '🟢 Hoạt Động'}
          </button>
        </td>
        <td data-label="Thao Tác" style="text-align:right">
          <button type="button" class="btn btn-ghost btn-xs btn-admin-adjust-bal" data-id="${u.id}" data-username="${esc(u.username)}" data-balance="${u.balance || 0}">💰 Cộng/Trừ Tiền</button>
        </td>
      </tr>
    `).join('');

    tbody.querySelectorAll('.btn-admin-adjust-bal').forEach(btn => {
      btn.onclick = () => {
        openAdjustBalanceModal(Number(btn.dataset.id), btn.dataset.username, Number(btn.dataset.balance || 0));
      };
    });
  }

  function openAdjustBalanceModal(userId, username, currentBalance) {
    openModal(`
      <div class="admin-modal-custom" style="max-width:500px !important">
        <div class="modal-head" style="margin-bottom:16px">
          <div style="font-size:18px;font-weight:800;color:var(--text);display:flex;align-items:center;gap:8px">
            <span>💰</span> Điều Chỉnh Số Dư: ${esc(username)}
          </div>
          <p style="font-size:12.5px;color:var(--text-muted);margin:3px 0 0">Số dư hiện tại: <b style="color:var(--green)">${moneyVnd(currentBalance)}</b></p>
        </div>

        <form id="adjustBalanceForm" class="form" style="display:flex;flex-direction:column;gap:14px">
          <div class="admin-field">
            <label>Hành Động</label>
            <select name="action" class="input">
              <option value="add">➕ Cộng thêm tiền vào ví</option>
              <option value="subtract">➖ Trừ bớt tiền khỏi ví</option>
              <option value="set">🔁 Đặt số dư mới chính xác</option>
            </select>
          </div>
          <div class="admin-field">
            <label>Số Tiền (VND) (*)</label>
            <input type="number" name="amount" required min="1000" step="1000" placeholder="100000">
          </div>
          <div class="admin-field">
            <label>Lý Do Thay Đổi (*)</label>
            <input type="text" name="reason" required placeholder="Ví dụ: Nạp bù sự kiện, hoàn tiền đơn hàng #12...">
          </div>

          <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:10px">
            <button type="button" class="btn btn-ghost" onclick="window.AdminModule.closeModal()">Hủy Bỏ</button>
            <button type="submit" class="btn btn-primary" id="btnConfirmAdjustBalance">Xác Nhận ↗</button>
          </div>
        </form>
      </div>
    `);

    $('#adjustBalanceForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const f = new FormData(e.target);
      const action = f.get('action');
      const amount = Number(f.get('amount'));
      let newBalance = currentBalance;
      if (action === 'add') newBalance += amount;
      else if (action === 'subtract') newBalance = Math.max(0, newBalance - amount);
      else newBalance = amount;

      const btn = $('#btnConfirmAdjustBalance');
      if (btn) { btn.disabled = true; btn.textContent = 'Đang xử lý…'; }

      try {
        await api(`/api/admin/users/${userId}`, {
          method: 'PATCH',
          body: { balance: newBalance, reason: f.get('reason') }
        });
        toast('Đã cập nhật số dư thành công!', 'success');
        closeModal();
        showAdminDashboard('users');
      } catch (err) {
        toast(err.message, 'error');
        if (btn) { btn.disabled = false; btn.textContent = 'Xác Nhận ↗'; }
      }
    });
  }

  async function updateUserRole(id, role) {
    try {
      await api(`/api/admin/users/${id}`, {
        method: 'PATCH',
        body: { role }
      });
      toast('Đã cập nhật vai trò người dùng.', 'success');
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  async function toggleUserBlock(id, currentBlocked) {
    const nextState = !currentBlocked;
    if (!confirm(`Bạn có chắc muốn ${nextState ? 'KHÓA' : 'MỞ KHÓA'} tài khoản này?`)) return;
    try {
      await api(`/api/admin/users/${id}`, {
        method: 'PATCH',
        body: { is_blocked: nextState ? 1 : 0 }
      });
      toast(`Đã ${nextState ? 'khóa' : 'mở khóa'} tài khoản.`, 'success');
      showAdminDashboard('users');
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  /**
   * =========================================================================
   * VIEW 6: CARD (ĐỔI THẺ CÀO & API GẠCH THẺ THESIEURE)
   * =========================================================================
   */
  async function renderCardView(target) {
    target.innerHTML = '<div class="loading" style="padding:40px;text-align:center">Đang tải cấu hình cổng gạch thẻ…</div>';
    let cfg = {};
    let orders = [];
    try {
      const [cfgRes, ordRes] = await Promise.all([
        api('/api/admin/card/config'),
        api('/api/admin/card/orders').catch(() => ({ orders: [] }))
      ]);
      cfg = cfgRes || {};
      orders = ordRes.orders || (Array.isArray(ordRes) ? ordRes : []);
    } catch (err) {
      console.error('Failed to load card view:', err);
      target.innerHTML = `
        <div class="admin-dashboard-container">
          <div class="admin-box" style="padding:32px;text-align:center">
            <div style="font-size:32px;margin-bottom:12px">⚠️</div>
            <div style="font-size:16px;font-weight:700;color:var(--danger)">Có lỗi khi tải cấu hình thẻ cào</div>
            <p style="color:var(--text-muted);margin:8px 0 16px">${esc(err.message || 'Lỗi mạng hoặc máy chủ')}</p>
            <button type="button" class="btn btn-primary btn-sm" onclick="window.AdminModule.show('card')">🔄 Thử Lại</button>
          </div>
        </div>
      `;
      return;
    }

    const stats = cfg.stats || {
      totalOrders: orders.length,
      pendingOrders: orders.filter(o => o.status === 99 || o.status === 'pending').length,
      successOrders: orders.filter(o => o.status === 1 || o.status === 2 || o.status === 'completed').length,
      totalReceived: orders.filter(o => o.status === 1 || o.status === 2 || o.status === 'completed').reduce((sum, o) => sum + Number(o.receive_amount || 0), 0)
    };

    target.innerHTML = `
      <div class="admin-dashboard-container">
        <!-- Header Strip -->
        <div class="admin-header-box">
          <div class="admin-header-info">
            <span class="role-pill role-admin">💳 CỔNG ĐỔI THẺ CÀO &amp; API GẠCH THẺ</span>
            <h2>Cấu Hình API TheSieuRe &amp; Lịch Sử Đổi Thẻ</h2>
            <p>Tích hợp API gạch thẻ cào tự động 24/7 (TheSieuRe.com), tự động cập nhật chiết khấu nhà mạng và cộng tiền ví.</p>
          </div>
          <div class="admin-header-actions">
            <button type="button" class="btn btn-primary btn-sm" onclick="window.AdminModule.show('card')">🔄 Làm Mới</button>
          </div>
        </div>

        <!-- KPI Metrics Grid -->
        <div class="admin-kpis-grid" style="grid-template-columns:repeat(auto-fit, minmax(170px, 1fr));margin-bottom:18px">
          <div class="admin-kpi-card">
            <div class="kpi-icon" style="color:${cfg.enabled ? 'var(--green)' : 'var(--danger)'}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:24px;height:24px"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Trạng Thái Cổng</span>
              <b class="kpi-val" style="font-size:15px">${cfg.enabled ? '<span style="color:var(--green)">Đang Hoạt Động</span>' : '<span style="color:var(--danger)">Tạm Dừng</span>'}</b>
              <span class="kpi-sub">API: ${esc(cfg.apiUrl || 'thesieure.com')}</span>
            </div>
          </div>
          <div class="admin-kpi-card">
            <div class="kpi-icon" style="color:var(--primary)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:24px;height:24px"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">% Lời Shop Thêm</span>
              <b class="kpi-val" style="font-size:18px;color:var(--primary)">+${cfg.profitPercent ?? 0}%</b>
              <span class="kpi-sub">Cộng vào chiết khấu</span>
            </div>
          </div>
          <div class="admin-kpi-card">
            <div class="kpi-icon" style="color:var(--yellow)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:24px;height:24px"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Thẻ Chờ Duyệt</span>
              <b class="kpi-val" style="color:${stats.pendingOrders > 0 ? 'var(--yellow)' : 'var(--text)'};font-size:18px">${stats.pendingOrders} Đơn</b>
              <span class="kpi-sub">${stats.pendingOrders > 0 ? 'Cần đối soát' : 'Đã duyệt hết'}</span>
            </div>
          </div>
          <div class="admin-kpi-card">
            <div class="kpi-icon" style="color:var(--green)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:24px;height:24px"><rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Tiền Duyệt Nạp Vào Ví</span>
              <b class="kpi-val" style="color:var(--green);font-size:16px">${moneyVnd(stats.totalReceived || 0)}</b>
              <span class="kpi-sub">${stats.successOrders || 0} thẻ nạp đúng</span>
            </div>
          </div>
        </div>

        <!-- Webhook Callback URL Box -->
        <div class="admin-box" style="margin-bottom:18px;background:var(--bg-subtle);border:1px solid var(--border)">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
            <div>
              <div style="font-size:12px;font-weight:700;color:var(--primary);text-transform:uppercase;display:flex;align-items:center;gap:6px">
                <span>🔗</span> URL Webhook Callback (Dán vào mục URL Callback trên TheSieuRe):
              </div>
              <div style="font-family:var(--font-mono);font-size:13px;color:var(--text);margin-top:4px;word-break:break-all" id="cardWebhookDisplay">${esc(cfg.callbackUrl || '')}</div>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" onclick="window.AdminModule.copyText('${esc(cfg.callbackUrl || '')}', 'URL Webhook thẻ cào')">📋 Sao Chép Link</button>
          </div>
        </div>

        <!-- Config Box -->
        <div class="admin-box" style="margin-bottom:18px">
          <div class="admin-box-title" style="margin-bottom:14px">⚙️ Cấu Hình Kết Nối API TheSieuRe.com</div>
          <form id="adminCardConfigForm" class="form" style="display:flex;flex-direction:column;gap:14px">
            <div class="admin-form-grid">
              <div class="admin-field">
                <label style="display:flex;justify-content:space-between;align-items:center">
                  <span>Partner ID (Mã đối tác TheSieuRe)</span>
                  ${cfg.partnerId ? '<span class="admin-badge badge-success" style="font-size:11px">✅ Đã có Partner ID</span>' : '<span class="admin-badge badge-warning" style="font-size:11px">⚠️ Chưa có ID</span>'}
                </label>
                <input type="text" name="partnerId" value="${esc(cfg.partnerId || '')}" placeholder="Ví dụ: 85720273899" autocomplete="off" required>
              </div>
              <div class="admin-field">
                <label style="display:flex;justify-content:space-between;align-items:center">
                  <span>Partner Key (Khóa bí mật API TheSieuRe)</span>
                  ${cfg.hasKey ? '<span class="admin-badge badge-success" style="font-size:11px">✅ Đã kết nối API Key</span>' : '<span class="admin-badge badge-warning" style="font-size:11px">⚠️ Chưa có API Key</span>'}
                </label>
                <input type="text" name="partnerKey" value="${cfg.hasKey ? '••••••••••••••••••••••••••••••••' : ''}" placeholder="${cfg.hasKey ? '•••••••••••••••••••••••••••••••• (Đã lưu - để trống nếu không đổi)' : 'Dán Partner Key từ thesieure.com'}" autocomplete="off">
                <small style="color:var(--text-muted);font-size:11px">
                  ${cfg.hasKey ? '🔒 Khóa API cũ vẫn được lưu an toàn 100% trong hệ thống. Để nguyên nếu không đổi, chỉ nhập key mới khi cần thay thế.' : 'Lấy Partner Key tại thesieure.com/merchant/list.'}
                </small>
              </div>
              <div class="admin-field">
                <label>API Endpoint URL</label>
                <input type="text" name="apiUrl" value="${esc(cfg.apiUrl || 'https://thesieure.com')}" placeholder="https://thesieure.com">
              </div>
              <div class="admin-field">
                <label>Phần Trăm Ăn Lời Của Shop (%)</label>
                <input type="number" name="profitPercent" value="${cfg.profitPercent ?? 0}" step="0.5" min="0" max="50">
              </div>
              <div class="admin-field">
                <label>Trạng Thái Cổng Đổi Thẻ</label>
                <select name="enabled" class="input">
                  <option value="1" ${cfg.enabled ? 'selected' : ''}>✅ Đang Bật Hoạt Động (Nhận thẻ)</option>
                  <option value="0" ${!cfg.enabled ? 'selected' : ''}>⛔ Tạm Dừng / Bảo Trì</option>
                </select>
              </div>
              <div class="admin-field">
                <label>Ghi Chú Hiển Thị Cho Khách</label>
                <input type="text" name="note" value="${esc(cfg.note || 'Chiết khấu cập nhật tự động từ cổng gạch thẻ')}">
              </div>
            </div>
            <div style="display:flex;justify-content:flex-end">
              <button type="submit" class="btn btn-primary btn-sm" id="btnSaveCardConfig">Lưu Cấu Hình API Thẻ Cào ↗</button>
            </div>
          </form>
        </div>

        <!-- Orders Table -->
        <div class="admin-box">
          <div class="admin-box-title" style="margin-bottom:14px">📋 Lịch Sử Đổi Thẻ Cào (${orders.length} Đơn)</div>
          <div class="admin-table-responsive">
            <table class="admin-table admin-table-mobile-card">
              <thead>
                <tr>
                  <th style="width:70px">Mã Đơn</th>
                  <th>Thời Gian</th>
                  <th>Khách Hàng</th>
                  <th>Nhà Mạng</th>
                  <th>Mệnh Giá Khai</th>
                  <th>Thực Nhận</th>
                  <th>Mã Thẻ / Seri</th>
                  <th>Trạng Thái</th>
                  <th style="text-align:right">Thao Tác</th>
                </tr>
              </thead>
              <tbody>
                ${orders.length > 0 ? orders.map(o => {
                  const isSuccess = o.status === 1 || o.status === 2 || o.status === 'completed';
                  const isPending = o.status === 99 || o.status === 'pending';
                  const statusBadge = isSuccess
                    ? '<span class="admin-badge badge-success">✅ Thành công</span>'
                    : (isPending ? '<span class="admin-badge badge-warning">⏳ Chờ duyệt</span>' : '<span class="admin-badge badge-danger">❌ Thẻ sai / Lỗi</span>');
                  return `
                    <tr>
                      <td data-label="Mã Đơn"><b style="font-family:var(--font-mono);color:var(--primary)">#${o.id}</b></td>
                      <td data-label="Thời Gian"><small style="color:var(--text-muted);white-space:nowrap">${esc(o.created_at || '—')}</small></td>
                      <td data-label="Khách Hàng"><b>${esc(o.username || o.user_id || 'Khách')}</b></td>
                      <td data-label="Nhà Mạng"><span class="admin-badge badge-info">${esc(o.telco || 'Thẻ')}</span></td>
                      <td data-label="Mệnh Giá Khai"><b style="color:var(--text)">${money(o.declared_value || o.amount)}</b></td>
                      <td data-label="Thực Nhận"><b style="color:var(--green)">${money(o.receive_amount || 0)}</b></td>
                      <td data-label="Mã / Seri"><small style="font-family:var(--font-mono)">${esc(o.masked_code || o.code || '—')}<br>${esc(o.masked_serial || o.serial || '—')}</small></td>
                      <td data-label="Trạng Thái">${statusBadge}</td>
                      <td data-label="Thao Tác" style="text-align:right">
                        ${isPending ? `
                          <button type="button" class="btn btn-primary btn-xs" onclick="window.AdminModule.approveCardOrder(${o.id})">✅ Duyệt</button>
                        ` : '<small style="color:var(--text-dim)">Đã xử lý</small>'}
                      </td>
                    </tr>
                  `;
                }).join('') : '<tr><td colspan="9" style="text-align:center;padding:24px;color:var(--text-muted)">Chưa có đơn đổi thẻ cào nào trên hệ thống</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    $('#adminCardConfigForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const f = new FormData(e.target);
      const btn = $('#btnSaveCardConfig');
      if (btn) { btn.disabled = true; btn.textContent = 'Đang lưu…'; }
      const rawKey = (f.get('partnerKey') || '').trim();
      const partnerKey = (rawKey && !rawKey.startsWith('•••')) ? rawKey : undefined;
      try {
        await api('/api/admin/card/config', {
          method: 'POST',
          body: {
            apiUrl: f.get('apiUrl'),
            partnerId: f.get('partnerId'),
            partnerKey,
            enabled: f.get('enabled') === '1',
            profitPercent: Number(f.get('profitPercent') || 0),
            note: f.get('note')
          }
        });
        toast('Đã lưu cấu hình API đổi thẻ cào thành công!', 'success');
        showAdminDashboard('card');
      } catch (err) {
        toast(err.message, 'error');
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'Lưu Cấu Hình API Thẻ Cào ↗'; }
      }
    });
  }

  async function approveCardOrder(id) {
    if (!confirm(`Xác nhận duyệt thủ công thẻ cào đơn #${id}?`)) return;
    try {
      await api(`/api/admin/card/orders/${id}/approve`, { method: 'POST' });
      toast('Đã duyệt đơn thẻ thành công!', 'success');
      showAdminDashboard('card');
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  /**
   * =========================================================================
   * VIEW 7: BANK & VIETQR SETTINGS (CÀI ĐẶT NGÂN HÀNG & API WEBHOOK SEPAY)
   * =========================================================================
   */
  async function renderBankView(target) {
    target.innerHTML = '<div class="loading" style="padding:40px;text-align:center">Đang tải cài đặt ngân hàng &amp; API…</div>';
    let cfg = {};
    try {
      cfg = await api('/api/admin/bank-settings');
    } catch (err) {
      console.error('Failed to load bank settings:', err);
      target.innerHTML = `
        <div class="admin-dashboard-container">
          <div class="admin-box" style="padding:32px;text-align:center">
            <div style="font-size:32px;margin-bottom:12px">⚠️</div>
            <div style="font-size:16px;font-weight:700;color:var(--danger)">Có lỗi khi tải cấu hình ngân hàng</div>
            <p style="color:var(--text-muted);margin:8px 0 16px">${esc(err.message || 'Lỗi mạng hoặc máy chủ')}</p>
            <button type="button" class="btn btn-primary btn-sm" onclick="window.AdminModule.show('bank')">🔄 Thử Lại</button>
          </div>
        </div>
      `;
      return;
    }

    const banksList = [
      { id: 'MB', name: 'MBBank (Ngân Hàng Quân Đội)' },
      { id: 'VCB', name: 'Vietcombank (Ngoại Thương Việt Nam)' },
      { id: 'TCB', name: 'Techcombank (Kỹ Thương Việt Nam)' },
      { id: 'ICB', name: 'VietinBank (Công Thương Việt Nam)' },
      { id: 'BIDV', name: 'BIDV (Đầu Tư & Phát Triển)' },
      { id: 'ACB', name: 'ACB (Ngân Hàng Á Châu)' },
      { id: 'VPB', name: 'VPBank (Việt Nam Thịnh Vượng)' },
      { id: 'TPB', name: 'TPBank (Tiên Phong)' },
      { id: 'STB', name: 'Sacombank (Sài Gòn Thương Tín)' },
      { id: 'HDB', name: 'HDBank (Phát Triển TP.HCM)' },
      { id: 'VIB', name: 'VIB (Quốc Tế Việt Nam)' },
      { id: 'SHB', name: 'SHB (Sài Gòn - Hà Nội)' },
      { id: 'OCB', name: 'OCB (Phương Đông)' },
      { id: 'MSB', name: 'MSB (Hàng Hải Việt Nam)' }
    ];

    const currentBankId = (cfg.BANK_ID || 'MB').toUpperCase();

    target.innerHTML = `
      <div class="admin-dashboard-container">
        <div class="admin-header-box">
          <div class="admin-header-info">
            <span class="role-pill role-admin">🏦 NGÂN HÀNG &amp; NẠP TIỀN VIETQR</span>
            <h2>Cài Đặt Tài Khoản Bank &amp; API Webhook SePay</h2>
            <p>Cấu hình tài khoản ngân hàng nhận tiền nạp qua VietQR và kết nối API Webhook tự động cộng số dư ví trong 3 giây.</p>
          </div>
          <div class="admin-header-actions">
            <button type="button" class="btn btn-primary btn-sm" onclick="window.AdminModule.show('bank')">🔄 Làm Mới</button>
          </div>
        </div>

        <!-- KPI Status Cards -->
        <div class="admin-kpis-grid" style="grid-template-columns:repeat(auto-fit, minmax(200px, 1fr));margin-bottom:18px">
          <div class="admin-kpi-card">
            <div class="kpi-icon" style="color:var(--green)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:24px;height:24px"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Trạng Thái API Token</span>
              <b class="kpi-val" style="font-size:15px">${cfg.has_bank_token ? '<span style="color:var(--green)">Đang Kết Nối SePay</span>' : '<span style="color:var(--danger)">Chưa Có Token</span>'}</b>
              <span class="kpi-sub">Cổng: ${esc(cfg.BANK_API_PROVIDER || 'SePay')}</span>
            </div>
          </div>
          <div class="admin-kpi-card">
            <div class="kpi-icon" style="color:var(--primary)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:24px;height:24px"><rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Số Tài Khoản Nhận</span>
              <b class="kpi-val" style="font-size:16px;font-family:var(--font-mono);color:var(--primary)">${esc(cfg.BANK_ACCOUNT || '—')}</b>
              <span class="kpi-sub">${esc(cfg.BANK_NAME || 'MBBank')} - ${esc(cfg.BANK_ACCOUNT_NAME || '')}</span>
            </div>
          </div>
          <div class="admin-kpi-card">
            <div class="kpi-icon" style="color:var(--yellow)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:24px;height:24px"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Tự Động Duyệt Tiền</span>
              <b class="kpi-val" style="font-size:15px">${cfg.BANK_AUTO_APPROVE ? '<span style="color:var(--green)">Bật Tự Động 24/7</span>' : '<span style="color:var(--yellow)">Duyệt Thủ Công</span>'}</b>
              <span class="kpi-sub">Cú pháp: ${esc(cfg.BANK_TRANSFER_PREFIX || 'napshop')} [user]</span>
            </div>
          </div>
        </div>

        <!-- Webhook Display Box -->
        <div class="admin-box" style="margin-bottom:18px;background:var(--bg-subtle);border:1px solid var(--border)">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
            <div>
              <div style="font-size:12px;font-weight:700;color:var(--primary);text-transform:uppercase;display:flex;align-items:center;gap:6px">
                <span>⚡</span> URL Webhook SePay (Dán vào mục Webhook trên my.sepay.vn):
              </div>
              <div style="font-family:var(--font-mono);font-size:13px;color:var(--text);margin-top:4px;word-break:break-all" id="bankWebhookDisplay">${esc(cfg.webhookUrl || '')}</div>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" onclick="window.AdminModule.copyText('${esc(cfg.webhookUrl || '')}', 'Link Webhook SePay')">📋 Sao Chép Link</button>
          </div>
        </div>

        <form id="adminBankSettingsForm" class="form" style="display:flex;flex-direction:column;gap:18px">
          <!-- Box 1: Thông tin tài khoản -->
          <div class="admin-box">
            <div class="admin-box-title" style="margin-bottom:14px">🏦 Thông Tin Tài Khoản Ngân Hàng Nhận Tiền VietQR</div>
            <div class="admin-form-grid">
              <div class="admin-field">
                <label>Ngân Hàng Nhận Tiền</label>
                <select name="BANK_ID" class="input" id="bankIdSelect">
                  ${banksList.map(b => `<option value="${b.id}" ${b.id === currentBankId ? 'selected' : ''}>${b.name}</option>`).join('')}
                </select>
              </div>
              <div class="admin-field">
                <label>Tên Ngân Hàng (Hiển Thị)</label>
                <input type="text" name="BANK_NAME" id="bankNameInput" value="${esc(cfg.BANK_NAME || 'MBBank')}" placeholder="MBBank">
              </div>
              <div class="admin-field">
                <label>Số Tài Khoản Ngân Hàng</label>
                <input type="text" name="BANK_ACCOUNT" value="${esc(cfg.BANK_ACCOUNT || '')}" placeholder="Ví dụ: 1234567890" required>
              </div>
              <div class="admin-field">
                <label>Tên Chủ Tài Khoản (In hoa không dấu)</label>
                <input type="text" name="BANK_ACCOUNT_NAME" value="${esc(cfg.BANK_ACCOUNT_NAME || '')}" placeholder="NGUYEN KHOI" required>
              </div>
              <div class="admin-field">
                <label>Tiền Tố Cú Pháp Nạp Tiền (Prefix)</label>
                <input type="text" name="BANK_TRANSFER_PREFIX" value="${esc(cfg.BANK_TRANSFER_PREFIX || 'napshop')}" placeholder="napshop">
                <small style="color:var(--text-muted);font-size:11px">Khách chuyển: <code>[prefix] [username]</code> (ví dụ: <b>${esc(cfg.BANK_TRANSFER_PREFIX || 'napshop')} admin</b>)</small>
              </div>
            </div>
          </div>

          <!-- Box 2: Cấu hình API Webhook -->
          <div class="admin-box">
            <div class="admin-box-title" style="margin-bottom:14px">⚡ Cấu Hình API SePay / Webhook Tự Động Cộng Tiền</div>
            <div class="admin-form-grid">
              <div class="admin-field">
                <label>Cổng Dịch Vụ API</label>
                <select name="BANK_API_PROVIDER" class="input">
                  <option value="SePay" ${cfg.BANK_API_PROVIDER === 'SePay' ? 'selected' : ''}>SePay (Khuyên dùng - Nhanh 24/7)</option>
                  <option value="Casso" ${cfg.BANK_API_PROVIDER === 'Casso' ? 'selected' : ''}>Casso</option>
                  <option value="VietQR" ${cfg.BANK_API_PROVIDER === 'VietQR' ? 'selected' : ''}>VietQR Pro</option>
                </select>
              </div>
              <div class="admin-field">
                <label style="display:flex;justify-content:space-between;align-items:center">
                  <span>API Key / Token SePay</span>
                  ${cfg.has_bank_token ? `<span class="admin-badge badge-success" style="font-size:11px">✅ Đã có Token (${esc(cfg.BANK_API_TOKEN || '••••••••')})</span>` : '<span class="admin-badge badge-warning" style="font-size:11px">⚠️ Chưa có Token</span>'}
                </label>
                <input type="text" name="BANK_API_TOKEN" value="${cfg.has_bank_token ? (cfg.BANK_API_TOKEN || '••••••••••••••••') : ''}" placeholder="${cfg.has_bank_token ? (cfg.BANK_API_TOKEN || '••••••••') + ' (Đã lưu - để trống nếu không đổi)' : 'Dán mã API Token từ my.sepay.vn'}" autocomplete="off">
                <small style="color:var(--text-muted);font-size:11px">
                  ${cfg.has_bank_token ? `🔒 Token SePay cũ của bạn (kết thúc bằng <b>${esc(cfg.BANK_API_TOKEN ? cfg.BANK_API_TOKEN.slice(-4) : '****')}</b>) đang hoạt động bình thường 100%. Để nguyên nếu không đổi.` : 'Lấy API Token tại my.sepay.vn mục Tích hợp Webhook / API.'}
                </small>
              </div>
              <div class="admin-field">
                <label>Cơ Chế Duyệt Tiền Vào Ví</label>
                <select name="BANK_AUTO_APPROVE" class="input">
                  <option value="1" ${cfg.BANK_AUTO_APPROVE ? 'selected' : ''}>⚡ Tự Động Cộng Số Dư Ngay Lập Tức (3 Giây)</option>
                  <option value="0" ${!cfg.BANK_AUTO_APPROVE ? 'selected' : ''}>⏳ Duyệt Thủ Công (Chờ Admin bấm duyệt)</option>
                </select>
              </div>
            </div>

            <div style="margin-top:16px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
              <button type="button" class="btn btn-ghost btn-sm" onclick="window.AdminModule.openTestBankWebhookModal()">🧪 Test Thử Webhook Nạp Tiền</button>
              <button type="submit" class="btn btn-primary btn-sm" id="btnSaveBankSettings">Lưu Cài Đặt Ngân Hàng &amp; API ↗</button>
            </div>
          </div>
        </form>
      </div>
    `;

    // Sync bank name with bank ID
    $('#bankIdSelect')?.addEventListener('change', e => {
      const selected = banksList.find(b => b.id === e.target.value);
      const nameInput = $('#bankNameInput');
      if (selected && nameInput) {
        nameInput.value = selected.id === 'MB' ? 'MBBank' : selected.id;
      }
    });

    $('#adminBankSettingsForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const f = new FormData(e.target);
      const btn = $('#btnSaveBankSettings');
      if (btn) { btn.disabled = true; btn.textContent = 'Đang lưu…'; }
      const rawToken = (f.get('BANK_API_TOKEN') || '').trim();
      const bankToken = (rawToken && !rawToken.startsWith('•••')) ? rawToken : undefined;
      try {
        await api('/api/admin/bank-settings', {
          method: 'POST',
          body: {
            BANK_ID: f.get('BANK_ID'),
            BANK_NAME: f.get('BANK_NAME'),
            BANK_ACCOUNT: f.get('BANK_ACCOUNT'),
            BANK_ACCOUNT_NAME: f.get('BANK_ACCOUNT_NAME'),
            BANK_TRANSFER_PREFIX: f.get('BANK_TRANSFER_PREFIX'),
            BANK_API_PROVIDER: f.get('BANK_API_PROVIDER'),
            BANK_API_TOKEN: bankToken,
            BANK_AUTO_APPROVE: f.get('BANK_AUTO_APPROVE') === '1'
          }
        });
        toast('Đã lưu cấu hình Ngân Hàng & API Webhook thành công!', 'success');
        showAdminDashboard('bank');
      } catch (err) {
        toast(err.message, 'error');
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'Lưu Cài Đặt Ngân Hàng & API ↗'; }
      }
    });
  }

  function openTestBankWebhookModal() {
    openModal(`
      <div class="admin-modal-custom">
        <div class="modal-head" style="margin-bottom:14px">
          <div style="font-size:17px;font-weight:800;color:var(--text);display:flex;align-items:center;gap:8px">
            <span>🧪</span> Giả Lập Gửi Webhook Nạp Tiền
          </div>
          <p style="font-size:12.5px;color:var(--text-muted);margin:3px 0 0">Mô phỏng máy chủ ngân hàng gửi tin báo biến động số dư thành công vào hệ thống.</p>
        </div>
        <form id="adminMockWebhookForm" class="form" style="display:flex;flex-direction:column;gap:12px">
          <div class="admin-field">
            <label>Tên Người Dùng Nhận Tiền (Username)</label>
            <input type="text" name="username" placeholder="Nhập username" value="${esc((getCurrentUser() || {}).username || 'admin')}" required>
          </div>
          <div class="admin-field">
            <label>Số Tiền Nạp Thử Nghiệm (VNĐ)</label>
            <input type="number" name="amount" value="50000" step="10000" min="10000" required>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:10px">
            <button type="button" class="btn btn-ghost btn-sm" onclick="window.AdminModule.closeModal()">Hủy</button>
            <button type="submit" class="btn btn-primary btn-sm" id="btnSubmitMockWebhook">Bắn Webhook Ngay ⚡</button>
          </div>
        </form>
      </div>
    `);

    $('#adminMockWebhookForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const f = new FormData(e.target);
      const btn = $('#btnSubmitMockWebhook');
      if (btn) { btn.disabled = true; btn.textContent = 'Đang bắn test…'; }
      try {
        const res = await api('/api/admin/test-bank-webhook', {
          method: 'POST',
          body: {
            username: f.get('username'),
            amount: Number(f.get('amount'))
          }
        });
        toast(res.message || 'Đã gửi test Webhook thành công! Số dư đã được cộng.', 'success');
        closeModal();
        const u = await api('/api/me');
        if (u && u.user && typeof window.updateUser === 'function') window.updateUser(u.user);
      } catch (err) {
        toast(err.message, 'error');
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'Bắn Webhook Ngay ⚡'; }
      }
    });
  }

  async function testBankWebhook() {
    openTestBankWebhookModal();
  }

  /**
   * =========================================================================
   * VIEW 8: LEADERBOARD (BẢNG XẾP HẠNG)
   * =========================================================================
   */
  async function renderLeaderboardView(target) {
    target.innerHTML = '<div class="loading" style="padding:40px;text-align:center">Đang tải bảng xếp hạng…</div>';
    const lb = await api('/api/admin/leaderboard');

    target.innerHTML = `
      <div class="admin-dashboard-container">
        <div class="admin-header-box">
          <div class="admin-header-info">
            <span class="role-pill role-admin">🏆 XẾP HẠNG &amp; VINH DANH</span>
            <h2>Bảng Xếp Hạng Khách Hàng</h2>
            <p>Vinh danh Top khách hàng nạp tiền và chi tiêu lớn nhất trong hệ sinh thái NKhoi.</p>
          </div>
        </div>

        <div class="admin-box">
          <div class="admin-table-responsive">
            <table class="admin-table admin-table-mobile-card">
              <thead>
                <tr>
                  <th style="width:70px">Hạng</th>
                  <th>Khách Hàng</th>
                  <th>Tổng Nạp Tích Lũy</th>
                  <th>Tổng Chi Tiêu</th>
                  <th>Số Dư Ví</th>
                </tr>
              </thead>
              <tbody>
                ${(lb.topDepositors || lb.users || []).slice(0, 15).map((u, idx) => {
                  const medal = idx === 0 ? '🥇 Top 1' : (idx === 1 ? '🥈 Top 2' : (idx === 2 ? '🥉 Top 3' : `#${idx + 1}`));
                  return `
                    <tr>
                      <td data-label="Hạng"><b style="font-size:15px;color:${idx < 3 ? '#fbbf24' : 'var(--text-muted)'}">${medal}</b></td>
                      <td data-label="Khách Hàng"><b>${esc(u.username)}</b></td>
                      <td data-label="Tổng Nạp"><b style="color:var(--green)">${money(u.total_deposited || u.total_deposit || u.total_topup || 0)}</b></td>
                      <td data-label="Tổng Chi Tiêu"><span style="color:var(--primary)">${money(u.total_spent || 0)}</span></td>
                      <td data-label="Số Dư Ví">${moneyVnd(u.balance || 0)}</td>
                    </tr>
                  `;
                }).join('') || '<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--text-muted)">Chưa có dữ liệu xếp hạng</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * =========================================================================
   * VIEW 9: CHILD PANELS (QUẢN LÝ WEB CON ĐẠI LÝ)
   * =========================================================================
   */
  async function renderChildPanelsView(target) {
    target.innerHTML = '<div class="loading" style="padding:40px;text-align:center">Đang tải danh sách web con &amp; cấu hình bảng giá…</div>';
    try {
      const [cfg, panelsRes] = await Promise.all([
        api('/api/admin/child-panels/settings'),
        api('/api/admin/child-panels').catch(() => ({ panels: [] }))
      ]);
      const panels = Array.isArray(panelsRes) ? panelsRes : (panelsRes?.panels || []);
      const totalRevenue = panels.reduce((sum, p) => sum + (Number(p.total_revenue) || 0), 0);
      const totalProfit = panels.reduce((sum, p) => sum + (Number(p.total_profit) || 0), 0);
      const totalOrders = panels.reduce((sum, p) => sum + (Number(p.total_orders) || 0), 0);
      const activeCount = panels.filter(p => p.status === 'active').length;

      let dynamicPlans = (Array.isArray(cfg?.plans) && cfg.plans.length > 0)
        ? cfg.plans.map(p => ({
            months: Math.max(1, Number(p.months) || 1),
            originalPrice: Math.max(1000, Number(p.originalPrice) || Number(p.price) || 60000),
            price: Math.max(1000, Number(p.price) || 60000),
            label: p.label || (Number(p.months) >= 12 ? `${Math.round(Number(p.months) / 12)} Năm (${p.months} Tháng)` : `${p.months} Tháng`)
          }))
        : [
            { months: 1, originalPrice: 70000, price: cfg?.webRentalPricing?.price_1m || 60000, label: '1 Tháng' },
            { months: 3, originalPrice: 210000, price: cfg?.webRentalPricing?.price_3m || 160000, label: '3 Tháng' },
            { months: 6, originalPrice: 420000, price: cfg?.webRentalPricing?.price_6m || 300000, label: '6 Tháng' },
            { months: 12, originalPrice: 840000, price: cfg?.webRentalPricing?.price_12m || 550000, label: '1 Năm (12 Tháng)' }
          ];

      target.innerHTML = `
        <div class="admin-dashboard-container">
          <div class="admin-header-box">
            <div class="admin-header-info">
              <span class="role-pill role-admin">🌐 WEB CON &amp; ĐẠI LÝ</span>
              <h2>Quản Lý Hệ Thống Web Con (Child Panels)</h2>
              <p>Hỗ trợ khách hàng tự động tạo website đại lý mang thương hiệu và tên miền riêng.</p>
            </div>
          </div>

          <!-- KPI Cards -->
          <div class="admin-kpi-grid">
            <div class="admin-kpi-card">
              <div class="kpi-icon" style="color:#38bdf8">🌐</div>
              <div class="kpi-label">Tổng Số Web Con</div>
              <div class="kpi-value">${panels.length}</div>
              <div class="kpi-sub">Đang hoạt động: <b>${activeCount}</b></div>
            </div>
            <div class="admin-kpi-card">
              <div class="kpi-icon" style="color:#22c55e">📦</div>
              <div class="kpi-label">Tổng Đơn Hàng Web Con</div>
              <div class="kpi-value text-green">${totalOrders} đơn</div>
              <div class="kpi-sub">Khách mua qua đại lý</div>
            </div>
            <div class="admin-kpi-card">
              <div class="kpi-icon" style="color:#fbbf24">💵</div>
              <div class="kpi-label">Tổng Doanh Thu Web Con</div>
              <div class="kpi-value text-accent">${money(totalRevenue)}</div>
              <div class="kpi-sub">Tổng tiền đơn hàng</div>
            </div>
            <div class="admin-kpi-card">
              <div class="kpi-icon" style="color:#a855f7">📈</div>
              <div class="kpi-label">Lợi Nhuận Đại Lý Tích Lũy</div>
              <div class="kpi-value" style="color:#a855f7">+${money(totalProfit)}</div>
              <div class="kpi-sub">Tiền lời chủ shop hưởng</div>
            </div>
          </div>

          <!-- PHẦN 1: BẢNG GIÁ THUÊ WEB CON CHÍNH -->
          <div class="adm-cp-pricing-card">
            <div class="adm-cp-pricing-top">
              <div class="adm-cp-pricing-title-group">
                <h4>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:18px;height:18px"><rect width="20" height="8" x="2" y="2" rx="2" ry="2"/><rect width="20" height="8" x="2" y="14" rx="2" ry="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>
                  Cấu Hình Bảng Giá Thuê Web Con
                </h4>
                <p>Thiết lập giá thuê, giá gốc gạch ngang và thêm/bớt các ô tháng. Đại lý tạo web con sẽ thanh toán trừ trực tiếp từ số dư theo bảng giá này.</p>
              </div>
              <div class="adm-cp-badge-realtime">
                <span class="adm-cp-badge-dot"></span>
                <span>Tự động đồng bộ đại lý</span>
              </div>
            </div>

            <!-- Mẫu chiến lược giá nhanh -->
            <div class="adm-cp-strategy-bar">
              <span class="adm-cp-strategy-label">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
                Mẫu nhanh:
              </span>
              <button type="button" class="adm-cp-strategy-btn primary btn-admin-strat" data-strat="default">
                ⭐ Chuẩn (1T, 3T, 6T, 12T)
              </button>
              <button type="button" class="adm-cp-strategy-btn hot btn-admin-strat" data-strat="promo">
                🔥 Khuyến mãi sốc (49k, 139k, 259k, 489k)
              </button>
              <button type="button" class="adm-cp-strategy-btn vip btn-admin-strat" data-strat="vip">
                👑 Cao cấp VIP (80k, 220k, 420k, 790k)
              </button>
              <button type="button" class="adm-cp-strategy-btn btn-admin-strat" data-strat="autocalc" title="Tính giá gốc và chiết khấu tự động cho tất cả ô tháng">
                ⚡ Tự động tính chiết khấu
              </button>
            </div>

            <form id="childPanelPricingForm">
              <!-- Dynamic Plan Cards Grid -->
              <div class="adm-cp-grid" id="adminCpCardsContainer">
                <!-- Rendered dynamically -->
              </div>

              <!-- Action: Thêm Ô Tháng / Gói Mới -->
              <div style="margin-bottom:20px;display:flex;align-items:center;flex-wrap:wrap;gap:12px">
                <button type="button" class="adm-cp-add-plan-btn" id="btnAdminAddPlanCard">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="width:16px;height:16px"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                  <span>➕ Thêm Ô Tháng / Gói Mới</span>
                </button>
                <span style="font-size:12px;color:#94a3b8">Bấm để thêm ô tháng tùy ý (VD: 2 tháng, 24 tháng...). Mỗi ô có thể chỉnh Số tháng, Giá gốc và Giá thuê.</span>
              </div>

              <!-- Live Customer Preview Zone -->
              <div class="adm-cp-preview-zone">
                <div class="adm-cp-preview-head">
                  <span class="adm-cp-preview-title">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:15px;height:15px"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                    Mô phỏng hiển thị cho Đại Lý / Khách hàng:
                  </span>
                  <span style="font-size:11.5px;color:#94a3b8">Cập nhật thời gian thực khi chỉnh ô tháng, giá gốc hoặc giá thuê</span>
                </div>
                <div class="adm-cp-preview-grid" id="adminCpPreviewGrid">
                  <!-- Rendered dynamically -->
                </div>
              </div>

              <!-- Save Button Row -->
              <div class="adm-cp-save-row">
                <span style="font-size:12px;color:#94a3b8">Bấm lưu để áp dụng bảng giá mới trên toàn hệ thống ngay lập tức</span>
                <button type="submit" class="btn-adm-save-pricing" id="btnAdminSavePricing">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="width:16px;height:16px"><polyline points="20 6 9 17 4 12"/></svg>
                  <span>Lưu Bảng Giá Thuê Web</span>
                </button>
              </div>
            </form>
          </div>

          <!-- Panels List Table -->
          <div class="admin-box" style="margin-top:24px">
            <div class="admin-box-title" style="margin-bottom:14px;display:flex;justify-content:space-between;align-items:center">
              <span>🌐 Danh Sách Web Con Trên Hệ Thống (${panels.length})</span>
              <button type="button" class="btn btn-ghost btn-xs" onclick="window.AdminModule.show('child-panels')">🔄 Làm mới</button>
            </div>
            <div class="admin-table-responsive">
              <table class="admin-table admin-table-mobile-card">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Chủ Sở Hữu</th>
                    <th>Tên Miền</th>
                    <th>Tên Shop</th>
                    <th>Đơn / Doanh Thu</th>
                    <th>Lợi Nhuận Shop</th>
                    <th>Trạng Thái</th>
                    <th>Hết Hạn</th>
                    <th style="text-align:right">Thao Tác</th>
                  </tr>
                </thead>
                <tbody>
                  ${panels.length > 0 ? panels.map(p => {
                    const st = p.status || 'active';
                    return `
                      <tr>
                        <td data-label="ID">#${p.id}</td>
                        <td data-label="Chủ Sở Hữu">
                          <b>${esc(p.username || p.owner_username || 'User')}</b>
                          ${p.phone ? `<br><small style="color:var(--text-muted)">${esc(p.phone)}</small>` : ''}
                        </td>
                        <td data-label="Tên Miền">
                          <a href="https://${esc(p.domain)}" target="_blank" rel="noopener noreferrer" style="color:var(--primary);font-weight:700">
                            ${esc(p.domain)} ↗
                          </a>
                        </td>
                        <td data-label="Tên Shop">${esc(p.shop_name || 'Shop Con')}</td>
                        <td data-label="Đơn / Doanh Thu">
                          <b>${p.total_orders || 0} đơn</b><br>
                          <small class="text-accent">${money(p.total_revenue || 0)}</small>
                        </td>
                        <td data-label="Lợi Nhuận Shop">
                          <b class="text-green">+${money(p.total_profit || 0)}</b>
                        </td>
                        <td data-label="Trạng Thái">
                          <select class="input" style="padding:3px 6px;font-size:11.5px;font-weight:700;width:auto;cursor:pointer" onchange="window.AdminModule.updateChildPanelStatus(${p.id}, this.value)">
                            <option value="active" ${st === 'active' ? 'selected' : ''}>🟢 Hoạt Động</option>
                            <option value="suspended" ${st === 'suspended' ? 'selected' : ''}>🟡 Tạm Khóa</option>
                            <option value="expired" ${st === 'expired' ? 'selected' : ''}>🔴 Hết Hạn</option>
                          </select>
                        </td>
                        <td data-label="Hết Hạn">
                          <small style="color:var(--text-muted)">${esc(p.expires_at || 'Vĩnh viễn')}</small>
                        </td>
                        <td data-label="Thao Tác" style="text-align:right;white-space:nowrap">
                          <button type="button" class="btn btn-ghost btn-xs" style="color:var(--primary);margin-right:4px" onclick="window.AdminModule.extendChildPanelDays(${p.id}, 30)" title="Gia hạn thêm 30 ngày">+30 ngày</button>
                          <button type="button" class="btn btn-ghost btn-xs" style="color:var(--red)" onclick="window.AdminModule.deleteChildPanel(${p.id})">Xóa</button>
                        </td>
                      </tr>
                    `;
                  }).join('') : '<tr><td colspan="9" style="text-align:center;padding:24px;color:var(--text-muted)">Chưa có web con nào được tạo</td></tr>'}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;

      // Render Dynamic Plan Cards in Admin & Live Preview
      const renderAdminPlanCards = () => {
        const container = $('#adminCpCardsContainer');
        if (!container) return;

        container.innerHTML = dynamicPlans.map((p, idx) => {
          const months = Math.max(1, Number(p.months) || 1);
          const price = Math.max(1000, Number(p.price) || 60000);
          const orig = Math.max(price, Number(p.originalPrice) || price);
          const avg = Math.round(price / months);
          const diff = orig > price ? (orig - price) : 0;
          const pct = orig > 0 ? Math.round((diff / orig) * 100) : 0;

          let tag = 'Cơ bản';
          let tagCls = '';
          if (months >= 12) { tag = 'VIP Tiết kiệm'; tagCls = 'hot'; }
          else if (months >= 6) { tag = 'Khuyên dùng'; tagCls = 'green'; }
          else if (months >= 3) { tag = 'Phổ biến'; tagCls = ''; }

          return `
            <div class="adm-cp-plan-card" data-idx="${idx}">
              <div>
                <div class="adm-cp-card-head">
                  <div class="adm-cp-card-title">
                    <span>Ô ${idx + 1}: ${months} Tháng</span>
                    <span class="adm-cp-card-tag ${tagCls}">${tag}</span>
                  </div>
                  ${dynamicPlans.length > 1 ? `
                    <button type="button" class="adm-cp-del-btn btn-adm-del-plan" data-idx="${idx}" title="Xóa ô tháng này">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:12px;height:12px"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                      <span>Xóa</span>
                    </button>
                  ` : ''}
                </div>

                <!-- Ô 1: Số tháng (Thời hạn) -->
                <div style="margin-bottom:8px">
                  <div class="adm-cp-field-label-sm">
                    <span>Số tháng (Thời hạn):</span>
                    <span style="color:#38bdf8;font-weight:800">📅 ${months} tháng</span>
                  </div>
                  <input type="number" class="adm-cp-input-subbox months inp-adm-months" data-idx="${idx}" value="${months}" min="1" max="120" step="1" placeholder="Nhập số tháng..." required>
                </div>

                <!-- Ô 2: Giá gốc niêm yết (Gạch ngang) -->
                <div style="margin-bottom:8px">
                  <div class="adm-cp-field-label-sm">
                    <span>Giá gốc (Niêm yết gạch ngang):</span>
                    <span style="color:#fca5a5;font-weight:700" id="admTxtOrigPrev_${idx}">${money(orig)}</span>
                  </div>
                  <input type="number" class="adm-cp-input-subbox orig inp-adm-orig" data-idx="${idx}" value="${orig}" min="1000" step="1000" placeholder="Giá gốc..." required>
                </div>

                <!-- Ô 3: Giá thuê thực tế (Đại lý thanh toán) -->
                <div style="margin-bottom:6px">
                  <div class="adm-cp-field-label-sm">
                    <span>Giá thuê (Đại lý thanh toán):</span>
                    <span style="color:#4ade80;font-weight:800" id="admTxtPricePrev_${idx}">${money(price)}</span>
                  </div>
                  <input type="number" class="adm-cp-input-subbox green inp-adm-price" data-idx="${idx}" value="${price}" min="1000" step="1000" placeholder="Giá thuê thực tế..." required>
                </div>

                <!-- Nút tăng giảm nhanh giá thuê -->
                <div class="adm-cp-adjust-row">
                  <button type="button" class="adm-cp-adj-chip btn-adm-adj-price" data-idx="${idx}" data-delta="-5000">-5k</button>
                  <button type="button" class="adm-cp-adj-chip btn-adm-adj-price" data-idx="${idx}" data-delta="5000">+5k</button>
                  <button type="button" class="adm-cp-adj-chip btn-adm-adj-price" data-idx="${idx}" data-delta="-10000">-10k</button>
                  <button type="button" class="adm-cp-adj-chip btn-adm-adj-price" data-idx="${idx}" data-delta="10000">+10k</button>
                  <button type="button" class="adm-cp-adj-chip btn-adm-adj-price" data-idx="${idx}" data-delta="50000">+50k</button>
                </div>
              </div>

              <!-- Thống kê lợi ích gói -->
              <div class="adm-cp-card-footer-metrics" id="admFooterMetrics_${idx}">
                <div>TB: <b>${money(avg)}/tháng</b></div>
                <div class="save-badge">
                  ${diff > 0 && pct > 0 ? `Tiết kiệm: <b>${money(diff)}</b> (-${pct}%)` : `Không giảm giá gốc`}
                </div>
              </div>
            </div>
          `;
        }).join('');

        updateAdminPreviewGridOnly();
        bindAdminPlanEvents();
      };

      // Update Preview Grid Only
      const updateAdminPreviewGridOnly = () => {
        const previewContainer = $('#adminCpPreviewGrid');
        if (!previewContainer) return;

        previewContainer.innerHTML = dynamicPlans.map((p, idx) => {
          const months = Math.max(1, Number(p.months) || 1);
          const price = Math.max(1000, Number(p.price) || 60000);
          const orig = Math.max(price, Number(p.originalPrice) || price);
          const avg = Math.round(price / months);
          const diff = orig > price ? (orig - price) : 0;
          const pct = orig > 0 ? Math.round((diff / orig) * 100) : 0;

          let tag = '';
          if (idx === dynamicPlans.length - 1 && dynamicPlans.length > 1) {
            tag = '<span class="adm-cp-preview-card-tag hot">VIP TIẾT KIỆM</span>';
          } else if (months >= 6) {
            tag = '<span class="adm-cp-preview-card-tag">KHUYÊN DÙNG</span>';
          } else if (months >= 3) {
            tag = '<span class="adm-cp-preview-card-tag">PHỔ BIẾN</span>';
          }

          return `
            <div class="adm-cp-preview-card">
              ${tag}
              <div class="adm-cp-preview-card-name">${months} Tháng</div>
              <div class="adm-cp-preview-card-price">
                ${orig > price ? `<span class="adm-cp-preview-card-del">${money(orig)}</span>` : ''}
                <span>${money(price)}</span>
              </div>
              <div class="adm-cp-preview-card-sub">
                ${diff > 0 ? `Tiết kiệm ${pct}% (${money(avg)}/th)` : `Trung bình ${money(avg)}/th`}
              </div>
            </div>
          `;
        }).join('');
      };

      // Update Card Metrics without re-rendering inputs
      const updateAdminSingleCardMetrics = (idx) => {
        const p = dynamicPlans[idx];
        if (!p) return;
        const months = Math.max(1, Number(p.months) || 1);
        const price = Math.max(1000, Number(p.price) || 60000);
        const orig = Math.max(price, Number(p.originalPrice) || price);
        const avg = Math.round(price / months);
        const diff = orig > price ? (orig - price) : 0;
        const pct = orig > 0 ? Math.round((diff / orig) * 100) : 0;

        const origTxt = $(`#admTxtOrigPrev_${idx}`);
        if (origTxt) origTxt.textContent = money(orig);
        const priceTxt = $(`#admTxtPricePrev_${idx}`);
        if (priceTxt) priceTxt.textContent = money(price);

        const footer = $(`#admFooterMetrics_${idx}`);
        if (footer) {
          footer.innerHTML = `
            <div>TB: <b>${money(avg)}/tháng</b></div>
            <div class="save-badge">
              ${diff > 0 && pct > 0 ? `Tiết kiệm: <b>${money(diff)}</b> (-${pct}%)` : `Không giảm giá gốc`}
            </div>
          `;
        }

        updateAdminPreviewGridOnly();
      };

      // Bind Events
      const bindAdminPlanEvents = () => {
        $$('.inp-adm-months').forEach(inp => {
          inp.addEventListener('change', e => {
            const idx = Number(e.target.dataset.idx);
            if (dynamicPlans[idx]) {
              const m = Math.max(1, Math.round(Number(e.target.value || 1)));
              dynamicPlans[idx].months = m;
              dynamicPlans[idx].label = m >= 12 ? `${Math.round(m / 12)} Năm (${m} Tháng)` : `${m} Tháng`;
              dynamicPlans.sort((a, b) => a.months - b.months);
              renderAdminPlanCards();
            }
          });
        });

        $$('.inp-adm-orig').forEach(inp => {
          inp.addEventListener('input', e => {
            const idx = Number(e.target.dataset.idx);
            if (dynamicPlans[idx]) {
              dynamicPlans[idx].originalPrice = Math.max(1000, Number(e.target.value || 0));
              updateAdminSingleCardMetrics(idx);
            }
          });
        });

        $$('.inp-adm-price').forEach(inp => {
          inp.addEventListener('input', e => {
            const idx = Number(e.target.dataset.idx);
            if (dynamicPlans[idx]) {
              dynamicPlans[idx].price = Math.max(1000, Number(e.target.value || 0));
              updateAdminSingleCardMetrics(idx);
            }
          });
        });

        $$('.btn-adm-del-plan').forEach(btn => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.dataset.idx);
            if (dynamicPlans.length <= 1) {
              toast('Phải giữ lại tối thiểu 1 ô gói thời hạn thuê web con!', 'warning');
              return;
            }
            const removed = dynamicPlans.splice(idx, 1);
            toast(`Đã xóa ô gói ${removed[0]?.months || ''} tháng`, 'info');
            renderAdminPlanCards();
          });
        });

        $$('.btn-adm-adj-price').forEach(btn => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.dataset.idx);
            const delta = Number(btn.dataset.delta || 0);
            if (dynamicPlans[idx]) {
              dynamicPlans[idx].price = Math.max(1000, dynamicPlans[idx].price + delta);
              const inp = $(`.inp-adm-price[data-idx="${idx}"]`);
              if (inp) inp.value = dynamicPlans[idx].price;
              updateAdminSingleCardMetrics(idx);
            }
          });
        });
      };

      // Button: "+ Thêm Ô Tháng / Gói Mới"
      $('#btnAdminAddPlanCard')?.addEventListener('click', () => {
        const existingMonths = dynamicPlans.map(p => Number(p.months)).sort((a, b) => a - b);
        let nextM = 1;
        const candidates = [1, 2, 3, 6, 12, 24, 36];
        for (const c of candidates) {
          if (!existingMonths.includes(c)) {
            nextM = c;
            break;
          }
        }
        if (existingMonths.includes(nextM)) {
          nextM = (existingMonths[existingMonths.length - 1] || 1) + 1;
        }

        const baseP = dynamicPlans[0]?.price ? Math.round(dynamicPlans[0].price / (dynamicPlans[0].months || 1)) : 60000;
        const orig = Math.round(baseP * 1.15 * nextM / 1000) * 1000;
        const price = Math.round(baseP * nextM * 0.85 / 1000) * 1000;

        dynamicPlans.push({
          months: nextM,
          originalPrice: orig,
          price: price,
          label: nextM >= 12 ? `${Math.round(nextM / 12)} Năm (${nextM} Tháng)` : `${nextM} Tháng`
        });
        dynamicPlans.sort((a, b) => a.months - b.months);
        toast(`Đã thêm ô gói ${nextM} tháng mới! Hãy chỉnh giá gốc và giá thuê theo ý bạn.`, 'success');
        renderAdminPlanCards();
      });

      // Strategy Preset Buttons
      $$('.btn-admin-strat').forEach(btn => {
        btn.addEventListener('click', () => {
          const strat = btn.dataset.strat;
          if (strat === 'default') {
            dynamicPlans = [
              { months: 1, originalPrice: 70000, price: 60000, label: '1 Tháng' },
              { months: 3, originalPrice: 210000, price: 160000, label: '3 Tháng' },
              { months: 6, originalPrice: 420000, price: 300000, label: '6 Tháng' },
              { months: 12, originalPrice: 840000, price: 550000, label: '1 Năm (12 Tháng)' }
            ];
            toast('Đã áp dụng mẫu giá Chuẩn', 'info');
          } else if (strat === 'promo') {
            dynamicPlans = [
              { months: 1, originalPrice: 70000, price: 49000, label: '1 Tháng' },
              { months: 3, originalPrice: 210000, price: 139000, label: '3 Tháng' },
              { months: 6, originalPrice: 420000, price: 259000, label: '6 Tháng' },
              { months: 12, originalPrice: 840000, price: 489000, label: '1 Năm (12 Tháng)' }
            ];
            toast('Đã áp dụng mẫu giá Khuyến Mãi Sốc', 'info');
          } else if (strat === 'vip') {
            dynamicPlans = [
              { months: 1, originalPrice: 90000, price: 80000, label: '1 Tháng' },
              { months: 3, originalPrice: 270000, price: 220000, label: '3 Tháng' },
              { months: 6, originalPrice: 540000, price: 420000, label: '6 Tháng' },
              { months: 12, originalPrice: 1080000, price: 790000, label: '1 Năm (12 Tháng)' }
            ];
            toast('Đã áp dụng mẫu giá Cao Cấp VIP', 'info');
          } else if (strat === 'autocalc') {
            const baseP = dynamicPlans[0]?.price ? Math.max(1000, Number(dynamicPlans[0].price)) : 60000;
            dynamicPlans = dynamicPlans.map(p => {
              const m = p.months || 1;
              const orig = Math.round((baseP * 1.15 * m) / 1000) * 1000;
              let discountRate = 1.0;
              if (m >= 12) discountRate = 0.76;
              else if (m >= 6) discountRate = 0.83;
              else if (m >= 3) discountRate = 0.90;
              else if (m >= 2) discountRate = 0.95;
              const price = Math.round((baseP * m * discountRate) / 1000) * 1000;
              return {
                months: m,
                originalPrice: orig,
                price: price,
                label: m >= 12 ? `${Math.round(m / 12)} Năm (${m} Tháng)` : `${m} Tháng`
              };
            });
            toast('Đã tự động tính giá gốc và chiết khấu cho tất cả ô tháng!', 'info');
          }
          renderAdminPlanCards();
        });
      });

      // Submit: Save Pricing
      $('#childPanelPricingForm')?.addEventListener('submit', async e => {
        e.preventDefault();
        const btn = $('#btnAdminSavePricing');
        if (btn) {
          btn.disabled = true;
          btn.innerHTML = '<span class="loading-spinner-sm" style="display:inline-block;width:14px;height:14px;border:2px solid #fff;border-top-color:transparent;border-radius:50%;animation:spin 0.6s linear infinite;margin-right:6px"></span> <span>Đang lưu bảng giá…</span>';
        }
        try {
          const plansToSave = dynamicPlans.map(p => ({
            months: Math.max(1, Math.round(Number(p.months) || 1)),
            originalPrice: Math.max(1000, Math.round(Number(p.originalPrice) || Number(p.price) || 60000)),
            price: Math.max(1000, Math.round(Number(p.price) || 60000)),
            label: Number(p.months) >= 12 ? `${Math.round(Number(p.months) / 12)} Năm (${p.months} Tháng)` : `${p.months} Tháng`
          })).sort((a, b) => a.months - b.months);

          const res = await api('/api/admin/child-panels/pricing', {
            method: 'POST',
            body: { plans: plansToSave }
          });
          toast(res.message || 'Lưu bảng giá thuê web con thành công!', 'success');
        } catch (err) {
          toast(err.message, 'error');
        } finally {
          if (btn) {
            btn.disabled = false;
            btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="width:16px;height:16px"><polyline points="20 6 9 17 4 12"/></svg> <span>Lưu Bảng Giá Thuê Web</span>';
          }
        }
      });

      // Initial render
      renderAdminPlanCards();
    } catch (err) {
      target.innerHTML = `<div class="empty">${esc(err.message)}</div>`;
    }
  }

  async function updateChildPanelStatus(id, status) {
    try {
      await api(`/api/admin/child-panels/${id}/status`, {
        method: 'PATCH',
        body: { status }
      });
      toast(`Đã cập nhật trạng thái Web Con #${id}`, 'success');
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  async function extendChildPanelDays(id, days = 30) {
    if (!confirm(`Gia hạn thêm ${days} ngày cho Web Con #${id}?`)) return;
    try {
      await api(`/api/admin/child-panels/${id}/status`, {
        method: 'PATCH',
        body: { extend_days: days, status: 'active' }
      });
      toast(`Đã gia hạn +${days} ngày cho Web Con #${id}`, 'success');
      showAdminDashboard('child-panels');
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  async function deleteChildPanel(id) {
    if (!confirm(`Xác nhận XÓA Web con #${id}? Thao tác này không thể hoàn tác.`)) return;
    try {
      await api(`/api/admin/child-panels/${id}`, { method: 'DELETE' });
      toast('Đã xóa web con.', 'success');
      showAdminDashboard('child-panels');
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  /**
   * =========================================================================
   * VIEW 10: VOUCHERS (MÃ GIẢM GIÁ)
   * =========================================================================
   */
  async function renderVouchersView(target) {
    target.innerHTML = '<div class="loading" style="padding:40px;text-align:center">Đang tải danh sách voucher…</div>';
    const vouchers = await api('/api/admin/vouchers');

    target.innerHTML = `
      <div class="admin-dashboard-container">
        <div class="admin-header-box">
          <div class="admin-header-info">
            <span class="role-pill role-admin">🎟️ MÃ GIẢM GIÁ &amp; KHUYẾN MÃI</span>
            <h2>Quản Lý Mã Giảm Giá (Vouchers)</h2>
            <p>Tạo các mã khuyến mãi tri ân khách hàng khi mua tài nguyên MMO và nạp số dư.</p>
          </div>
          <div class="admin-header-actions">
            <button type="button" class="btn btn-primary" onclick="window.AdminModule.openCreateVoucherModal()">
              <span>➕</span> Tạo Mã Giảm Giá Mới
            </button>
          </div>
        </div>

        <div class="admin-box">
          <div class="admin-table-responsive">
            <table class="admin-table admin-table-mobile-card">
              <thead>
                <tr>
                  <th>Mã Code</th>
                  <th>Giảm Giá</th>
                  <th>Đã Dùng / Tối Đa</th>
                  <th>Đơn Tối Thiểu</th>
                  <th>Hết Hạn</th>
                  <th style="text-align:right">Thao Tác</th>
                </tr>
              </thead>
              <tbody>
                ${vouchers.length > 0 ? vouchers.map(v => `
                  <tr>
                    <td data-label="Mã Code"><b style="font-family:var(--font-mono);color:var(--amber)">${esc(v.code)}</b></td>
                    <td data-label="Giảm Giá"><b style="color:var(--green)">${v.discount_percent ? v.discount_percent + '%' : money(v.discount_amount)}</b></td>
                    <td data-label="Lượt Dùng">${v.used_count || 0} / ${v.max_uses || '∞'}</td>
                    <td data-label="Đơn Tối Thiểu">${money(v.min_order_amount || 0)}</td>
                    <td data-label="Hết Hạn"><small style="color:var(--text-muted)">${esc(v.expires_at || 'Không giới hạn')}</small></td>
                    <td data-label="Thao Tác" style="text-align:right">
                      <button type="button" class="btn btn-ghost btn-xs" style="color:var(--red)" onclick="window.AdminModule.deleteVoucher(${v.id}, '${esc(v.code)}')">Xóa</button>
                    </td>
                  </tr>
                `).join('') : '<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--text-muted)">Chưa có mã giảm giá nào</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  function openCreateVoucherModal() {
    openModal(`
      <div class="admin-modal-custom" style="max-width:550px !important">
        <div class="modal-head" style="margin-bottom:16px">
          <div style="font-size:18px;font-weight:800;color:var(--text);display:flex;align-items:center;gap:8px">
            <span>🎟️</span> Tạo Mã Giảm Giá Mới
          </div>
        </div>

        <form id="createVoucherForm" class="form" style="display:flex;flex-direction:column;gap:14px">
          <div class="admin-field">
            <label>Mã Code (*)</label>
            <input type="text" name="code" required placeholder="NKHOIVIP, TET2026..." style="text-transform:uppercase">
          </div>
          <div class="admin-form-grid">
            <div class="admin-field">
              <label>Phần Trăm Giảm (%)</label>
              <input type="number" name="discount_percent" min="1" max="100" placeholder="10">
            </div>
            <div class="admin-field">
              <label>Số Tiền Giảm Tối Đa (VND)</label>
              <input type="number" name="max_discount" placeholder="50000">
            </div>
            <div class="admin-field">
              <label>Đơn Tối Thiểu (VND)</label>
              <input type="number" name="min_order_amount" placeholder="0">
            </div>
            <div class="admin-field">
              <label>Lượt Dùng Tối Đa</label>
              <input type="number" name="max_uses" placeholder="100">
            </div>
          </div>

          <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:10px">
            <button type="button" class="btn btn-ghost" onclick="window.AdminModule.closeModal()">Hủy Bỏ</button>
            <button type="submit" class="btn btn-primary" id="btnSaveNewVoucher">Tạo Mã Ngay ↗</button>
          </div>
        </form>
      </div>
    `);

    $('#createVoucherForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const f = new FormData(e.target);
      const btn = $('#btnSaveNewVoucher');
      if (btn) { btn.disabled = true; btn.textContent = 'Đang tạo…'; }

      try {
        await api('/api/admin/vouchers', {
          method: 'POST',
          body: {
            code: (f.get('code') || '').trim().toUpperCase(),
            discount_percent: Number(f.get('discount_percent') || 0),
            max_discount: Number(f.get('max_discount') || 0),
            min_order_amount: Number(f.get('min_order_amount') || 0),
            max_uses: Number(f.get('max_uses') || 0)
          }
        });
        toast('Tạo mã giảm giá thành công!', 'success');
        closeModal();
        showAdminDashboard('vouchers');
      } catch (err) {
        toast(err.message, 'error');
        if (btn) { btn.disabled = false; btn.textContent = 'Tạo Mã Ngay ↗'; }
      }
    });
  }

  async function deleteVoucher(id, code) {
    if (!confirm(`Xác nhận XÓA voucher "${code}"?`)) return;
    try {
      await api(`/api/admin/vouchers/${id}`, { method: 'DELETE' });
      toast('Đã xóa voucher.', 'success');
      showAdminDashboard('vouchers');
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  /**
   * =========================================================================
   * VIEW 11: AFFILIATE (HOA HỒNG GIỚI THIỆU)
   * =========================================================================
   */
  async function renderAffiliateView(target) {
    target.innerHTML = '<div class="loading" style="padding:40px;text-align:center">Đang tải cấu hình hoa hồng…</div>';
    try {
      const aff = await api('/api/admin/affiliate');
      const commPercent = Number(aff.commissionPercent ?? aff.commission_rate ?? 5);
      const isEnabled = aff.enabled !== false;
      const totalPayout = Number(aff.totalPayout) || 0;
      const totalReferred = Number(aff.totalReferredUsers) || 0;
      const topList = aff.topReferrers || [];
      const recents = aff.recentCommissions || [];

      target.innerHTML = `
        <div class="admin-dashboard-container">
          <div class="admin-header-box">
            <div class="admin-header-info">
              <span class="role-pill role-admin">🤝 TIẾP THỊ LIÊN KẾT</span>
              <h2>Quản Lý Hoa Hồng &amp; Tiếp Thị Liên Kết (Affiliate)</h2>
              <p>Quản lý tỷ lệ trích thưởng, theo dõi doanh số giới thiệu và bảng xếp hạng đại lý toàn hệ thống.</p>
            </div>
          </div>

          <!-- KPI Stats Grid -->
          <div class="admin-kpi-grid">
            <div class="admin-kpi-card">
              <div class="kpi-icon" style="color:#38bdf8">⚡</div>
              <div class="kpi-label">Tỷ Lệ Hoa Hồng Nạp</div>
              <div class="kpi-value text-accent">${commPercent}%</div>
              <div class="kpi-sub">Trích trên mỗi lần nạp tiền</div>
            </div>
            <div class="admin-kpi-card">
              <div class="kpi-icon" style="color:#22c55e">💰</div>
              <div class="kpi-label">Tổng Chi Trả Hoa Hồng</div>
              <div class="kpi-value text-green">${money(totalPayout)}</div>
              <div class="kpi-sub">Đã cộng vào ví thành viên</div>
            </div>
            <div class="admin-kpi-card">
              <div class="kpi-icon" style="color:#a855f7">👥</div>
              <div class="kpi-label">Thành Viên Giới Thiệu</div>
              <div class="kpi-value">${totalReferred} người</div>
              <div class="kpi-sub">Đăng ký qua mã giới thiệu</div>
            </div>
            <div class="admin-kpi-card">
              <div class="kpi-icon" style="color:#fbbf24">⚙️</div>
              <div class="kpi-label">Trạng Thái Affiliate</div>
              <div class="kpi-value" style="color:${isEnabled ? 'var(--green)' : 'var(--red)'}">
                ${isEnabled ? 'ĐANG BẬT' : 'TẠM TẮT'}
              </div>
              <div class="kpi-sub">Toàn bộ hệ thống shop</div>
            </div>
          </div>

          <!-- Settings Form Box -->
          <div class="admin-box">
            <div class="admin-box-title" style="margin-bottom:14px">⚙️ Cấu Hình Tỷ Lệ &amp; Trạng Thái Tiếp Thị</div>
            <form id="adminAffiliateForm" class="form" style="display:flex;align-items:flex-end;gap:14px;flex-wrap:wrap">
              <div class="admin-field" style="flex:1;min-width:200px">
                <label>Tỷ Lệ Hoa Hồng Nạp Tiền (%)</label>
                <input type="number" name="commissionPercent" value="${commPercent}" min="0" max="100" step="0.5" required>
              </div>
              <div class="admin-field" style="width:200px">
                <label>Trạng Thái Hoạt Động</label>
                <select name="enabled" class="input">
                  <option value="1" ${isEnabled ? 'selected' : ''}>🟢 Đang Bật</option>
                  <option value="0" ${!isEnabled ? 'selected' : ''}>🔴 Tạm Tắt</option>
                </select>
              </div>
              <button type="submit" class="btn btn-primary" style="margin-bottom:2px">
                💾 Lưu Cấu Hình Hoa Hồng ↗
              </button>
            </form>
          </div>

          <!-- Top Referrers Leaderboard -->
          <div class="admin-box">
            <div class="admin-box-title" style="margin-bottom:14px;display:flex;justify-content:space-between;align-items:center">
              <span>🏆 Top 25 Đại Lý Giới Thiệu Xuất Sắc Nhất</span>
              <span style="font-size:12px;color:var(--text-muted)">Xếp hạng theo tổng hoa hồng</span>
            </div>
            <div class="admin-table-responsive">
              <table class="admin-table admin-table-mobile-card">
                <thead>
                  <tr>
                    <th>Hạng</th>
                    <th>Tài Khoản</th>
                    <th>Đã Giới Thiệu</th>
                    <th>Số Đơn Hoa Hồng</th>
                    <th>Tổng Hoa Hồng Nhận</th>
                    <th>Số Dư Ví Hiện Tại</th>
                  </tr>
                </thead>
                <tbody>
                  ${topList.length > 0 ? topList.map((u, idx) => {
                    let rankBadge = `<span class="badge" style="background:rgba(255,255,255,0.08)">#${idx + 1}</span>`;
                    if (idx === 0) rankBadge = '<span class="badge" style="background:#f59e0b;color:#000;font-weight:900">🥇 TOP 1</span>';
                    else if (idx === 1) rankBadge = '<span class="badge" style="background:#94a3b8;color:#000;font-weight:900">🥈 TOP 2</span>';
                    else if (idx === 2) rankBadge = '<span class="badge" style="background:#b45309;color:#fff;font-weight:900">🥉 TOP 3</span>';
                    return `
                      <tr>
                        <td data-label="Hạng">${rankBadge}</td>
                        <td data-label="Tài Khoản"><b>${esc(u.username)}</b></td>
                        <td data-label="Đã Giới Thiệu"><span class="badge badge-info">${u.total_invited || 0} người</span></td>
                        <td data-label="Số Đơn Hoa Hồng">${u.commission_count || 0} giao dịch</td>
                        <td data-label="Tổng Hoa Hồng Nhận"><b class="text-green">+${money(u.total_earned || 0)}</b></td>
                        <td data-label="Số Dư Ví Hiện Tại"><span class="text-accent">${money(u.balance || 0)}</span></td>
                      </tr>
                    `;
                  }).join('') : '<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--text-muted)">Chưa có dữ liệu đại lý nào</td></tr>'}
                </tbody>
              </table>
            </div>
          </div>

          <!-- Recent Commissions Log -->
          <div class="admin-box">
            <div class="admin-box-title" style="margin-bottom:14px;display:flex;justify-content:space-between;align-items:center">
              <span>📋 Lịch Sử Trích Hoa Hồng Gần Nhất (40 Giao Dịch)</span>
              <span style="font-size:12px;color:var(--text-muted)">Ghi nhận tự động từ nạp tiền</span>
            </div>
            <div class="admin-table-responsive">
              <table class="admin-table admin-table-mobile-card">
                <thead>
                  <tr>
                    <th>Mã</th>
                    <th>Thời Gian</th>
                    <th>Người Nhận (Referrer)</th>
                    <th>Thành Viên Nạp</th>
                    <th>Số Tiền Nạp</th>
                    <th>% Hoa Hồng</th>
                    <th>Hoa Hồng Trích</th>
                  </tr>
                </thead>
                <tbody>
                  ${recents.length > 0 ? recents.map(c => `
                    <tr>
                      <td data-label="Mã">#${c.id}</td>
                      <td data-label="Thời Gian"><small style="color:var(--text-muted)">${esc(c.created_at || '')}</small></td>
                      <td data-label="Người Nhận"><b>${esc(c.referrer_username || 'N/A')}</b></td>
                      <td data-label="Thành Viên Nạp"><span style="color:var(--primary)">${esc(c.referred_username || 'N/A')}</span></td>
                      <td data-label="Số Tiền Nạp">${money(c.topup_amount || 0)}</td>
                      <td data-label="% Hoa Hồng"><span class="badge badge-info">${c.commission_percent || commPercent}%</span></td>
                      <td data-label="Hoa Hồng Trích"><b class="text-green">+${money(c.commission_amount || 0)}</b></td>
                    </tr>
                  `).join('') : '<tr><td colspan="7" style="text-align:center;padding:24px;color:var(--text-muted)">Chưa có lịch sử giao dịch hoa hồng</td></tr>'}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;

      $('#adminAffiliateForm')?.addEventListener('submit', async e => {
        e.preventDefault();
        const f = new FormData(e.target);
        try {
          await api('/api/admin/affiliate', {
            method: 'POST',
            body: {
              commissionPercent: Number(f.get('commissionPercent')),
              enabled: f.get('enabled') === '1'
            }
          });
          toast('Đã lưu cấu hình hoa hồng thành công!', 'success');
          renderAffiliateView(target);
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    } catch (err) {
      target.innerHTML = `<div class="empty">${esc(err.message)}</div>`;
    }
  }

/**
   * =========================================================================
   * VIEW 12: TELE-BROADCAST (GỬI TIN BOT TELEGRAM)
   * =========================================================================
   */
  async function renderTeleBroadcastView(target) {
    target.innerHTML = '<div class="loading" style="padding:40px;text-align:center">Đang tải số liệu Telegram…</div>';
    const stats = await api('/api/admin/telegram/broadcast-stats');

    target.innerHTML = `
      <div class="admin-dashboard-container">
        <div class="admin-header-box">
          <div class="admin-header-info">
            <span class="role-pill role-admin">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px;vertical-align:-2px;margin-right:4px"><path d="m3 11 18-5-5 18-4-7-9-6z"/></svg>
              GỬI TIN TELEGRAM BOT
            </span>
            <h2>Phát Thông Báo Hàng Loạt &amp; Gửi Tin Nhắn Riêng</h2>
            <p>Gửi thông báo ưu đãi, bảo trì hoặc cập nhật kho hàng đến người dùng qua Bot Telegram tự động theo thời gian thực.</p>
          </div>
        </div>

        <!-- KPI Metrics -->
        <div class="admin-kpis-grid" style="grid-template-columns:repeat(auto-fit, minmax(200px, 1fr));margin-bottom:18px">
          <div class="admin-kpi-card">
            <div class="kpi-icon" style="color:${stats.hasToken ? 'var(--green)' : 'var(--yellow)'}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:24px;height:24px"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Trạng Thái Telegram Bot</span>
              <b class="kpi-val" style="font-size:16px">${stats.hasToken ? '<span style="color:var(--green)">Đang Hoạt Động</span>' : '<span style="color:var(--yellow)">Chưa Cài Bot Token</span>'}</b>
              <span class="kpi-sub">@${esc(stats.botUsername || 'nkhoi_shop_bot')}</span>
            </div>
          </div>
          <div class="admin-kpi-card">
            <div class="kpi-icon" style="color:var(--primary)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:24px;height:24px"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Thành Viên Đã Liên Kết</span>
              <b class="kpi-val">${stats.totalLinked || (stats.users ? stats.users.length : 0)}</b>
              <span class="kpi-sub">Sẵn sàng nhận thông báo ngay</span>
            </div>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr;gap:18px">
          <!-- Send Form -->
          <div class="admin-box">
            <div class="admin-box-title" style="margin-bottom:14px">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px;height:16px;vertical-align:-2px"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
              Soạn Tin Nhắn Telegram
            </div>

            <form id="adminTeleBroadcastForm" class="form" style="display:flex;flex-direction:column;gap:14px">
              <div class="admin-form-grid">
                <div class="admin-field">
                  <label>Chế Độ Gửi Tin</label>
                  <select name="mode" id="teleBroadcastMode" onchange="window.AdminModule.handleTeleModeChange(this.value)">
                    <option value="all">📢 Phát Cho Toàn Bộ Thành Viên (${stats.totalLinked || 0} người)</option>
                    <option value="single">👤 Gửi Riêng Cho 1 Khách Hàng Cụ Thể</option>
                  </select>
                </div>
                <div class="admin-field hidden" id="teleSingleUserField">
                  <label>Chọn Khách Hàng</label>
                  <select name="userId">
                    <option value="">-- Chọn khách hàng nhận tin --</option>
                    ${(stats.users || []).map(u => `
                      <option value="${u.id}">${esc(u.username)} (ID: #${u.id} · Chat ID: ${u.telegram_chat_id})</option>
                    `).join('')}
                  </select>
                </div>
              </div>

              <div class="admin-field">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;flex-wrap:wrap;gap:6px">
                  <label style="margin:0">Nội Dung Tin Nhắn (Định Dạng HTML) (*)</label>
                  <div style="display:flex;gap:4px">
                    <button type="button" class="btn btn-ghost btn-xs" onclick="window.AdminModule.insertTeleTag('b')" title="In đậm">&lt;b&gt; Đậm</button>
                    <button type="button" class="btn btn-ghost btn-xs" onclick="window.AdminModule.insertTeleTag('i')" title="In nghiêng">&lt;i&gt; Nghiêng</button>
                    <button type="button" class="btn btn-ghost btn-xs" onclick="window.AdminModule.insertTeleTag('code')" title="Mã">&lt;code&gt; Mã</button>
                    <button type="button" class="btn btn-ghost btn-xs" onclick="window.AdminModule.insertTeleTag('a')" title="Liên kết">&lt;a&gt; Link</button>
                  </div>
                </div>
                <textarea name="message" id="teleBroadcastMsgInp" rows="5" required placeholder="Nhập nội dung tin nhắn gửi qua Telegram... (Hỗ trợ định dạng HTML như <b>thông báo</b>, <i>chú ý</i>, <code>mã giảm</code>, <a href='https://...'>link</a>)"></textarea>
              </div>

              <div class="admin-form-grid">
                <div class="admin-field">
                  <label>Nút Bấm Kèm Theo (Button Text - Tùy chọn)</label>
                  <input type="text" name="buttonText" id="teleBtnTextInput" placeholder="VD: Mở Trang Chủ ↗, Nạp Tiền Ngay">
                </div>
                <div class="admin-field">
                  <label>Đường Dẫn Của Nút (Button URL - Bắt đầu bằng https://)</label>
                  <input type="url" name="buttonUrl" id="teleBtnUrlInput" placeholder="https://nkhoi.io.vn/">
                </div>
              </div>

              <!-- Live Preview Bubble -->
              <div style="background:var(--bg-card);border:1px solid var(--border);border-radius:var(--radius-md);padding:14px">
                <div style="font-size:12px;font-weight:600;color:var(--text-muted);margin-bottom:8px;display:flex;align-items:center;gap:6px">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:13px;height:13px"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/></svg>
                  Xem Trước Giao Diện Tin Nhắn Telegram:
                </div>
                <div style="background:#1e293b;border-radius:10px;padding:12px 14px;color:#f8fafc;max-width:480px;font-size:13.5px;line-height:1.5">
                  <div style="font-size:11.5px;color:#38bdf8;font-weight:700;margin-bottom:4px">🤖 ${esc(stats.botUsername || 'nkhoi_shop_bot')}</div>
                  <div id="teleLivePreviewText" style="word-break:break-word;white-space:pre-wrap;min-height:36px;color:#e2e8f0">(Nội dung tin nhắn sẽ hiển thị tại đây theo thời gian thực...)</div>
                  <div id="teleLivePreviewBtn" style="display:none;margin-top:10px">
                    <div style="background:#0284c7;color:#fff;text-align:center;padding:7px 12px;border-radius:6px;font-weight:600;font-size:12.5px;cursor:pointer">
                      <span id="teleLivePreviewBtnText">Xem Chi Tiết</span>
                    </div>
                  </div>
                </div>
              </div>

              <div style="display:flex;justify-content:flex-end;margin-top:6px">
                <button type="submit" class="btn btn-primary" id="btnSendTeleBroadcast">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:15px;height:15px;vertical-align:-2px;margin-right:4px"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                  Gửi Tin Nhắn Telegram Ngay ↗
                </button>
              </div>
            </form>
          </div>

          <!-- Linked Users List -->
          <div class="admin-box">
            <div class="admin-box-title" style="margin-bottom:12px;display:flex;justify-content:space-between;align-items:center">
              <div>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px;height:16px;vertical-align:-2px"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                Danh Sách Thành Viên Đã Kết Nối Telegram (${(stats.users || []).length})
              </div>
            </div>

            <div class="admin-table-responsive">
              <table class="admin-table admin-table-mobile-card">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Khách Hàng</th>
                    <th>Telegram Chat ID</th>
                    <th>Số Dư Ví</th>
                    <th>Quyền Hạn</th>
                    <th>Thời Gian Liên Kết</th>
                    <th style="text-align:right">Thao Tác</th>
                  </tr>
                </thead>
                <tbody>
                  ${(stats.users && stats.users.length > 0) ? stats.users.map(u => `
                    <tr>
                      <td data-label="ID">#${u.id}</td>
                      <td data-label="Khách Hàng"><b>${esc(u.username)}</b></td>
                      <td data-label="Chat ID"><code style="font-family:monospace;color:var(--primary)">${esc(u.telegram_chat_id)}</code></td>
                      <td data-label="Số Dư"><b style="color:var(--green)">${money(u.balance || 0)}</b></td>
                      <td data-label="Quyền Hạn"><span class="admin-badge badge-info">${esc(u.role || 'member')}</span></td>
                      <td data-label="Liên Kết"><small style="color:var(--text-muted)">${esc(u.telegram_linked_at || '—')}</small></td>
                      <td data-label="Thao Tác" style="text-align:right">
                        <button type="button" class="btn btn-ghost btn-xs" onclick="window.AdminModule.selectTeleUser('${u.id}')">
                          💬 Nhắn Tin Riêng
                        </button>
                      </td>
                    </tr>
                  `).join('') : `
                    <tr>
                      <td colspan="7" style="text-align:center;padding:24px;color:var(--text-muted)">
                        Chưa có người dùng nào liên kết tài khoản Telegram Bot.
                      </td>
                    </tr>
                  `}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;

    // Live preview event binding
    const msgInp = $('#teleBroadcastMsgInp');
    const previewText = $('#teleLivePreviewText');
    const btnTextInp = $('#teleBtnTextInput');
    const btnUrlInp = $('#teleBtnUrlInput');
    const previewBtn = $('#teleLivePreviewBtn');
    const previewBtnText = $('#teleLivePreviewBtnText');

    const updatePreview = () => {
      if (previewText) {
        const val = msgInp?.value || '';
        previewText.innerHTML = val ? val : '<span style="color:#64748b">(Nội dung tin nhắn sẽ hiển thị tại đây theo thời gian thực...)</span>';
      }
      if (previewBtn && previewBtnText) {
        const bText = btnTextInp?.value?.trim() || '';
        const bUrl = btnUrlInp?.value?.trim() || '';
        if (bText && bUrl) {
          previewBtn.style.display = 'block';
          previewBtnText.textContent = bText;
        } else {
          previewBtn.style.display = 'none';
        }
      }
    };

    msgInp?.addEventListener('input', updatePreview);
    btnTextInp?.addEventListener('input', updatePreview);
    btnUrlInp?.addEventListener('input', updatePreview);

    // Form submit
    $('#adminTeleBroadcastForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const f = new FormData(e.target);
      const mode = f.get('mode') || 'all';
      const userId = f.get('userId');
      const message = f.get('message');
      const buttonText = f.get('buttonText');
      const buttonUrl = f.get('buttonUrl');

      if (mode === 'single' && !userId) {
        toast('Vui lòng chọn khách hàng cần gửi tin nhắn.', 'warning');
        return;
      }

      const confirmMsg = mode === 'all'
        ? `Xác nhận gửi tin nhắn này tới toàn bộ ${stats.totalLinked || 0} thành viên đã liên kết Telegram?`
        : 'Xác nhận gửi tin nhắn riêng cho khách hàng này?';

      if (!confirm(confirmMsg)) return;

      const btn = $('#btnSendTeleBroadcast');
      if (btn) { btn.disabled = true; btn.textContent = 'Đang gửi tin nhắn…'; }

      try {
        const res = await api('/api/admin/telegram/broadcast-send', {
          method: 'POST',
          body: { mode, userId, message, buttonText, buttonUrl }
        });
        toast(res.message || 'Đã gửi thông báo Telegram thành công!', 'success');
        if (mode === 'single') {
          msgInp.value = '';
          updatePreview();
        }
      } catch (err) {
        toast(err.message, 'error');
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:15px;height:15px;vertical-align:-2px;margin-right:4px"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg> Gửi Tin Nhắn Telegram Ngay ↗`;
        }
      }
    });
  }

  function handleTeleModeChange(mode) {
    const ug = $('#teleSingleUserField');
    if (ug) ug.classList.toggle('hidden', mode !== 'single');
  }

  function selectTeleUser(userId) {
    const modeSelect = $('#teleBroadcastMode');
    if (modeSelect) {
      modeSelect.value = 'single';
      handleTeleModeChange('single');
    }
    const userSelect = $('select[name="userId"]');
    if (userSelect) userSelect.value = String(userId);
    const msgInp = $('#teleBroadcastMsgInp');
    msgInp?.focus();
    msgInp?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function insertTeleTag(tag) {
    const ta = $('#teleBroadcastMsgInp');
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const sel = ta.value.substring(start, end);
    let openTag = `<${tag}>`;
    let closeTag = `</${tag}>`;
    if (tag === 'a') {
      openTag = '<a href="https://nkhoi.io.vn/">';
      closeTag = '</a>';
    }
    const replacement = sel ? `${openTag}${sel}${closeTag}` : `${openTag}nội dung${closeTag}`;
    ta.value = ta.value.substring(0, start) + replacement + ta.value.substring(end);
    ta.focus();
    ta.dispatchEvent(new Event('input'));
  }

  /**
   * =========================================================================
   * VIEW 13: BRANDING (TÊN & HÌNH ẢNH THƯƠNG HIỆU)
   * =========================================================================
   */
  async function renderBrandingView(target) {
    target.innerHTML = '<div class="loading" style="padding:40px;text-align:center">Đang tải thông tin thương hiệu…</div>';
    const cfg = await api('/api/admin/branding-settings');

    target.innerHTML = `
      <div class="admin-dashboard-container">
        <div class="admin-header-box">
          <div class="admin-header-info">
            <span class="role-pill role-admin">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px;vertical-align:-2px;margin-right:4px"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>
              THƯƠNG HIỆU &amp; GIAO DIỆN
            </span>
            <h2>Tên Web, Logo &amp; Nhận Diện Thương Hiệu</h2>
            <p>Tùy chỉnh tên cửa hàng, tiêu đề SEO, thông báo banner toàn trang và tích hợp widget hỗ trợ khách hàng trực tuyến.</p>
          </div>
        </div>

        <form id="adminBrandingForm" class="form" style="display:flex;flex-direction:column;gap:18px">
          <!-- Website Identity -->
          <div class="admin-box">
            <div class="admin-box-title" style="margin-bottom:14px">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px;height:16px;vertical-align:-2px"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 7h10M7 12h10M7 17h10"/></svg>
              Nhận Diện Website &amp; SEO
            </div>
            <div class="admin-form-grid">
              <div class="admin-field">
                <label>Tên Thương Hiệu (SHOP_NAME)</label>
                <input type="text" name="SHOP_NAME" value="${esc(cfg.SHOP_NAME || 'NKhoi Shop')}" placeholder="NKhoi Shop" required>
              </div>
              <div class="admin-field">
                <label>Tiêu Đề Trang Web / Slogan (SHOP_TITLE)</label>
                <input type="text" name="SHOP_TITLE" value="${esc(cfg.SHOP_TITLE || 'Công Nghệ Số & Dịch Vụ MMO Tự Động Hóa 24/7.')}" placeholder="Slogan tiêu đề website">
              </div>
            </div>

            <div class="admin-field" style="margin-top:14px">
              <label>Mô Tả Giới Thiệu SEO (SHOP_DESCRIPTION)</label>
              <textarea name="SHOP_DESCRIPTION" rows="3" placeholder="Mô tả tóm tắt dịch vụ của website...">${esc(cfg.SHOP_DESCRIPTION || '')}</textarea>
            </div>

          </div>

          <!-- Chữ Chạy Dưới Thanh Menu Trên Cùng Trang -->
          <div class="admin-box" id="brandingMarqueeSection" style="border:1.5px solid rgba(56,189,248,0.45);background:rgba(15,23,42,0.88);box-shadow:0 4px 20px rgba(0,0,0,0.35);border-radius:12px;padding:18px">
            <div class="admin-box-title" style="color:#38bdf8;font-size:15px;margin-bottom:8px;display:flex;align-items:center;gap:8px">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:18px;height:18px;color:#38bdf8"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
              <span>Chữ Chạy Dưới Thanh Menu Trên Cùng Trang (Marquee Ticker Banner)</span>
            </div>
            <p style="font-size:12.5px;color:#cbd5e1;margin:0 0 14px;line-height:1.55">
              Dòng chữ chạy ngang hiệu ứng màu sắc hiển thị liên tục ngay dưới thanh menu trên cùng website. Bạn có thể chọn phong cách hiển thị, chọn các mẫu nội dung gợi ý có sẵn, hoặc tự nhập thông báo riêng.
            </p>

            <!-- 1. Chọn phong cách màu sắc chữ chạy -->
            <div style="margin-bottom:14px">
              <label style="font-weight:700;color:#f8fafc;font-size:13px;display:block;margin-bottom:6px">
                🎨 Phong Cách Màu Sắc &amp; Hiệu Ứng Chữ:
              </label>
              <input type="hidden" name="SHOP_NOTICE_STYLE" id="brandingNoticeStyleInput" value="${esc(cfg.SHOP_NOTICE_STYLE || 'rainbow')}">
              <div class="marquee-style-picker-grid">
                <div class="marquee-style-card ${(cfg.SHOP_NOTICE_STYLE || 'rainbow') === 'rainbow' ? 'selected' : ''}" data-style="rainbow">
                  <span class="card-icon">🌈</span>
                  <span class="card-name">Cầu Vồng Đa Sắc</span>
                </div>
                <div class="marquee-style-card ${cfg.SHOP_NOTICE_STYLE === 'gold' ? 'selected' : ''}" data-style="gold">
                  <span class="card-icon">👑</span>
                  <span class="card-name">Vàng Kim Luxury</span>
                </div>
                <div class="marquee-style-card ${cfg.SHOP_NOTICE_STYLE === 'fire' ? 'selected' : ''}" data-style="fire">
                  <span class="card-icon">🔥</span>
                  <span class="card-name">Rực Lửa Đỏ Cam</span>
                </div>
                <div class="marquee-style-card ${cfg.SHOP_NOTICE_STYLE === 'cyber' ? 'selected' : ''}" data-style="cyber">
                  <span class="card-icon">⚡</span>
                  <span class="card-name">Cyber Neon Cyan</span>
                </div>
                <div class="marquee-style-card ${cfg.SHOP_NOTICE_STYLE === 'purple' ? 'selected' : ''}" data-style="purple">
                  <span class="card-icon">💖</span>
                  <span class="card-name">Hồng Tím Neon</span>
                </div>
                <div class="marquee-style-card ${cfg.SHOP_NOTICE_STYLE === 'matrix' ? 'selected' : ''}" data-style="matrix">
                  <span class="card-icon">🍀</span>
                  <span class="card-name">Xanh Lục Matrix</span>
                </div>
              </div>
            </div>

            <!-- 2. Gợi ý mẫu nội dung thông báo -->
            <div style="margin-bottom:14px">
              <label style="font-weight:700;color:#f8fafc;font-size:13px;display:flex;align-items:center;gap:6px">
                <span>💡 Gợi Ý Mẫu Thông Báo Nhanh (Bấm để chèn ngay vào ô):</span>
              </label>
              <div class="marquee-suggestion-chips">
                <button type="button" class="marquee-chip-btn" data-template="NKHOI PHỤC VỤ QUÝ KHÁCH • HỆ THỐNG GIAO DỊCH TỰ ĐỘNG 24/7 • BẢO HÀNH 1 ĐỔI 1 NHANH CHÓNG">
                  <span>🌟 Chào Mừng &amp; Uy Tín</span>
                </button>
                <button type="button" class="marquee-chip-btn" data-template="🔥 SIÊU ƯU ĐÃI: Tự động cộng thêm 5% - 10% khi nạp tiền qua VietQR hôm nay! Chúc quý khách vạn sự may mắn!">
                  <span>🔥 Siêu Khuyến Mãi VietQR</span>
                </button>
                <button type="button" class="marquee-chip-btn" data-template="⚠️ LƯU Ý BẢO MẬT: Shop chỉ giao dịch qua các tài khoản &amp; hotline chính chủ niêm yết trên web. Cảnh giác mạo danh!">
                  <span>⚠️ Cảnh Báo Lừa Đảo</span>
                </button>
                <button type="button" class="marquee-chip-btn" data-template="🚀 KHO NGUYÊN LIỆU &amp; TOOL MMO CHẤT LƯỢNG CAO • PROXY SẠCH TỐC ĐỘ CAO • TỰ ĐỘNG BÀN GIAO TỨC THÌ 24/7">
                  <span>🚀 Kho Dịch Vụ MMO VIP</span>
                </button>
                <button type="button" class="marquee-chip-btn" data-template="📢 THÔNG BÁO: Hệ thống đang vận hành ổn định 24/7, mọi đơn hàng tự động trả kết quả trong 30 giây!">
                  <span>📢 Trạng Thái Hệ Thống</span>
                </button>
              </div>
            </div>

            <div class="admin-field">
              <label style="font-weight:700;color:#f8fafc;display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                <span>Nội Dung Chữ Chạy (SHOP_NOTICE):</span>
                <span style="font-size:11.5px;color:#94a3b8;font-weight:normal">Để trống = Tự động ẩn thanh chữ chạy</span>
              </label>
              <textarea name="SHOP_NOTICE" id="brandingShopNoticeInput" rows="2" placeholder="Ví dụ: NKHOI PHỤC VỤ QUÝ KHÁCH - Nạp tiền tự động 24/7..." style="font-size:14px;font-weight:700;color:#38bdf8;background:#060b18;border:1.5px solid #334155;border-radius:10px;padding:10px 14px;width:100%">${esc(cfg.SHOP_NOTICE || '')}</textarea>
            </div>

            <!-- Khung xem trước -->
            <div style="margin-top:14px;padding:12px 16px;background:#030712;border:1px dashed rgba(56,189,248,0.4);border-radius:10px">
              <div style="font-size:11.5px;color:#38bdf8;font-weight:700;margin-bottom:6px;display:flex;align-items:center;gap:6px">
                <span style="display:inline-block;width:6px;height:6px;border-radius:50%;background:#38bdf8;box-shadow:0 0 8px #38bdf8"></span>
                <span>Mô phỏng chữ chạy thực tế ngoài trang chủ:</span>
              </div>
              <div style="background:rgba(15,23,42,0.9);border-radius:8px;padding:6px 12px;border:1px solid rgba(255,255,255,0.08);overflow:hidden">
                <marquee scrollamount="6" style="display:block;padding:2px 0">
                  <span class="rainbow-marquee-text marquee-style-${esc(cfg.SHOP_NOTICE_STYLE || 'rainbow')}" id="adminMarqueePreviewText">${esc(cfg.SHOP_NOTICE || 'NKHOI PHỤC VỤ QUÝ KHÁCH')}</span>
                </marquee>
              </div>
            </div>
          </div>

          <!-- Logo Image & Browser Favicon -->
          <div class="admin-box">
            <div class="admin-box-title" style="margin-bottom:14px">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px;height:16px;vertical-align:-2px"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
              Hình Ảnh Logo Thương Hiệu &amp; Biểu Tượng Trình Duyệt
            </div>

            <!-- Logo Header/Footer -->
            <div class="admin-field" style="margin-bottom:18px">
              <label>1. Logo Thanh Menu Trên Cùng &amp; Chân Trang (SHOP_LOGO)</label>
              <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
                <input type="text" name="SHOP_LOGO" id="brandingLogoInput" value="${esc(cfg.SHOP_LOGO || '')}" placeholder="https://example.com/logo.png hoặc tải ảnh từ máy" style="flex:1;min-width:200px" oninput="window.AdminModule.updateImgPreview(this.value, '#brandingLogoPreview')">
                <label class="btn btn-ghost btn-sm" style="cursor:pointer;display:inline-flex;align-items:center;gap:4px;margin:0">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                  <span>Tải Ảnh Logo</span>
                  <input type="file" id="brandingLogoFileInput" accept="image/*" style="display:none" onchange="window.AdminModule.handleImageUpload(this, '#brandingLogoInput', '#brandingLogoPreview')">
                </label>
                <div id="brandingLogoPreview" style="${cfg.SHOP_LOGO ? 'display:block;' : 'display:none;'}width:40px;height:40px;border-radius:6px;overflow:hidden;border:1px solid var(--border);background:var(--bg-subtle)">
                  <img src="${esc(cfg.SHOP_LOGO || '')}" alt="Logo Preview" style="width:100%;height:100%;object-fit:contain">
                </div>
              </div>
              <small style="color:var(--text-dim);font-size:11.5px;margin-top:4px;display:block">Hiển thị ở góc trên cùng bên trái của trang web và footer chân trang.</small>
            </div>

            <!-- Browser Favicon -->
            <div class="admin-field" style="padding-top:14px;border-top:1px dashed var(--border)">
              <label style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px">
                <span style="font-weight:700;color:var(--primary)">2. Logo Trên Tab Trình Duyệt / Icon Dấu Trang (SHOP_FAVICON)</span>
                <span style="font-size:11.5px;color:#94a3b8;font-weight:normal">Để trống = Tự dùng Logo thương hiệu hoặc icon mặc định</span>
              </label>
              <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
                <input type="text" name="SHOP_FAVICON" id="brandingFaviconInput" value="${esc(cfg.SHOP_FAVICON || '')}" placeholder="Link ảnh icon (.png, .ico, .svg) hoặc bấm tải lên..." style="flex:1;min-width:200px" oninput="window.AdminModule.updateImgPreview(this.value, '#brandingFaviconPreview')">
                <label class="btn btn-ghost btn-sm" style="cursor:pointer;display:inline-flex;align-items:center;gap:4px;margin:0;color:var(--primary);border-color:rgba(56,189,248,0.4)">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                  <span>Tải Icon Trình Duyệt</span>
                  <input type="file" id="brandingFaviconFileInput" accept="image/*,.ico,.svg" style="display:none" onchange="window.AdminModule.handleImageUpload(this, '#brandingFaviconInput', '#brandingFaviconPreview')">
                </label>
                <div id="brandingFaviconPreview" style="${cfg.SHOP_FAVICON ? 'display:block;' : 'display:none;'}width:36px;height:36px;border-radius:6px;overflow:hidden;border:1px solid var(--border);background:var(--bg-subtle)">
                  <img src="${esc(cfg.SHOP_FAVICON || '')}" alt="Favicon Preview" style="width:100%;height:100%;object-fit:contain">
                </div>
              </div>
              <small style="color:var(--text-dim);font-size:11.5px;margin-top:4px;display:block">Biểu tượng nhỏ hiển thị cạnh tiêu đề tab trên trình duyệt (Chrome, Safari, Cốc Cốc, Firefox) và khi lưu trang ra màn hình điện thoại.</small>
            </div>
          </div>

          <!-- Livechat Integration -->
          <div class="admin-box">
            <div class="admin-box-title" style="margin-bottom:14px">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px;height:16px;vertical-align:-2px"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
              Tích Hợp Livechat Hỗ Trợ Trực Tuyến
            </div>
            <div class="admin-form-grid">
              <div class="admin-field">
                <label>Nhà Cung Cấp Widget Livechat</label>
                <select name="LIVECHAT_PROVIDER">
                  <option value="none" ${cfg.LIVECHAT_PROVIDER === 'none' ? 'selected' : ''}>Tắt Livechat (Mặc định)</option>
                  <option value="crisp" ${cfg.LIVECHAT_PROVIDER === 'crisp' ? 'selected' : ''}>Crisp Chat (crisp.chat)</option>
                  <option value="tawk" ${cfg.LIVECHAT_PROVIDER === 'tawk' ? 'selected' : ''}>Tawk.to (tawk.to)</option>
                </select>
              </div>
              <div class="admin-field">
                <label>Crisp Website ID (Nếu dùng Crisp)</label>
                <input type="text" name="CRISP_WEBSITE_ID" value="${esc(cfg.CRISP_WEBSITE_ID || '')}" placeholder="VD: a1b2c3d4-e5f6-...">
              </div>
              <div class="admin-field">
                <label>Tawk Property ID (Nếu dùng Tawk.to)</label>
                <input type="text" name="TAWK_PROPERTY_ID" value="${esc(cfg.TAWK_PROPERTY_ID || '')}" placeholder="VD: 5f9a8b...">
              </div>
              <div class="admin-field">
                <label>Tawk Widget ID (Nếu dùng Tawk.to)</label>
                <input type="text" name="TAWK_WIDGET_ID" value="${esc(cfg.TAWK_WIDGET_ID || '')}" placeholder="VD: default hoặc 1e...">
              </div>
            </div>

            <div style="display:flex;justify-content:flex-end;margin-top:18px">
              <button type="submit" class="btn btn-primary" id="btnSaveBranding">
                Lưu Nhận Diện Thương Hiệu ↗
              </button>
            </div>
          </div>
        </form>
      </div>
    `;

    $('#adminBrandingForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const f = new FormData(e.target);
      const btn = $('#btnSaveBranding');
      if (btn) { btn.disabled = true; btn.textContent = 'Đang lưu…'; }

      try {
        await api('/api/admin/branding-settings', {
          method: 'POST',
          body: {
            SHOP_NAME: f.get('SHOP_NAME'),
            SHOP_TITLE: f.get('SHOP_TITLE'),
            SHOP_DESCRIPTION: f.get('SHOP_DESCRIPTION'),
            SHOP_NOTICE: f.get('SHOP_NOTICE'),
            SHOP_NOTICE_STYLE: f.get('SHOP_NOTICE_STYLE') || (document.getElementById('brandingNoticeStyleInput')?.value || 'rainbow'),
            SHOP_LOGO: f.get('SHOP_LOGO'),
            SHOP_FAVICON: f.get('SHOP_FAVICON'),
            SHOP_BANNER: '',
            LIVECHAT_PROVIDER: f.get('LIVECHAT_PROVIDER'),
            CRISP_WEBSITE_ID: f.get('CRISP_WEBSITE_ID'),
            TAWK_PROPERTY_ID: f.get('TAWK_PROPERTY_ID'),
            TAWK_WIDGET_ID: f.get('TAWK_WIDGET_ID')
          }
        });
        toast('Đã lưu nhận diện & cập nhật giao diện web thành công!', 'success');
        if (typeof window.loadConfig === 'function') {
          await window.loadConfig();
        }
        if (typeof window.applyShopBranding === 'function') {
          window.applyShopBranding();
        }
      } catch (err) {
        toast(err.message, 'error');
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'Lưu Nhận Diện Thương Hiệu ↗'; }
      }
    });

    // Realtime typing & style preview for Marquee Ticker
    const noticeInput = $('#brandingShopNoticeInput');
    const noticePreview = $('#adminMarqueePreviewText');
    const styleInput = $('#brandingNoticeStyleInput');

    function applyMarqueeStyleClass(styleName) {
      if (!noticePreview) return;
      noticePreview.className = `rainbow-marquee-text marquee-style-${styleName}`;
    }

    if (noticeInput && noticePreview) {
      noticeInput.addEventListener('input', () => {
        const val = noticeInput.value.trim();
        noticePreview.textContent = val || '(Đang để trống - chữ chạy sẽ tắt)';
        if (!val) {
          noticePreview.style.webkitTextFillColor = '#94a3b8';
        } else {
          noticePreview.style.webkitTextFillColor = 'transparent';
        }
      });
    }

    // Click handler for Marquee Style Cards
    document.querySelectorAll('.marquee-style-card').forEach(card => {
      card.addEventListener('click', () => {
        document.querySelectorAll('.marquee-style-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        const st = card.dataset.style || 'rainbow';
        if (styleInput) styleInput.value = st;
        applyMarqueeStyleClass(st);
      });
    });

    // Click handler for Suggestion Template Chips
    document.querySelectorAll('.marquee-chip-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const tpl = btn.dataset.template;
        if (tpl && noticeInput) {
          noticeInput.value = tpl;
          noticeInput.dispatchEvent(new Event('input'));
          toast('Đã áp dụng mẫu thông báo!', 'info');
        }
      });
    });
  }

  /**
   * =========================================================================
   * VIEW 14: SETTINGS & BACKUP (CÀI ĐẶT OTP & SAO LƯU DỮ LIỆU)
   * =========================================================================
   */
  async function renderSettingsView(target) {
    target.innerHTML = '<div class="loading" style="padding:40px;text-align:center">Đang tải cài đặt hệ thống &amp; sao lưu…</div>';
    const [cfg, backup] = await Promise.all([
      api('/api/admin/settings'),
      api('/api/admin/backup/info').catch(() => ({}))
    ]);

    target.innerHTML = `
      <div class="admin-dashboard-container">
        <div class="admin-header-box">
          <div class="admin-header-info">
            <span class="role-pill role-admin">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px;vertical-align:-2px;margin-right:4px"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
              HỆ THỐNG &amp; AN TOÀN DỮ LIỆU
            </span>
            <h2>Cài Đặt OTP, Bot &amp; Sao Lưu Database</h2>
            <p>Quản lý an toàn dữ liệu SQLite, cấu hình Telegram Bot gửi mã OTP/thông báo và tích hợp xác thực tài khoản Google.</p>
          </div>
        </div>

        <!-- Backup Operations Card -->
        <div class="admin-box" style="margin-bottom:18px">
          <div class="admin-box-title" style="margin-bottom:12px">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px;height:16px;vertical-align:-2px"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
            Trung Tâm Sao Lưu Cơ Sở Dữ Liệu (SQLite Database)
          </div>
          <div style="font-size:13px;color:var(--text-muted);margin-bottom:14px">
            Dung lượng file database: <b style="color:var(--text)">${esc(backup.size || '—')}</b> · Lần sao lưu gần nhất: <b style="color:var(--text)">${esc(backup.last_backup || 'Chưa sao lưu')}</b>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap">
            <button type="button" class="btn btn-primary btn-sm" onclick="window.AdminModule.sendBackupToTelegram()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px;vertical-align:-2px;margin-right:4px"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
              Gửi File Backup Về Telegram
            </button>
            <a href="/api/admin/backup/download" class="btn btn-ghost btn-sm" download>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px;vertical-align:-2px;margin-right:4px"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              Tải Trực Tiếp File Database Về Máy
            </a>
          </div>
        </div>

        <form id="adminSystemSettingsForm" class="form" style="display:flex;flex-direction:column;gap:18px">
          <!-- Telegram Bot Configuration -->
          <div class="admin-box">
            <div class="admin-box-title" style="margin-bottom:14px">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px;height:16px;vertical-align:-2px"><path d="m3 11 18-5-5 18-4-7-9-6z"/></svg>
              Cấu Hình Telegram Bot (Thông Báo &amp; OTP)
            </div>
            <div class="admin-form-grid">
              <div class="admin-field">
                <label>Telegram Bot Token</label>
                <input type="text" name="TELEGRAM_BOT_TOKEN" value="${esc(cfg.TELEGRAM_BOT_TOKEN || '')}" placeholder="${cfg.has_telegram_token ? '••••••••' : 'Nhập Token Bot từ BotFather'}">
              </div>
              <div class="admin-field">
                <label>Telegram Bot Username (Không bao gồm ký tự @)</label>
                <input type="text" name="TELEGRAM_BOT_USERNAME" value="${esc(cfg.TELEGRAM_BOT_USERNAME || '')}" placeholder="nkhoi_shop_bot">
              </div>
              <div class="admin-field">
                <label>Telegram Admin Chat ID (Nhận Thông Báo Biến Động)</label>
                <input type="text" name="TELEGRAM_ADMIN_CHAT_ID" value="${esc(cfg.TELEGRAM_ADMIN_CHAT_ID || '')}" placeholder="641751199431722159">
              </div>
            </div>
          </div>

          <!-- Telegram Link Reward Configuration -->
          <div class="admin-box">
            <div class="admin-box-title" style="margin-bottom:14px">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px;height:16px;vertical-align:-2px"><path d="M20 12V8H6a2 2 0 0 1-2-2c0-1.1.9-2 2-2h12v4"/><path d="M4 6v12c0 1.1.9 2 2 2h14v-4"/><path d="M18 12a2 2 0 0 0-2 2c0 1.1.9 2 2 2h4v-4h-4z"/></svg>
              🎁 Cấu Hình Ưu Đãi Voucher Khi Liên Kết Telegram
            </div>
            <p style="font-size:13px;color:var(--text-muted);margin-bottom:14px">
              Tự động tặng Voucher giảm giá cho thành viên khi liên kết tài khoản với Bot Telegram. Mỗi tài khoản chỉ nhận tối đa 01 lần duy nhất (hủy liên kết rồi liên kết lại sẽ không được nhận thêm).
            </p>
            <div class="admin-form-grid">
              <div class="admin-field">
                <label>Trạng Thái Ưu Đãi</label>
                <select name="TELEGRAM_REWARD_ENABLED">
                  <option value="true" ${cfg.TELEGRAM_REWARD_ENABLED !== false ? 'selected' : ''}>🟢 Đang Bật (Tặng Voucher Khi Kết Nối)</option>
                  <option value="false" ${cfg.TELEGRAM_REWARD_ENABLED === false ? 'selected' : ''}>🔴 Tắt Ưu Đãi</option>
                </select>
              </div>
              <div class="admin-field">
                <label>Phần Trăm Giảm Giá (%) (*)</label>
                <input type="number" name="TELEGRAM_REWARD_PERCENT" value="${cfg.TELEGRAM_REWARD_PERCENT || 3}" min="1" max="100" required placeholder="3">
              </div>
              <div class="admin-field">
                <label>Số Tiền Giảm Tối Đa (VND, 0 là không giới hạn)</label>
                <input type="number" name="TELEGRAM_REWARD_MAX_DISCOUNT" value="${cfg.TELEGRAM_REWARD_MAX_DISCOUNT || 0}" min="0" placeholder="0">
              </div>
              <div class="admin-field">
                <label>Đơn Hàng Tối Thiểu (VND, 0 là mọi đơn)</label>
                <input type="number" name="TELEGRAM_REWARD_MIN_ORDER" value="${cfg.TELEGRAM_REWARD_MIN_ORDER || 0}" min="0" placeholder="0">
              </div>
            </div>
          </div>

          <!-- Email SMTP Configuration -->
          <div class="admin-box">
            <div class="admin-box-title" style="margin-bottom:14px">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px;height:16px;vertical-align:-2px"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
              Cấu Hình Email Gửi Mã OTP (SMTP)
            </div>
            <div class="admin-form-grid">
              <div class="admin-field">
                <label>SMTP Host</label>
                <input type="text" name="SMTP_HOST" value="${esc(cfg.SMTP_HOST || 'smtp.gmail.com')}" placeholder="smtp.gmail.com">
              </div>
              <div class="admin-field">
                <label>SMTP Port</label>
                <input type="number" name="SMTP_PORT" value="${cfg.SMTP_PORT || '587'}" placeholder="587">
              </div>
              <div class="admin-field">
                <label>Email Đăng Nhập (SMTP_USER)</label>
                <input type="email" name="SMTP_USER" value="${esc(cfg.SMTP_USER || '')}" placeholder="admin@gmail.com">
              </div>
              <div class="admin-field">
                <label>Mật Khẩu Ứng Dụng (SMTP_PASS)</label>
                <input type="password" name="SMTP_PASS" placeholder="${cfg.has_smtp_pass ? '••••••••' : 'Mật khẩu ứng dụng Gmail'}">
              </div>
              <div class="admin-field">
                <label>Tên Người Gửi (SMTP_FROM)</label>
                <input type="text" name="SMTP_FROM" value="${esc(cfg.SMTP_FROM || 'NKhoi Shop')}" placeholder="NKhoi Shop">
              </div>
            </div>
          </div>

          <!-- Google OAuth Sign-In -->
          <div class="admin-box">
            <div class="admin-box-title" style="margin-bottom:14px">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px;height:16px;vertical-align:-2px"><circle cx="12" cy="12" r="10"/><path d="M12 8v8"/><path d="M8 12h8"/></svg>
              Cấu Hình Đăng Nhập Google (OAuth 2.0)
            </div>
            <div class="admin-form-grid">
              <div class="admin-field">
                <label>Google Client ID</label>
                <input type="text" name="GOOGLE_CLIENT_ID" value="${esc(cfg.GOOGLE_CLIENT_ID || '')}" placeholder="xxxx.apps.googleusercontent.com">
              </div>
              <div class="admin-field">
                <label>Google Client Secret</label>
                <input type="password" name="GOOGLE_CLIENT_SECRET" value="${esc(cfg.GOOGLE_CLIENT_SECRET || '')}" placeholder="Client Secret">
              </div>
            </div>

            <div style="display:flex;justify-content:flex-end;margin-top:18px">
              <button type="submit" class="btn btn-primary" id="btnSaveSystemSettings">
                Lưu Cài Đặt Hệ Thống ↗
              </button>
            </div>
          </div>
        </form>
      </div>
    `;

    $('#adminSystemSettingsForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const f = new FormData(e.target);
      const btn = $('#btnSaveSystemSettings');
      if (btn) { btn.disabled = true; btn.textContent = 'Đang lưu…'; }

      try {
        await api('/api/admin/settings', {
          method: 'POST',
          body: {
            TELEGRAM_BOT_TOKEN: f.get('TELEGRAM_BOT_TOKEN'),
            TELEGRAM_BOT_USERNAME: f.get('TELEGRAM_BOT_USERNAME'),
            TELEGRAM_ADMIN_CHAT_ID: f.get('TELEGRAM_ADMIN_CHAT_ID'),
            TELEGRAM_REWARD_ENABLED: f.get('TELEGRAM_REWARD_ENABLED') === 'true',
            TELEGRAM_REWARD_PERCENT: Number(f.get('TELEGRAM_REWARD_PERCENT')) || 3,
            TELEGRAM_REWARD_MAX_DISCOUNT: Number(f.get('TELEGRAM_REWARD_MAX_DISCOUNT')) || 0,
            TELEGRAM_REWARD_MIN_ORDER: Number(f.get('TELEGRAM_REWARD_MIN_ORDER')) || 0,
            SMTP_HOST: f.get('SMTP_HOST'),
            SMTP_PORT: f.get('SMTP_PORT'),
            SMTP_USER: f.get('SMTP_USER'),
            SMTP_PASS: f.get('SMTP_PASS'),
            SMTP_FROM: f.get('SMTP_FROM'),
            GOOGLE_CLIENT_ID: f.get('GOOGLE_CLIENT_ID'),
            GOOGLE_CLIENT_SECRET: f.get('GOOGLE_CLIENT_SECRET')
          }
        });
        toast('Đã lưu cấu hình cài đặt hệ thống thành công!', 'success');
      } catch (err) {
        toast(err.message, 'error');
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'Lưu Cài Đặt Hệ Thống ↗'; }
      }
    });
  }

  async function sendBackupToTelegram() {
    try {
      toast('Đang nén và gửi file backup database về Telegram…', 'info');
      const res = await api('/api/admin/backup/send-telegram', { method: 'POST' });
      toast(res.message || 'Đã gửi file backup về Telegram thành công!', 'success');
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  /**
   * =========================================================================
   * VIEW 15: SUBSO1 (BUFF TƯƠNG TÁC MXH)
   * =========================================================================
   */
  function cleanSubso1Title(id, name) {
    const raw = String(name || '').trim();
    if (!id) return raw;
    const clean = raw.replace(new RegExp(`^(?:#${id}\\s*[-:.]?\\s*|${id}\\s*[-:.]\\s*)`, 'i'), '').trim();
    return clean || raw;
  }

  async function renderSubso1View(target) {
    target.innerHTML = '<div class="loading" style="padding:40px;text-align:center">Đang tải dữ liệu Subso1…</div>';
    const [cfg, srvRes, ordRes, balRes] = await Promise.all([
      api('/api/admin/subso1/config').catch(() => ({})),
      api('/api/admin/subso1/services').catch(() => ({ services: [] })),
      api('/api/admin/subso1/orders').catch(() => ({ orders: [] })),
      api('/api/admin/subso1/balance').catch(e => ({ error: e.message }))
    ]);

    const services = srvRes.services || [];
    const orders = ordRes.orders || [];
    AdminState.subso1ServicesCache = services;
    AdminState.subso1OrdersCache = orders;
    AdminState.subso1Config = cfg;

    let balanceText = '—';
    if (balRes && balRes.balance !== undefined) {
      const bNum = Number(balRes.balance) || 0;
      if (balRes.currency === 'USD') {
        balanceText = `${money(Math.round(bNum * (cfg.usdRate || 26000)))} (~$${bNum})`;
      } else {
        balanceText = money(Math.round(bNum));
      }
    } else if (balRes && balRes.error) {
      balanceText = 'Chưa kết nối API';
    }

    target.innerHTML = `
      <div class="admin-dashboard-container">
        <!-- Header Strip -->
        <div class="admin-header-box">
          <div class="admin-header-info">
            <span class="role-pill role-admin">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px;vertical-align:-2px;margin-right:4px"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
              BUFF TƯƠNG TÁC MXH - SUBSO1
            </span>
            <h2>Cấu Hình &amp; Quản Lý Dịch Vụ Buff Subso1</h2>
            <p>Kết nối API Subso1.com tự động phân phối dịch vụ like, sub, follow, view Facebook, TikTok, Instagram, YouTube, Telegram...</p>
          </div>
          <div class="admin-header-actions">
            <button type="button" class="btn btn-primary btn-sm" onclick="window.AdminModule.syncSubso1Services()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px;vertical-align:-2px;margin-right:4px"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>
              Đồng Bộ Danh Mục Dịch Vụ
            </button>
          </div>
        </div>

        <!-- KPI Metrics Grid -->
        <div class="admin-kpis-grid" style="grid-template-columns:repeat(auto-fit, minmax(180px, 1fr));margin-bottom:18px">
          <div class="admin-kpi-card">
            <div class="kpi-icon" style="color:${cfg.hasKey ? 'var(--green)' : 'var(--yellow)'}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:24px;height:24px"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Trạng Thái API</span>
              <b class="kpi-val" style="font-size:15px">${cfg.hasKey ? '<span style="color:var(--green)">Đang Kết Nối</span>' : '<span style="color:var(--yellow)">Chưa Cài Key</span>'}</b>
              <span class="kpi-sub">${esc(cfg.apiUrl || 'subso1.com')}</span>
            </div>
          </div>
          <div class="admin-kpi-card">
            <div class="kpi-icon" style="color:var(--primary)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:24px;height:24px"><circle cx="12" cy="12" r="10"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><line x1="12" y1="6" x2="12" y2="18"/></svg>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Số Dư Ví Subso1 (VNĐ)</span>
              <b class="kpi-val" style="font-size:16px;color:var(--primary)">${esc(balanceText)}</b>
              <span class="kpi-sub">Trừ tự động khi tạo đơn</span>
            </div>
          </div>
          <div class="admin-kpi-card">
            <div class="kpi-icon" style="color:var(--purple, #a855f7)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:24px;height:24px"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 7h10M7 12h10M7 17h10"/></svg>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Danh Mục Dịch Vụ</span>
              <b class="kpi-val">${cfg.servicesCount || services.length} Gói</b>
              <span class="kpi-sub">Đang bật: ${cfg.activeCount || services.filter(s => s.active).length} gói</span>
            </div>
          </div>
          <div class="admin-kpi-card">
            <div class="kpi-icon" style="color:var(--blue, #3b82f6)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:24px;height:24px"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Tổng Đơn Hàng Buff</span>
              <b class="kpi-val">${cfg.ordersCount || orders.length} Đơn</b>
              <span class="kpi-sub">Tiền tệ: <b style="color:var(--green)">VNĐ (Việt Nam Đồng)</b></span>
            </div>
          </div>
          <div class="admin-kpi-card">
            <div class="kpi-icon" style="color:var(--green)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:24px;height:24px"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Lợi Nhuận Biên</span>
              <b class="kpi-val" style="color:var(--green)">+${cfg.profitPercent || 0}%</b>
              <span class="kpi-sub">${cfg.rateType === 'per_unit' ? 'Mỗi 1 tương tác' : 'Mỗi 1.000 tương tác'}</span>
            </div>
          </div>
        </div>

        <!-- Config Box -->
        <div class="admin-box" style="margin-bottom:18px">
          <div class="admin-box-title" style="margin-bottom:14px">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px;height:16px;vertical-align:-2px"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
            Cấu Hình Kết Nối API Subso1
          </div>
          <form id="adminSubso1Form" class="form" style="display:flex;flex-direction:column;gap:14px">
            <div class="admin-form-grid">
              <div class="admin-field">
                <label>API Key Subso1</label>
                <input type="text" name="apiKey" value="${esc(cfg.apiKey || '')}" placeholder="${cfg.hasKey ? '••••••••' : 'Nhập API Key Subso1'}">
              </div>
              <div class="admin-field">
                <label>API Endpoint URL</label>
                <input type="text" name="apiUrl" value="${esc(cfg.apiUrl || 'https://subso1.com/api/v2')}">
              </div>
              <div class="admin-field">
                <label>Tỷ Giá USD / VND (Subso1 dùng giá USD)</label>
                <input type="number" name="usdRate" value="${cfg.usdRate || 26000}" step="100">
              </div>
              <div class="admin-field">
                <label>Tỷ Lệ Lợi Nhuận Tăng Thêm (%)</label>
                <input type="number" name="profitPercent" value="${cfg.profitPercent || 0}" step="1">
              </div>
              <div class="admin-field">
                <label>Kiểu Tính Giá Bán</label>
                <select name="rateType">
                  <option value="per_unit" ${cfg.rateType === 'per_unit' ? 'selected' : ''}>Mỗi 1 tương tác (Per Unit)</option>
                  <option value="per_thousand" ${cfg.rateType === 'per_thousand' ? 'selected' : ''}>Mỗi 1,000 tương tác (Per 1000)</option>
                </select>
              </div>
            </div>
            <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:6px">
              <button type="submit" class="btn btn-primary btn-sm" id="btnSaveSubso1">
                Lưu Cấu Hình Subso1 ↗
              </button>
            </div>
          </form>
        </div>

        <!-- Management Box: Services & Orders -->
        <div class="admin-box">
          <div class="admin-toolbar" style="margin-bottom:14px">
            <div class="admin-filters">
              <button type="button" class="admin-filter-chip active" id="subso1TabServicesBtn" onclick="window.AdminModule.switchSubso1Tab('services')">
                📋 Danh Sách Dịch Vụ (${services.length})
              </button>
              <button type="button" class="admin-filter-chip" id="subso1TabOrdersBtn" onclick="window.AdminModule.switchSubso1Tab('orders')">
                🛒 Lịch Sử Đơn Buff (${orders.length})
              </button>
            </div>
          </div>

          <!-- Tab 1: Services Table -->
          <div id="subso1ServicesContainer">
            <div class="admin-toolbar" style="margin-bottom:12px;gap:10px">
              <div class="admin-search-wrapper" style="max-width:320px;flex:1">
                <input type="text" id="subso1SearchInp" class="admin-search-input" placeholder="Tìm theo tên dịch vụ, ID, danh mục…" oninput="window.AdminModule.filterSubso1Services()">
              </div>
              <div style="min-width:180px">
                <select id="subso1PlatformFilter" class="form-select" onchange="window.AdminModule.filterSubso1Services()" style="padding:7px 12px;font-size:13px;border-radius:var(--radius-sm);background:var(--bg-card);border:1px solid var(--border);color:var(--text)">
                  <option value="all">Tất Cả Nền Tảng</option>
                  <option value="facebook">Facebook</option>
                  <option value="tiktok">TikTok</option>
                  <option value="instagram">Instagram</option>
                  <option value="youtube">YouTube</option>
                  <option value="telegram">Telegram</option>
                  <option value="twitter">Twitter / X</option>
                  <option value="shopee">Shopee</option>
                </select>
              </div>
            </div>

            <div class="admin-table-responsive">
              <table class="admin-table admin-table-mobile-card">
                <thead>
                  <tr>
                    <th style="width:60px">ID</th>
                    <th>Nền Tảng</th>
                    <th>Tên Gói Dịch Vụ &amp; Danh Mục</th>
                    <th>Giá Gốc (VND)</th>
                    <th>Giá Bán (VND)</th>
                    <th>Min - Max</th>
                    <th>Bảo Hành</th>
                    <th style="text-align:right">Trạng Thái</th>
                  </tr>
                </thead>
                <tbody id="subso1ServicesTbody">
                  ${renderSubso1ServicesRows(services, cfg.rateType)}
                </tbody>
              </table>
            </div>
          </div>

          <!-- Tab 2: Orders Table -->
          <div id="subso1OrdersContainer" class="hidden">
            <div class="admin-table-responsive">
              <table class="admin-table admin-table-mobile-card">
                <thead>
                  <tr>
                    <th style="width:60px">Mã Đơn</th>
                    <th>Khách Hàng</th>
                    <th>Dịch Vụ</th>
                    <th>Mục Tiêu / Link</th>
                    <th>Số Lượng</th>
                    <th>Giá Tiền</th>
                    <th>Tiến Độ</th>
                    <th>Trạng Thái</th>
                    <th>Thời Gian</th>
                    <th style="text-align:right">Thao Tác</th>
                  </tr>
                </thead>
                <tbody>
                  ${orders.length > 0 ? orders.map(o => {
                    const st = String(o.status || 'pending').toLowerCase();
                    const badgeCls = st === 'completed' ? 'badge-success' : (st === 'processing' || st === 'in_progress' ? 'badge-info' : (st === 'canceled' || st === 'refunded' ? 'badge-danger' : 'badge-warning'));
                    return `
                      <tr>
                        <td data-label="Mã Đơn"><b style="font-family:monospace;color:var(--primary)">#${o.id}</b></td>
                        <td data-label="Khách Hàng"><b>${esc(o.username || o.user_id)}</b></td>
                        <td data-label="Dịch Vụ"><span class="admin-badge badge-info">${o.subso1_service_id ? `<span class="subso1-srv-id-tag">#${o.subso1_service_id}</span> ` : ''}${esc(cleanSubso1Title(o.subso1_service_id, o.service_name || ('Gói #' + (o.subso1_service_id || o.service_id || ''))))}</span></td>
                        <td data-label="Link">
                          ${o.link ? `<a href="${esc(o.link)}" target="_blank" rel="noopener" style="display:inline-block;max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--primary)">${esc(o.link)}</a>` : '—'}
                        </td>
                        <td data-label="Số Lượng">${Number(o.quantity || 0).toLocaleString()}</td>
                        <td data-label="Giá Tiền"><b style="color:var(--green)">${money(o.total_price || o.price || 0)}</b></td>
                        <td data-label="Tiến Độ">${o.start_count || 0} / Còn: ${o.remains !== null && o.remains !== undefined ? o.remains : '—'}</td>
                        <td data-label="Trạng Thái"><span class="admin-badge ${badgeCls}">${esc(o.status || 'Pending')}</span></td>
                        <td data-label="Thời Gian"><small style="color:var(--text-muted)">${esc(o.created_at || '—')}</small></td>
                        <td data-label="Thao Tác" style="text-align:right">
                          <button type="button" class="btn btn-ghost btn-xs" onclick="window.AdminModule.syncSubso1Order(${o.id})" title="Đồng bộ tiến độ từ Subso1">
                            🔄 Đồng Bộ
                          </button>
                        </td>
                      </tr>
                    `;
                  }).join('') : `
                    <tr>
                      <td colspan="10" style="text-align:center;padding:24px;color:var(--text-muted)">
                        Chưa có đơn hàng buff MXH nào trên hệ thống.
                      </td>
                    </tr>
                  `}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;

    // Form submit listener
    $('#adminSubso1Form')?.addEventListener('submit', async e => {
      e.preventDefault();
      const f = new FormData(e.target);
      const btn = $('#btnSaveSubso1');
      if (btn) { btn.disabled = true; btn.textContent = 'Đang lưu…'; }

      try {
        await api('/api/admin/subso1/config', {
          method: 'POST',
          body: {
            apiKey: f.get('apiKey'),
            apiUrl: f.get('apiUrl'),
            usdRate: Number(f.get('usdRate')),
            profitPercent: Number(f.get('profitPercent')),
            rateType: f.get('rateType')
          }
        });
        toast('Đã lưu cấu hình Subso1 thành công!', 'success');
      } catch (err) {
        toast(err.message, 'error');
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'Lưu Cấu Hình Subso1 ↗'; }
      }
    });
  }

  function renderSubso1ServicesRows(services, rateType = 'per_unit') {
    if (!services || services.length === 0) {
      return '<tr><td colspan="8" style="text-align:center;padding:24px;color:var(--text-muted)">Không tìm thấy dịch vụ nào.</td></tr>';
    }
    return services.slice(0, 100).map(s => {
      const plat = String(s.platform || '').toLowerCase();
      let platBadge = 'badge-info';
      if (plat.includes('facebook')) platBadge = 'badge-info';
      else if (plat.includes('tiktok')) platBadge = 'badge-purple';
      else if (plat.includes('instagram')) platBadge = 'badge-danger';
      else if (plat.includes('youtube')) platBadge = 'badge-danger';

      return `
        <tr>
          <td data-label="ID"><b style="font-family:monospace;color:var(--text-muted)">#${s.id}</b></td>
          <td data-label="Nền Tảng"><span class="admin-badge ${platBadge}">${esc(s.platform || 'MXH')}</span></td>
          <td data-label="Tên Dịch Vụ">
            <b><span class="subso1-srv-id-tag">#${s.id}</span> ${esc(cleanSubso1Title(s.id, s.name))}</b>
            <div style="font-size:11.5px;color:var(--text-muted);margin-top:2px">${esc(s.category || '')}</div>
          </td>
          <td data-label="Giá Gốc (VND)"><b style="color:var(--text)">${formatBuffRate(s.original_rate, rateType)}</b></td>
          <td data-label="Giá Bán (VND)"><b style="color:var(--green)">${formatBuffRate(s.selling_rate, rateType)}</b></td>
          <td data-label="Min - Max"><small>${Number(s.min).toLocaleString()} - ${Number(s.max).toLocaleString()}</small></td>
          <td data-label="Bảo Hành">
            ${s.refill ? '<span class="admin-badge badge-success">Bảo hành</span>' : '<span class="admin-badge badge-dim">Không BH</span>'}
          </td>
          <td data-label="Trạng Thái" style="text-align:right">
            <button type="button" class="admin-badge ${s.active ? 'badge-success' : 'badge-danger'}" style="cursor:pointer;border:none" onclick="window.AdminModule.toggleSubso1Service(${s.id}, ${!s.active})">
              ${s.active ? 'Bật (Đang bán)' : 'Tắt (Ẩn)'}
            </button>
          </td>
        </tr>
      `;
    }).join('') + (services.length > 100 ? `<tr><td colspan="8" style="text-align:center;padding:12px;color:var(--text-muted);font-size:12px">Hiển thị 100 / ${services.length} dịch vụ. Vui lòng dùng ô tìm kiếm để lọc dịch vụ cần tìm.</td></tr>` : '');
  }

  function filterSubso1Services() {
    const q = ($('#subso1SearchInp')?.value || '').trim().toLowerCase();
    const plat = ($('#subso1PlatformFilter')?.value || 'all').toLowerCase();
    const all = AdminState.subso1ServicesCache || [];
    const rType = AdminState.subso1Config?.rateType || 'per_unit';

    const filtered = all.filter(s => {
      const matchPlat = (plat === 'all') || String(s.platform || '').toLowerCase().includes(plat);
      const matchQuery = !q || String(s.name || '').toLowerCase().includes(q) || String(s.id).includes(q) || String(s.category || '').toLowerCase().includes(q);
      return matchPlat && matchQuery;
    });

    const tbody = $('#subso1ServicesTbody');
    if (tbody) tbody.innerHTML = renderSubso1ServicesRows(filtered, rType);
  }

  function switchSubso1Tab(tab) {
    const srvBox = $('#subso1ServicesContainer');
    const ordBox = $('#subso1OrdersContainer');
    const btnSrv = $('#subso1TabServicesBtn');
    const btnOrd = $('#subso1TabOrdersBtn');

    if (tab === 'services') {
      srvBox?.classList.remove('hidden');
      ordBox?.classList.add('hidden');
      btnSrv?.classList.add('active');
      btnOrd?.classList.remove('active');
    } else {
      srvBox?.classList.add('hidden');
      ordBox?.classList.remove('hidden');
      btnSrv?.classList.remove('active');
      btnOrd?.classList.add('active');
    }
  }

  async function syncSubso1Services() {
    try {
      toast('Đang đồng bộ danh mục dịch vụ từ Subso1…', 'info');
      const res = await api('/api/admin/subso1/sync', { method: 'POST' });
      toast(res.message || 'Đồng bộ dịch vụ thành công!', 'success');
      showAdminDashboard('subso1');
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  async function toggleSubso1Service(id, active) {
    try {
      await api('/api/admin/subso1/toggle-service', {
        method: 'POST',
        body: { id, active: active ? 1 : 0 }
      });
      toast(`Đã ${active ? 'bật' : 'tắt'} dịch vụ #${id}!`, 'success');
      const item = (AdminState.subso1ServicesCache || []).find(x => x.id === id);
      if (item) item.active = active ? 1 : 0;
      filterSubso1Services();
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  async function syncSubso1Order(id) {
    try {
      toast(`Đang kiểm tra tiến độ đơn #${id} từ Subso1…`, 'info');
      const res = await api(`/api/admin/subso1/orders/${id}/sync`, { method: 'POST' });
      toast(`Đồng bộ đơn thành công! Trạng thái: ${res.status || 'Updated'}`, 'success');
      showAdminDashboard('subso1');
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  /**
   * =========================================================================
   * VIEW 16: HUPSMS (THUÊ SIM NHẬN OTP & PROXY)
   * =========================================================================
   */
  async function renderHupSMSView(target) {
    target.innerHTML = '<div class="loading" style="padding:40px;text-align:center">Đang tải dữ liệu HupSMS…</div>';
    const [cfg, ordRes, proxyRes] = await Promise.all([
      api('/api/admin/hupsms/config').catch(() => ({})),
      api('/api/admin/hupsms/orders').catch(() => ({ orders: [] })),
      api('/api/admin/hupsms/proxy/orders').catch(() => ({ orders: [] }))
    ]);

    const orders = ordRes.orders || [];
    const proxyOrders = proxyRes.orders || [];
    AdminState.hupsmsOrdersCache = orders;
    AdminState.hupsmsProxyOrdersCache = proxyOrders;

    target.innerHTML = `
      <div class="admin-dashboard-container">
        <!-- Header Strip -->
        <div class="admin-header-box">
          <div class="admin-header-info">
            <span class="role-pill role-admin">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px;vertical-align:-2px;margin-right:4px"><rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>
              THUÊ SIM NHẬN OTP - HUPSMS
            </span>
            <h2>Cấu Hình &amp; Quản Lý Thuê Sim HupSMS</h2>
            <p>Tích hợp dịch vụ thuê số điện thoại ảo nhận OTP Zalo, Telegram, Facebook, TikTok và Proxy IPv4/IPv6 tự động.</p>
          </div>
        </div>

        <!-- KPI Metrics Grid -->
        <div class="admin-kpis-grid" style="grid-template-columns:repeat(auto-fit, minmax(180px, 1fr));margin-bottom:18px">
          <div class="admin-kpi-card">
            <div class="kpi-icon" style="color:${cfg.hasKey ? 'var(--green)' : 'var(--yellow)'}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:24px;height:24px"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Trạng Thái API</span>
              <b class="kpi-val" style="font-size:15px">${cfg.hasKey ? '<span style="color:var(--green)">Đang Kết Nối</span>' : '<span style="color:var(--yellow)">Chưa Cài Key</span>'}</b>
              <span class="kpi-sub">${esc(cfg.apiUrl || 'hupsms.com')}</span>
            </div>
          </div>
          <div class="admin-kpi-card">
            <div class="kpi-icon" style="color:var(--primary)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:24px;height:24px"><rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Đơn Thuê Số SIM OTP</span>
              <b class="kpi-val">${orders.length || cfg.ordersCount || 0} Đơn</b>
              <span class="kpi-sub">Zalo, Telegram, Facebook...</span>
            </div>
          </div>
          <div class="admin-kpi-card">
            <div class="kpi-icon" style="color:var(--purple, #a855f7)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:24px;height:24px"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Đơn Thuê Proxy</span>
              <b class="kpi-val">${proxyOrders.length} Đơn</b>
              <span class="kpi-sub">Proxy IPv4/IPv6 tĩnh &amp; xoay</span>
            </div>
          </div>
          <div class="admin-kpi-card">
            <div class="kpi-icon" style="color:var(--green)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:24px;height:24px"><circle cx="12" cy="12" r="10"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><line x1="12" y1="6" x2="12" y2="18"/></svg>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Giá Mặc Định 1 SIM</span>
              <b class="kpi-val" style="color:var(--green)">${money(cfg.defaultPrice || 20000)}</b>
              <span class="kpi-sub">Lợi nhuận cộng thêm: +${cfg.profitPercent || 0}%</span>
            </div>
          </div>
        </div>

        <!-- Config Box -->
        <div class="admin-box" style="margin-bottom:18px">
          <div class="admin-box-title" style="margin-bottom:14px">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px;height:16px;vertical-align:-2px"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
            Cấu Hình Kết Nối API HupSMS
          </div>
          <form id="adminHupSMSForm" class="form" style="display:flex;flex-direction:column;gap:14px">
            <div class="admin-form-grid">
              <div class="admin-field">
                <label>API Key / Token HupSMS</label>
                <input type="text" name="apiKey" value="${esc(cfg.apiKey || '')}" placeholder="${cfg.hasKey ? '••••••••' : 'Nhập API Key HupSMS'}">
              </div>
              <div class="admin-field">
                <label>API Endpoint URL</label>
                <input type="text" name="apiUrl" value="${esc(cfg.apiUrl || 'https://hupsms.com')}">
              </div>
              <div class="admin-field">
                <label>Giá Bán Mặc Định 1 Số SIM (VND)</label>
                <input type="number" name="defaultPrice" value="${cfg.defaultPrice || 20000}" step="1000">
              </div>
              <div class="admin-field">
                <label>Lợi Nhuận Tăng Thêm Theo Giá Gốc (%)</label>
                <input type="number" name="profitPercent" value="${cfg.profitPercent || 0}" step="1">
              </div>
            </div>
            <div style="display:flex;justify-content:flex-end;margin-top:6px">
              <button type="submit" class="btn btn-primary btn-sm" id="btnSaveHupSMS">
                Lưu Cấu Hình HupSMS ↗
              </button>
            </div>
          </form>
        </div>

        <!-- Orders Management Box -->
        <div class="admin-box">
          <div class="admin-toolbar" style="margin-bottom:14px">
            <div class="admin-filters">
              <button type="button" class="admin-filter-chip active" id="hupsmsTabOtpBtn" onclick="window.AdminModule.switchHupSMSTab('otp')">
                📱 Đơn Thuê Sim OTP (${orders.length})
              </button>
              <button type="button" class="admin-filter-chip" id="hupsmsTabProxyBtn" onclick="window.AdminModule.switchHupSMSTab('proxy')">
                🌐 Đơn Thuê Proxy (${proxyOrders.length})
              </button>
            </div>
          </div>

          <!-- Tab 1: OTP Orders -->
          <div id="hupsmsOtpContainer">
            <div class="admin-table-responsive">
              <table class="admin-table admin-table-mobile-card">
                <thead>
                  <tr>
                    <th style="width:60px">Mã Đơn</th>
                    <th>Khách Hàng</th>
                    <th>Dịch Vụ</th>
                    <th>Số Điện Thoại</th>
                    <th>Mã OTP Nhận Được</th>
                    <th>Giá Tiền</th>
                    <th>Trạng Thái</th>
                    <th>Thời Gian</th>
                  </tr>
                </thead>
                <tbody>
                  ${orders.length > 0 ? orders.map(o => {
                    const st = String(o.status || '').toUpperCase();
                    const badgeCls = st === 'COMPLETED' ? 'badge-success' : (st === 'WAITING' ? 'badge-warning' : 'badge-danger');
                    return `
                      <tr>
                        <td data-label="Mã Đơn"><b style="font-family:monospace;color:var(--primary)">#${o.id}</b></td>
                        <td data-label="Khách Hàng"><b>${esc(o.username || o.user_id)}</b></td>
                        <td data-label="Dịch Vụ"><span class="admin-badge badge-info">${esc(o.service_name || o.service_id || 'Zalo')}</span></td>
                        <td data-label="Số Điện Thoại"><b style="font-family:monospace;letter-spacing:0.5px">${esc(o.phone || 'Chờ cấp số...')}</b></td>
                        <td data-label="Mã OTP">
                          ${o.code ? `<b style="font-family:monospace;font-size:15px;color:var(--green);letter-spacing:1px">${esc(o.code)}</b>` : '<span class="admin-badge badge-warning">Đang chờ SMS...</span>'}
                        </td>
                        <td data-label="Giá Tiền"><b style="color:var(--green)">${money(o.price || 0)}</b></td>
                        <td data-label="Trạng Thái"><span class="admin-badge ${badgeCls}">${esc(o.status || 'WAITING')}</span></td>
                        <td data-label="Thời Gian"><small style="color:var(--text-muted)">${esc(o.created_at || '—')}</small></td>
                      </tr>
                    `;
                  }).join('') : `
                    <tr>
                      <td colspan="8" style="text-align:center;padding:24px;color:var(--text-muted)">
                        Chưa có đơn thuê SIM OTP nào trên hệ thống.
                      </td>
                    </tr>
                  `}
                </tbody>
              </table>
            </div>
          </div>

          <!-- Tab 2: Proxy Orders -->
          <div id="hupsmsProxyContainer" class="hidden">
            <div class="admin-table-responsive">
              <table class="admin-table admin-table-mobile-card">
                <thead>
                  <tr>
                    <th style="width:60px">Mã Đơn</th>
                    <th>Khách Hàng</th>
                    <th>Gói Proxy</th>
                    <th>Thông Tin Proxy / Key</th>
                    <th>Số Ngày</th>
                    <th>Giá Tiền</th>
                    <th>Hạn Dùng</th>
                    <th>Trạng Thái</th>
                  </tr>
                </thead>
                <tbody>
                  ${proxyOrders.length > 0 ? proxyOrders.map(p => {
                    const info = p.proxy_info || p.proxy_key || '—';
                    return `
                      <tr>
                        <td data-label="Mã Đơn"><b style="font-family:monospace;color:var(--primary)">#${p.id}</b></td>
                        <td data-label="Khách Hàng"><b>${esc(p.username || p.user_id)}</b></td>
                        <td data-label="Gói Proxy"><b>${esc(p.service_name || p.proxy_type || 'Proxy')}</b></td>
                        <td data-label="Thông Tin Proxy">
                          <code style="font-size:11.5px;word-break:break-all">${esc(info)}</code>
                          ${info !== '—' ? `<button type="button" class="btn btn-ghost btn-xs" style="margin-left:4px" onclick="window.AdminModule.copyText('${esc(info)}', 'Proxy')">Copy</button>` : ''}
                        </td>
                        <td data-label="Số Ngày">${p.days || 1} ngày</td>
                        <td data-label="Giá Tiền"><b style="color:var(--green)">${money(p.price || 0)}</b></td>
                        <td data-label="Hạn Dùng"><small style="color:var(--text-muted)">${esc(p.expire_time || '—')}</small></td>
                        <td data-label="Trạng Thái">
                          <span class="admin-badge ${p.status === 'ACTIVE' || p.status === 'COMPLETED' ? 'badge-success' : 'badge-warning'}">${esc(p.status || 'Active')}</span>
                        </td>
                      </tr>
                    `;
                  }).join('') : `
                    <tr>
                      <td colspan="8" style="text-align:center;padding:24px;color:var(--text-muted)">
                        Chưa có đơn thuê Proxy nào trên hệ thống.
                      </td>
                    </tr>
                  `}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;

    // Form submit listener
    $('#adminHupSMSForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const f = new FormData(e.target);
      const btn = $('#btnSaveHupSMS');
      if (btn) { btn.disabled = true; btn.textContent = 'Đang lưu…'; }

      try {
        await api('/api/admin/hupsms/config', {
          method: 'POST',
          body: {
            apiKey: f.get('apiKey'),
            apiUrl: f.get('apiUrl'),
            defaultPrice: Number(f.get('defaultPrice')),
            profitPercent: Number(f.get('profitPercent'))
          }
        });
        toast('Đã lưu cấu hình HupSMS thành công!', 'success');
      } catch (err) {
        toast(err.message, 'error');
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'Lưu Cấu Hình HupSMS ↗'; }
      }
    });
  }

  function switchHupSMSTab(tab) {
    const otpBox = $('#hupsmsOtpContainer');
    const proxyBox = $('#hupsmsProxyContainer');
    const btnOtp = $('#hupsmsTabOtpBtn');
    const btnProxy = $('#hupsmsTabProxyBtn');

    if (tab === 'otp') {
      otpBox?.classList.remove('hidden');
      proxyBox?.classList.add('hidden');
      btnOtp?.classList.add('active');
      btnProxy?.classList.remove('active');
    } else {
      otpBox?.classList.add('hidden');
      proxyBox?.classList.remove('hidden');
      btnOtp?.classList.remove('active');
      btnProxy?.classList.add('active');
    }
  }

  /**
   * =========================================================================
   * VIEW 17: THẬP CẨM MMO (KÉO MEM ZALO - API THẬP CẨM)
   * =========================================================================
   */
  async function renderThapCamView(target) {
    target.innerHTML = '<div class="loading" style="padding:40px;text-align:center">Đang tải dữ liệu Thập Cẩm MMO…</div>';
    const [cfg, srvRes, ordRes] = await Promise.all([
      api('/api/admin/thapcam/config').catch(() => ({})),
      api('/api/thapcam/services').catch(() => ({ services: [] })),
      api('/api/admin/thapcam/orders').catch(() => ({ orders: [] }))
    ]);

    const services = srvRes.services || [];
    const orders = ordRes.orders || [];
    AdminState.thapcamServicesCache = services;
    AdminState.thapcamOrdersCache = orders;

    const balanceText = (cfg.balance !== null && cfg.balance !== undefined)
      ? money(cfg.balance)
      : (cfg.balanceError ? 'Chưa kết nối API' : '—');

    target.innerHTML = `
      <div class="admin-dashboard-container">
        <!-- Header Strip -->
        <div class="admin-header-box">
          <div class="admin-header-info">
            <span class="role-pill role-admin">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px;vertical-align:-2px;margin-right:4px"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>
              KÉO MEM ZALO - THẬP CẨM MMO
            </span>
            <h2>Cấu Hình &amp; Quản Lý Kéo Mem Nhóm Zalo</h2>
            <p>Kết nối API api.thapcammmo.vn tự động thêm thành viên thật vào các nhóm Zalo bán hàng &amp; cộng đồng 24/7.</p>
          </div>
          <div class="admin-header-actions">
            <button type="button" class="btn btn-primary btn-sm" onclick="window.AdminModule.syncThapCamServices()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px;vertical-align:-2px;margin-right:4px"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>
              Đồng Bộ Gói Kéo Mem
            </button>
          </div>
        </div>

        <!-- KPI Metrics Grid -->
        <div class="admin-kpis-grid" style="grid-template-columns:repeat(auto-fit, minmax(180px, 1fr));margin-bottom:18px">
          <div class="admin-kpi-card">
            <div class="kpi-icon" style="color:${cfg.hasKey ? 'var(--green)' : 'var(--yellow)'}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:24px;height:24px"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Trạng Thái API</span>
              <b class="kpi-val" style="font-size:15px">${cfg.hasKey ? '<span style="color:var(--green)">Đang Kết Nối</span>' : '<span style="color:var(--yellow)">Chưa Cài Key</span>'}</b>
              <span class="kpi-sub">${esc(cfg.apiUrl || 'thapcammmo.vn')}</span>
            </div>
          </div>
          <div class="admin-kpi-card">
            <div class="kpi-icon" style="color:var(--primary)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:24px;height:24px"><circle cx="12" cy="12" r="10"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><line x1="12" y1="6" x2="12" y2="18"/></svg>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Số Dư Ví Đối Tác</span>
              <b class="kpi-val" style="font-size:16px;color:var(--primary)">${esc(balanceText)}</b>
              <span class="kpi-sub">Trừ tự động khi duyệt đơn</span>
            </div>
          </div>
          <div class="admin-kpi-card">
            <div class="kpi-icon" style="color:var(--purple, #a855f7)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:24px;height:24px"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 7h10M7 12h10M7 17h10"/></svg>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Gói Dịch Vụ Kéo Mem</span>
              <b class="kpi-val">${services.length || cfg.servicesCount || 0} Gói</b>
              <span class="kpi-sub">Lợi nhuận: +${cfg.profitPercent || 20}%</span>
            </div>
          </div>
          <div class="admin-kpi-card">
            <div class="kpi-icon" style="color:var(--blue, #3b82f6)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:24px;height:24px"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Tổng Đơn Kéo Mem</span>
              <b class="kpi-val">${orders.length || cfg.ordersCount || 0} Đơn</b>
              <span class="kpi-sub">Tự động đẩy đơn qua API</span>
            </div>
          </div>
        </div>

        <!-- Config Box -->
        <div class="admin-box" style="margin-bottom:18px">
          <div class="admin-box-title" style="margin-bottom:14px">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px;height:16px;vertical-align:-2px"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
            Cấu Hình Kết Nối API Thập Cẩm MMO
          </div>
          <form id="adminThapCamForm" class="form" style="display:flex;flex-direction:column;gap:14px">
            <div class="admin-form-grid">
              <div class="admin-field">
                <label>API Key / Token Thập Cẩm</label>
                <input type="text" name="apiKey" value="${esc(cfg.apiKey || '')}" placeholder="${cfg.hasKey ? '••••••••' : 'Nhập API Token Thập Cẩm'}">
              </div>
              <div class="admin-field">
                <label>API Endpoint URL</label>
                <input type="text" name="apiUrl" value="${esc(cfg.apiUrl || 'https://api.thapcammmo.vn')}">
              </div>
              <div class="admin-field">
                <label>Tỷ Lệ Lợi Nhuận Tăng Thêm (%)</label>
                <input type="number" name="profitPercent" value="${cfg.profitPercent || 20}" step="1">
              </div>
            </div>
            <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:6px">
              <button type="submit" class="btn btn-primary btn-sm" id="btnSaveThapCam">
                Lưu Cấu Hình Thập Cẩm ↗
              </button>
            </div>
          </form>
        </div>

        <!-- Management Box: Services & Orders -->
        <div class="admin-box">
          <div class="admin-toolbar" style="margin-bottom:14px">
            <div class="admin-filters">
              <button type="button" class="admin-filter-chip active" id="thapcamTabServicesBtn" onclick="window.AdminModule.switchThapCamTab('services')">
                🎯 Gói Dịch Vụ Kéo Mem (${services.length})
              </button>
              <button type="button" class="admin-filter-chip" id="thapcamTabOrdersBtn" onclick="window.AdminModule.switchThapCamTab('orders')">
                🛒 Lịch Sử Đơn Kéo Mem (${orders.length})
              </button>
            </div>
          </div>

          <!-- Tab 1: Services Table -->
          <div id="thapcamServicesContainer">
            <div class="admin-table-responsive">
              <table class="admin-table admin-table-mobile-card">
                <thead>
                  <tr>
                    <th style="width:60px">ID</th>
                    <th>Huy Hiệu</th>
                    <th>Tên Gói Dịch Vụ Kéo Mem</th>
                    <th>Giá Bán / Mem</th>
                    <th>Min - Max Mem</th>
                    <th>Mô Tả Chi Tiết</th>
                    <th style="text-align:right">Trạng Thái</th>
                  </tr>
                </thead>
                <tbody>
                  ${services.length > 0 ? services.map(s => `
                    <tr>
                      <td data-label="ID"><b style="font-family:monospace;color:var(--text-muted)">#${s.id}</b></td>
                      <td data-label="Huy Hiệu"><span class="admin-badge badge-info">${esc(s.badge || 'VIP')}</span></td>
                      <td data-label="Tên Gói"><b>${esc(s.name)}</b></td>
                      <td data-label="Giá Bán"><b style="color:var(--green)">${money(s.price || 0)}</b> / mem</td>
                      <td data-label="Min - Max"><small>${Number(s.min || 50).toLocaleString()} - ${Number(s.max || 10000).toLocaleString()}</small></td>
                      <td data-label="Mô Tả"><small style="color:var(--text-muted)">${esc(s.description || 'Thành viên thật kéo 24/7')}</small></td>
                      <td data-label="Trạng Thái" style="text-align:right">
                        <span class="admin-badge badge-success">Đang hoạt động</span>
                      </td>
                    </tr>
                  `).join('') : `
                    <tr>
                      <td colspan="7" style="text-align:center;padding:24px;color:var(--text-muted)">
                        Chưa có gói kéo mem nào. Bấm nút "Đồng Bộ Gói Kéo Mem" để tải danh sách từ Thập Cẩm MMO.
                      </td>
                    </tr>
                  `}
                </tbody>
              </table>
            </div>
          </div>

          <!-- Tab 2: Orders Table -->
          <div id="thapcamOrdersContainer" class="hidden">
            <div class="admin-table-responsive">
              <table class="admin-table admin-table-mobile-card">
                <thead>
                  <tr>
                    <th style="width:60px">Mã Đơn</th>
                    <th>Khách Hàng</th>
                    <th>Link Nhóm Zalo</th>
                    <th>Số Lượng</th>
                    <th>Giá Tiền</th>
                    <th>Tiến Độ</th>
                    <th>Trạng Thái</th>
                    <th>Thời Gian</th>
                    <th style="text-align:right">Thao Tác</th>
                  </tr>
                </thead>
                <tbody>
                  ${orders.length > 0 ? orders.map(o => {
                    const st = String(o.status || 'pending').toLowerCase();
                    const badgeCls = st === 'completed' || st === 'success' ? 'badge-success' : (st === 'processing' || st === 'running' ? 'badge-info' : (st === 'cancelled' || st === 'failed' ? 'badge-danger' : 'badge-warning'));
                    const links = Array.isArray(o.group_links) ? o.group_links : [o.group_links];
                    return `
                      <tr>
                        <td data-label="Mã Đơn"><b style="font-family:monospace;color:var(--primary)">#${o.id}</b></td>
                        <td data-label="Khách Hàng"><b>${esc(o.username || o.user_id)}</b></td>
                        <td data-label="Link Nhóm">
                          ${links.map(l => `<a href="${esc(l)}" target="_blank" rel="noopener" style="display:inline-block;max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--primary)">${esc(l)}</a>`).join('<br>')}
                        </td>
                        <td data-label="Số Lượng">${Number(o.quantity || 0).toLocaleString()} mem</td>
                        <td data-label="Giá Tiền"><b style="color:var(--green)">${money(o.total_price || o.price || 0)}</b></td>
                        <td data-label="Tiến Độ">${o.start_count || 0} / Còn: ${o.remains !== null && o.remains !== undefined ? o.remains : '—'}</td>
                        <td data-label="Trạng Thái"><span class="admin-badge ${badgeCls}">${esc(o.status || 'Pending')}</span></td>
                        <td data-label="Thời Gian"><small style="color:var(--text-muted)">${esc(o.created_at || '—')}</small></td>
                        <td data-label="Thao Tác" style="text-align:right">
                          <button type="button" class="btn btn-ghost btn-xs" onclick="window.AdminModule.syncThapCamOrder(${o.id})" title="Đồng bộ tiến độ từ Thập Cẩm">
                            🔄 Đồng Bộ
                          </button>
                        </td>
                      </tr>
                    `;
                  }).join('') : `
                    <tr>
                      <td colspan="9" style="text-align:center;padding:24px;color:var(--text-muted)">
                        Chưa có đơn hàng kéo mem Zalo nào trên hệ thống.
                      </td>
                    </tr>
                  `}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;

    // Form submit listener
    $('#adminThapCamForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const f = new FormData(e.target);
      const btn = $('#btnSaveThapCam');
      if (btn) { btn.disabled = true; btn.textContent = 'Đang lưu…'; }

      try {
        await api('/api/admin/thapcam/config', {
          method: 'POST',
          body: {
            apiKey: f.get('apiKey'),
            apiUrl: f.get('apiUrl'),
            profitPercent: Number(f.get('profitPercent'))
          }
        });
        toast('Đã lưu cấu hình Thập Cẩm thành công!', 'success');
      } catch (err) {
        toast(err.message, 'error');
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'Lưu Cấu Hình Thập Cẩm ↗'; }
      }
    });
  }

  function switchThapCamTab(tab) {
    const srvBox = $('#thapcamServicesContainer');
    const ordBox = $('#thapcamOrdersContainer');
    const btnSrv = $('#thapcamTabServicesBtn');
    const btnOrd = $('#thapcamTabOrdersBtn');

    if (tab === 'services') {
      srvBox?.classList.remove('hidden');
      ordBox?.classList.add('hidden');
      btnSrv?.classList.add('active');
      btnOrd?.classList.remove('active');
    } else {
      srvBox?.classList.add('hidden');
      ordBox?.classList.remove('hidden');
      btnSrv?.classList.remove('active');
      btnOrd?.classList.add('active');
    }
  }

  async function syncThapCamServices() {
    try {
      toast('Đang đồng bộ gói dịch vụ từ Thập Cẩm MMO…', 'info');
      const res = await api('/api/admin/thapcam/sync-services', { method: 'POST' });
      toast(res.message || 'Đồng bộ gói kéo mem thành công!', 'success');
      showAdminDashboard('thapcam');
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  async function syncThapCamOrder(id) {
    try {
      toast(`Đang kiểm tra tiến độ đơn #${id} từ Thập Cẩm…`, 'info');
      const res = await api(`/api/thapcam/order/${id}/sync`, { method: 'POST' });
      toast(`Đồng bộ thành công! Trạng thái: ${res.status || 'Updated'}`, 'success');
      showAdminDashboard('thapcam');
    } catch (e) {
      toast(e.message, 'error');
    }
  }
  async function renderAIServicesView(target) {
    target.innerHTML = '<div class="loading" style="padding:40px;text-align:center">Đang tải danh mục AI Services…</div>';
    
    let cfg = {};
    let products = [];
    let orders = [];

    try {
      const [cfgRes, prodRes, ordRes] = await Promise.all([
        api('/api/admin/ai-services/config').catch(e => ({ balanceError: e.message })),
        api('/api/admin/ai-services/products').catch(() => ({ products: [] })),
        api('/api/admin/ai-services/orders').catch(() => ({ orders: [] }))
      ]);

      cfg = cfgRes || {};
      if (Array.isArray(prodRes)) {
        products = prodRes;
      } else if (prodRes && Array.isArray(prodRes.products)) {
        products = prodRes.products;
      }
      if (ordRes && Array.isArray(ordRes.orders)) {
        orders = ordRes.orders;
      } else if (Array.isArray(ordRes)) {
        orders = ordRes;
      }
    } catch (err) {
      target.innerHTML = `
        <div class="admin-box" style="text-align:center;padding:40px">
          <div style="font-size:36px;margin-bottom:10px">⚠️</div>
          <h3 style="color:var(--red);margin-bottom:8px">Có lỗi khi tải danh mục AI Services</h3>
          <p style="color:var(--text-muted);font-size:13px">${esc(err.message)}</p>
          <button type="button" class="btn btn-primary btn-sm" onclick="window.AdminModule.show('ai-services')">Thử lại</button>
        </div>
      `;
      return;
    }

    AdminState.aiProductsCache = products;
    AdminState.aiOrdersCache = orders;
    AdminState.aiStockFilter = 'all';

    const totalAvailable = products.reduce((sum, p) => sum + (Number(p.available) || 0), 0);
    const inStockCount = products.filter(p => p.active && Number(p.available) > 0).length;
    const outOfStockCount = products.filter(p => p.active && Number(p.available) <= 0).length;
    const disabledCount = products.filter(p => !p.active).length;

    let balanceText = '—';
    if (cfg.balance !== null && cfg.balance !== undefined) {
      balanceText = typeof cfg.balance === 'number' ? moneyVnd(cfg.balance) : String(cfg.balance);
    } else if (cfg.balanceError) {
      balanceText = 'Chưa kết nối API';
    }

    target.innerHTML = `
      <div class="admin-dashboard-container">
        <!-- Header Strip -->
        <div class="admin-header-box">
          <div class="admin-header-info">
            <span class="role-pill role-admin">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px;vertical-align:-2px;margin-right:4px"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 7h10M7 12h10M7 17h10"/></svg>
              KHO TÀI KHOẢN AI, VPN &amp; MXH - CANBOSO
            </span>
            <h2>Dịch Vụ Kho Tài Khoản AI &amp; Nâng Cấp Số</h2>
            <p>Tự động bàn giao tài khoản ChatGPT Plus, Canva Pro, Claude Pro, Netflix, VPN qua API nhà cung cấp tự động 24/7.</p>
          </div>
          <div class="admin-header-actions">
            <button type="button" class="btn btn-primary btn-sm" onclick="window.AdminModule.syncAIProducts()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px;vertical-align:-2px;margin-right:4px"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>
              Đồng Bộ Gói AI &amp; VPN
            </button>
          </div>
        </div>

        <!-- KPI Metrics Grid -->
        <div class="admin-kpis-grid" style="grid-template-columns:repeat(auto-fit, minmax(180px, 1fr));margin-bottom:18px">
          <div class="admin-kpi-card">
            <div class="kpi-icon" style="color:${cfg.hasKey ? 'var(--green)' : 'var(--yellow)'}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:24px;height:24px"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Trạng Thái API</span>
              <b class="kpi-val" style="font-size:15px">${cfg.hasKey ? '<span style="color:var(--green)">Đang Kết Nối</span>' : '<span style="color:var(--yellow)">Chưa Cài Key</span>'}</b>
              <span class="kpi-sub">${esc(cfg.apiUrl || 'canboso.com')}</span>
            </div>
          </div>
          <div class="admin-kpi-card">
            <div class="kpi-icon" style="color:var(--primary)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:24px;height:24px"><circle cx="12" cy="12" r="10"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><line x1="12" y1="6" x2="12" y2="18"/></svg>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Số Dư Kho Hàng API</span>
              <b class="kpi-val" style="font-size:16px;color:var(--primary)">${esc(balanceText)}</b>
              <span class="kpi-sub">Trừ tự động khi mua hàng</span>
            </div>
          </div>
          <div class="admin-kpi-card">
            <div class="kpi-icon" style="color:var(--green, #10b981)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:24px;height:24px"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.29 7 12 12 20.71 7"/><line x1="12" y1="22" x2="12" y2="12"/></svg>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Tổng Kho Sẵn Có</span>
              <b class="kpi-val" style="color:var(--green)">${totalAvailable.toLocaleString('vi-VN')} Slot</b>
              <span class="kpi-sub"><span style="color:var(--green)">● ${inStockCount} gói còn</span> · <span style="color:var(--red)">${outOfStockCount} hết</span></span>
            </div>
          </div>
          <div class="admin-kpi-card">
            <div class="kpi-icon" style="color:var(--purple, #a855f7)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:24px;height:24px"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 7h10M7 12h10M7 17h10"/></svg>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Sản Phẩm Trong Kho</span>
              <b class="kpi-val">${products.length || cfg.productsCount || 0} Gói</b>
              <span class="kpi-sub">Đang bán: ${products.filter(p => p.active).length} gói</span>
            </div>
          </div>
          <div class="admin-kpi-card">
            <div class="kpi-icon" style="color:var(--blue, #3b82f6)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:24px;height:24px"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
            </div>
            <div class="kpi-data">
              <span class="kpi-label">Đơn Hàng Đã Bán</span>
              <b class="kpi-val">${orders.length} Đơn</b>
              <span class="kpi-sub">Lợi nhuận: +${cfg.profitPercent || 20}%</span>
            </div>
          </div>
        </div>

        <!-- Config Box -->
        <div class="admin-box" style="margin-bottom:18px">
          <div class="admin-box-title" style="margin-bottom:14px">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px;height:16px;vertical-align:-2px"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
            Cấu Hình Kết Nối API Kho Hàng Canboso
          </div>
          <form id="adminAIServicesForm" class="form" style="display:flex;flex-direction:column;gap:14px">
            <div class="admin-form-grid">
              <div class="admin-field">
                <label>API Key / Buyer Key Canboso</label>
                <input type="text" name="apiKey" value="${esc(cfg.apiKey || '')}" placeholder="${cfg.hasKey ? '••••••••' : 'Nhập API Key Canboso'}">
              </div>
              <div class="admin-field">
                <label>API Endpoint URL</label>
                <input type="text" name="apiUrl" value="${esc(cfg.apiUrl || 'https://canboso.com')}">
              </div>
              <div class="admin-field">
                <label>Tỷ Lệ Lợi Nhuận Tăng Thêm (%)</label>
                <input type="number" name="profitPercent" value="${cfg.profitPercent || 20}" step="1">
              </div>
            </div>
            <div style="display:flex;justify-content:flex-end;margin-top:6px">
              <button type="submit" class="btn btn-primary btn-sm" id="btnSaveAIServices">
                Lưu Cấu Hình AI Services ↗
              </button>
            </div>
          </form>
        </div>

        <!-- Management Box: Products & Orders -->
        <div class="admin-box">
          <div class="admin-toolbar" style="margin-bottom:14px">
            <div class="admin-filters">
              <button type="button" class="admin-filter-chip active" id="aiTabProductsBtn" onclick="window.AdminModule.switchAIServicesTab('products')">
                📦 Gói Sản Phẩm AI &amp; VPN (${products.length})
              </button>
              <button type="button" class="admin-filter-chip" id="aiTabOrdersBtn" onclick="window.AdminModule.switchAIServicesTab('orders')">
                🛒 Lịch Sử Mua Hàng (${orders.length})
              </button>
            </div>
          </div>

          <!-- Tab 1: Products Table -->
          <div id="aiProductsContainer">
            <div class="admin-toolbar" style="margin-bottom:12px;gap:10px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap">
              <div class="admin-search-wrapper" style="max-width:320px;flex:1">
                <input type="text" id="aiProductSearchInp" class="admin-search-input" placeholder="Tìm gói theo tên, mã hoặc trạng thái…" oninput="window.AdminModule.filterAIProducts()">
              </div>
              <div class="admin-filters" style="display:flex;gap:6px;flex-wrap:wrap">
                <button type="button" class="admin-filter-chip active" id="aiStockFilterAll" onclick="window.AdminModule.setAIStockFilter('all')">
                  Tất Cả (${products.length})
                </button>
                <button type="button" class="admin-filter-chip" id="aiStockFilterInStock" onclick="window.AdminModule.setAIStockFilter('in_stock')" style="color:#34d399">
                  ✓ Còn Hàng (${inStockCount})
                </button>
                <button type="button" class="admin-filter-chip" id="aiStockFilterOutOfStock" onclick="window.AdminModule.setAIStockFilter('out_of_stock')" style="color:#f87171">
                  ✕ Hết Hàng (${outOfStockCount})
                </button>
                <button type="button" class="admin-filter-chip" id="aiStockFilterDisabled" onclick="window.AdminModule.setAIStockFilter('disabled')">
                  ⏸ Tạm Dừng (${disabledCount})
                </button>
              </div>
            </div>

            <div class="admin-table-responsive">
              <table class="admin-table admin-table-mobile-card">
                <thead>
                  <tr>
                    <th style="width:60px">ID</th>
                    <th>Tên Gói Dịch Vụ</th>
                    <th>Danh Mục</th>
                    <th style="text-align:center">Tồn Kho (Số Lượng)</th>
                    <th>Giá Gốc</th>
                    <th>Giá Bán</th>
                    <th>Trạng Thái</th>
                    <th style="text-align:right">Thao Tác</th>
                  </tr>
                </thead>
                <tbody id="aiProductsTbody">
                  ${renderAIProductsRows(products)}
                </tbody>
              </table>
            </div>
          </div>

          <!-- Tab 2: Orders Table -->
          <div id="aiOrdersContainer" class="hidden">
            <div class="admin-table-responsive">
              <table class="admin-table admin-table-mobile-card">
                <thead>
                  <tr>
                    <th style="width:60px">Mã Đơn</th>
                    <th>Khách Hàng</th>
                    <th>Gói Dịch Vụ</th>
                    <th>Giá Tiền</th>
                    <th>Thông Tin Bàn Giao</th>
                    <th>Trạng Thái</th>
                    <th>Thời Gian</th>
                  </tr>
                </thead>
                <tbody>
                  ${orders.length > 0 ? orders.map(o => `
                    <tr>
                      <td data-label="Mã Đơn"><b style="font-family:monospace;color:var(--primary)">#${o.id}</b></td>
                      <td data-label="Khách Hàng"><b>${esc(o.username || o.user_id)}</b></td>
                      <td data-label="Gói Dịch Vụ"><b>${esc(o.product_name || o.product_id)}</b></td>
                      <td data-label="Giá Tiền"><b style="color:var(--green)">${money(o.price || 0)}</b></td>
                      <td data-label="Bàn Giao">
                        <code style="font-size:11.5px;word-break:break-all">${esc(o.delivery_info || o.account_info || '—')}</code>
                      </td>
                      <td data-label="Trạng Thái"><span class="admin-badge badge-success">${esc(o.status || 'Completed')}</span></td>
                      <td data-label="Thời Gian"><small style="color:var(--text-muted)">${esc(o.created_at || '—')}</small></td>
                    </tr>
                  `).join('') : `
                    <tr>
                      <td colspan="7" style="text-align:center;padding:24px;color:var(--text-muted)">
                        Chưa có đơn hàng tài khoản AI nào trên hệ thống.
                      </td>
                    </tr>
                  `}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;

    // Form submit listener
    $('#adminAIServicesForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const f = new FormData(e.target);
      const btn = $('#btnSaveAIServices');
      if (btn) { btn.disabled = true; btn.textContent = 'Đang lưu…'; }

      try {
        await api('/api/admin/ai-services/config', {
          method: 'POST',
          body: {
            apiKey: f.get('apiKey'),
            apiUrl: f.get('apiUrl'),
            profitPercent: Number(f.get('profitPercent'))
          }
        });
        toast('Đã lưu cấu hình AI Services thành công!', 'success');
      } catch (err) {
        toast(err.message, 'error');
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'Lưu Cấu Hình AI Services ↗'; }
      }
    });
  }

  function renderAIProductsRows(products) {
    if (!products || products.length === 0) {
      return '<tr><td colspan="8" style="text-align:center;padding:24px;color:var(--text-muted)">Không có gói dịch vụ AI nào phù hợp với bộ lọc hiện tại.</td></tr>';
    }
    return products.map(p => {
      const avail = Number(p.available ?? 0);
      const isOutOfStock = avail <= 0;
      const stockBadge = isOutOfStock
        ? '<span class="admin-badge badge-danger" style="font-weight:700;display:inline-block">Hết hàng (0)</span>'
        : `<span class="admin-badge badge-success" style="font-weight:700;display:inline-block">Còn ${avail.toLocaleString('vi-VN')} acc</span>`;
      const soldInfo = p.sold ? `<small style="display:block;color:var(--text-muted);font-size:10.5px;margin-top:2px">Đã bán: ${Number(p.sold).toLocaleString('vi-VN')}</small>` : '';

      return `
      <tr>
        <td data-label="ID"><b style="font-family:monospace;color:var(--text-muted)">#${p.product_id || p.id}</b></td>
        <td data-label="Tên Gói">
          <b>${esc(p.name)}</b>
          ${p.product_type ? `<span style="font-size:10.5px;color:var(--text-dim);margin-left:4px">(${esc(p.product_type)})</span>` : ''}
        </td>
        <td data-label="Danh Mục"><span class="admin-badge badge-info">${esc(p.category || 'AI')}</span></td>
        <td data-label="Tồn Kho" style="text-align:center">
          ${stockBadge}
          ${soldInfo}
        </td>
        <td data-label="Giá Gốc">${money(p.original_price || 0)}</td>
        <td data-label="Giá Bán"><b style="color:var(--green)">${money(p.selling_price || p.effectivePrice || p.price || 0)}</b></td>
        <td data-label="Trạng Thái">
          <span class="admin-badge ${p.active ? 'badge-success' : 'badge-danger'}">
            ${p.active ? 'Đang bán' : 'Tạm dừng'}
          </span>
        </td>
        <td data-label="Thao Tác" style="text-align:right">
          <button type="button" class="btn btn-ghost btn-xs" onclick="window.AdminModule.toggleAIProduct('${p.product_id || p.id}', ${!p.active})">
            ${p.active ? 'Tạm Dừng' : 'Bật Bán'}
          </button>
        </td>
      </tr>
    `;
    }).join('');
  }

  function setAIStockFilter(filter) {
    AdminState.aiStockFilter = filter;
    ['all', 'in_stock', 'out_of_stock', 'disabled'].forEach(f => {
      const chip = $(`#aiStockFilter${f === 'all' ? 'All' : f === 'in_stock' ? 'InStock' : f === 'out_of_stock' ? 'OutOfStock' : 'Disabled'}`);
      if (chip) chip.classList.toggle('active', f === filter);
    });
    filterAIProducts();
  }

  function filterAIProducts() {
    const q = ($('#aiProductSearchInp')?.value || '').trim().toLowerCase();
    const stockFilter = AdminState.aiStockFilter || 'all';
    const all = AdminState.aiProductsCache || [];
    const filtered = all.filter(p => {
      const avail = Number(p.available || 0);
      if (stockFilter === 'in_stock' && (!p.active || avail <= 0)) return false;
      if (stockFilter === 'out_of_stock' && (!p.active || avail > 0)) return false;
      if (stockFilter === 'disabled' && p.active) return false;

      if (!q) return true;
      const matchText = String(p.name || '').toLowerCase().includes(q)
        || String(p.product_id || p.id).includes(q)
        || String(p.category || '').toLowerCase().includes(q)
        || String(p.product_type || '').toLowerCase().includes(q);
      if (matchText) return true;
      if (q === 'het' || q === 'het hang' || q === '0') {
        return avail === 0;
      }
      if (q === 'con' || q === 'con hang') {
        return avail > 0;
      }
      return false;
    });
    const tbody = $('#aiProductsTbody');
    if (tbody) tbody.innerHTML = renderAIProductsRows(filtered);
  }

  function switchAIServicesTab(tab) {
    const prodBox = $('#aiProductsContainer');
    const ordBox = $('#aiOrdersContainer');
    const btnProd = $('#aiTabProductsBtn');
    const btnOrd = $('#aiTabOrdersBtn');

    if (tab === 'products') {
      prodBox?.classList.remove('hidden');
      ordBox?.classList.add('hidden');
      btnProd?.classList.add('active');
      btnOrd?.classList.remove('active');
    } else {
      prodBox?.classList.add('hidden');
      ordBox?.classList.remove('hidden');
      btnProd?.classList.remove('active');
      btnOrd?.classList.add('active');
    }
  }

  async function syncAIProducts() {
    try {
      toast('Đang đồng bộ gói AI từ đối tác…', 'info');
      const res = await api('/api/admin/ai-services/sync-products', { method: 'POST' });
      toast(res.message || 'Đồng bộ gói AI thành công!', 'success');
      showAdminDashboard('ai-services');
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  async function toggleAIProduct(productId, active) {
    try {
      await api('/api/admin/ai-services/toggle-product', {
        method: 'POST',
        body: { productId, active: active ? 1 : 0 }
      });
      toast(`Đã ${active ? 'bật bán' : 'tạm dừng'} sản phẩm #${productId}!`, 'success');
      const item = (AdminState.aiProductsCache || []).find(p => String(p.product_id || p.id) === String(productId));
      if (item) item.active = active ? 1 : 0;
      filterAIProducts();
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  // Export public API
  window.AdminModule = {
    show: showAdminDashboard,
    openCreateProductModal,
    openEditProductModal,
    deleteProduct,
    showOrderDetails,
    updateOrderStatus,
    approveTopup,
    rejectTopup,
    setTopupFilter,
    updateUserRole,
    toggleUserBlock,
    openAdjustBalanceModal,
    deleteChildPanel,
    updateChildPanelStatus,
    extendChildPanelDays,
    openCreateVoucherModal,
    deleteVoucher,
    sendBackupToTelegram,
    handleTeleModeChange,
    selectTeleUser,
    insertTeleTag,
    switchSubso1Tab,
    filterSubso1Services,
    syncSubso1Services,
    toggleSubso1Service,
    syncSubso1Order,
    switchHupSMSTab,
    switchThapCamTab,
    syncThapCamServices,
    syncThapCamOrder,
    switchAIServicesTab,
    filterAIProducts,
    setAIStockFilter,
    syncAIProducts,
    toggleAIProduct,
    handleImageUpload,
    updateImgPreview,
    testBankWebhook,
    copyText,
    closeModal,
    toggleMobileSidebar
  };

  // Override window.showAdminDashboard so all existing triggers work seamlessly
  window.showAdminDashboard = showAdminDashboard;

  // Bind Sidebar Search when document is ready
  document.addEventListener('DOMContentLoaded', () => {
    const sbSearch = $('#adminSidebarSearch');
    if (sbSearch) {
      sbSearch.addEventListener('input', () => {
        const q = sbSearch.value.trim().toLowerCase();
        $$('#adminFullNav .dash-nav-item').forEach(item => {
          const tab = item.dataset.adminTab || '';
          const text = item.textContent.toLowerCase();
          const match = !q || text.includes(q) || tab.includes(q)
            || (q === 'api' && ['subso1', 'hupsms', 'ai-services', 'bank', 'card', 'settings'].includes(tab))
            || ((q.includes('tien') || q.includes('nap')) && ['topups', 'bank', 'card'].includes(tab));
          item.style.display = match ? '' : 'none';
        });
      });
    }
  });

})();
