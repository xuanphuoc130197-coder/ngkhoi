/**
 * NKHOI SHOP — INSTANT GLOBAL OMNISEARCH ENGINE (omnisearch.js)
 * High-speed instant search across Products, Social Buff, AI Services, Zalo OTP & Child Panels
 * Accessible keyboard navigation (Up, Down, Enter, Esc) & Shortcut (Ctrl/Cmd + K)
 */

(function () {
  'use strict';

  var SERVICES_INDEX = [
    {
      id: 'srv-buff-fb',
      name: 'Buff Tương Tác Facebook (Like, Sub, Follow, Comment)',
      category: 'Buff MXH',
      price: 'Từ 2đ / lượt',
      badge: 'HOT',
      action: function () { if (window.openSubso1OrderModal) window.openSubso1OrderModal(); }
    },
    {
      id: 'srv-buff-tt',
      name: 'Buff Tương Tác TikTok (Follow, Tim, View, Chia sẻ, Live)',
      category: 'Buff MXH',
      price: 'Từ 5đ / lượt',
      badge: 'HOT',
      action: function () { if (window.openSubso1OrderModal) window.openSubso1OrderModal(); }
    },
    {
      id: 'srv-buff-ig',
      name: 'Buff Tương Tác Instagram (Follower, Like, Reel View)',
      category: 'Buff MXH',
      price: 'Từ 10đ / lượt',
      badge: 'TOP',
      action: function () { if (window.openSubso1OrderModal) window.openSubso1OrderModal(); }
    },
    {
      id: 'srv-buff-yt',
      name: 'Buff YouTube (Subcribe, Giờ xem 4000h, View chất lượng)',
      category: 'Buff MXH',
      price: 'Từ 15đ / lượt',
      badge: 'VIP',
      action: function () { if (window.openSubso1OrderModal) window.openSubso1OrderModal(); }
    },
    {
      id: 'srv-zalo-otp',
      name: 'Thuê Sim OTP Zalo 24/7 (Nhận mã xác thực tự động)',
      category: 'Thuê Số Sim',
      price: 'Từ 1.000đ / số',
      badge: 'TỰ ĐỘNG',
      action: function () { if (window.openZaloRentalModal) window.openZaloRentalModal(); }
    },
    {
      id: 'srv-ai-gpt',
      name: 'Tài Khoản ChatGPT Plus / OpenAI Pro / Team Bản Quyền',
      category: 'Dịch Vụ AI',
      price: 'Từ 45.000đ',
      badge: 'BEST',
      action: function () { if (window.openAiServicesModal) window.openAiServicesModal(); }
    },
    {
      id: 'srv-ai-claude',
      name: 'Tài Khoản Claude Pro 3.5 Sonnet / Anthropic VIP',
      category: 'Dịch Vụ AI',
      price: 'Từ 85.000đ',
      badge: 'HOT',
      action: function () { if (window.openAiServicesModal) window.openAiServicesModal(); }
    },
    {
      id: 'srv-ai-canva',
      name: 'Nâng Cấp Canva Pro Giáo Dục & Vĩnh Viễn Không Giới Hạn',
      category: 'Dịch Vụ AI',
      price: 'Từ 35.000đ',
      badge: 'SALE',
      action: function () { if (window.openAiServicesModal) window.openAiServicesModal(); }
    },
    {
      id: 'srv-keo-mem',
      name: 'Kéo Mem Nhóm Zalo Theo Tệp Khách Tiềm Năng',
      category: 'Zalo Marketing',
      price: 'Từ 150đ / mem',
      badge: 'HOT',
      action: function () { if (window.openKeoMemZaloModal) window.openKeoMemZaloModal(); }
    },
    {
      id: 'srv-child-panel',
      name: 'Thuê Web Con Riêng Biệt (Reseller Child-Panel Tự Động Kiếm Tiền)',
      category: 'Đại Lý Web Con',
      price: '60.000đ / tháng (gốc 70k)',
      badge: 'ƯU ĐÃI',
      action: function () { if (window.openChildPanelModal) window.openChildPanelModal(); }
    },
    {
      id: 'srv-bot-zalo',
      name: 'Hệ Thống Thuê & Tùy Biến Sub-Bot Zalo 24/7 (Source Bot VIP)',
      category: 'Bot Zalo',
      price: 'Từ 50.000đ',
      badge: 'VIP',
      action: function () { window.location.href = '/thuebot'; }
    },
    {
      id: 'srv-topup-vietqr',
      name: 'Nạp Tiền VietQR Napas 24/7 (Xử lý tự động 3 giây)',
      category: 'Ví Số Dư',
      price: 'Nạp từ 10.000đ',
      badge: '3S',
      action: function () { if (window.openTopupModal) window.openTopupModal(); }
    },
    {
      id: 'srv-pricing-list',
      name: 'Bảng Giá Dịch Vụ Niêm Yết & Cấp Bậc Đại Lý Chiết Khấu',
      category: 'Bảng Giá',
      price: 'Công khai 24/7',
      badge: 'XEM',
      action: function () { window.location.href = '/bang-gia'; }
    },
    {
      id: 'srv-tele-cskh',
      name: 'Liên Hệ CSKH Telegram 24/7 (@NKHOI)',
      category: 'Hỗ Trợ',
      price: 'Trực Tuyến 24/7',
      badge: 'TELEGRAM',
      action: function () { window.open('https://t.me/NKHOI', '_blank'); }
    },
    {
      id: 'srv-tele-bot',
      name: 'Bot Telegram Nhận Biến Động Số Dư & OTP (@nkhoi_shop_bot)',
      category: 'Thông Báo',
      price: 'Miễn phí',
      badge: 'BOT AI',
      action: function () { window.open('https://t.me/nkhoi_shop_bot', '_blank'); }
    }
  ];

  function formatPrice(p) {
    if (!p) return 'Liên hệ';
    return Number(p).toLocaleString('vi-VN') + 'đ';
  }

  function initOmnisearch() {
    var searchInputs = document.querySelectorAll('#homeCatalogSearchInput, [data-omnisearch]');
    if (!searchInputs.length) return;

    searchInputs.forEach(function (input) {
      // Create or attach dropdown
      var wrapper = input.parentElement;
      if (!wrapper) return;
      wrapper.style.position = 'relative';

      var dropdown = wrapper.querySelector('.omnisearch-dropdown');
      if (!dropdown) {
        dropdown = document.createElement('div');
        dropdown.className = 'omnisearch-dropdown hidden';
        dropdown.setAttribute('role', 'listbox');
        wrapper.appendChild(dropdown);
      }

      var activeIndex = -1;

      function renderResults(query) {
        if (!query || query.trim().length < 1) {
          dropdown.classList.add('hidden');
          dropdown.innerHTML = '';
          activeIndex = -1;
          return;
        }

        var q = query.trim().toLowerCase();
        var matchedServices = SERVICES_INDEX.filter(function (s) {
          return s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q);
        });

        var matchedProducts = [];
        if (window.shopProducts && Array.isArray(window.shopProducts)) {
          matchedProducts = window.shopProducts.filter(function (p) {
            return (p.name || '').toLowerCase().includes(q) ||
                   (p.description || '').toLowerCase().includes(q) ||
                   (p.category || '').toLowerCase().includes(q);
          }).slice(0, 5);
        }

        var totalCount = matchedServices.length + matchedProducts.length;

        if (totalCount === 0) {
          dropdown.innerHTML = '<div class="omni-empty">Không tìm thấy sản phẩm hoặc dịch vụ phù hợp với "' + escapeHtml(query) + '"</div>';
          dropdown.classList.remove('hidden');
          return;
        }

        var html = '<div class="omni-results-scroll">';

        // 1. Matched Products
        if (matchedProducts.length > 0) {
          html += '<div class="omni-section-title">KHO SẢN PHẨM SỐ (' + matchedProducts.length + ')</div>';
          matchedProducts.forEach(function (p, idx) {
            html += '<div class="omni-item" data-type="product" data-id="' + p.id + '" role="option">';
            html += '  <div class="omni-item-icon">📦</div>';
            html += '  <div class="omni-item-info">';
            html += '    <div class="omni-item-name">' + highlightMatch(p.name, q) + '</div>';
            html += '    <div class="omni-item-meta"><span class="omni-cat">' + escapeHtml(p.category) + '</span> · <span class="omni-price">' + formatPrice(p.price) + '</span></div>';
            html += '  </div>';
            html += '  <button type="button" class="omni-item-btn">Mua ngay</button>';
            html += '</div>';
          });
        }

        // 2. Matched Services
        if (matchedServices.length > 0) {
          html += '<div class="omni-section-title">DỊCH VỤ MMO & TIỆN ÍCH (' + matchedServices.length + ')</div>';
          matchedServices.forEach(function (s, idx) {
            html += '<div class="omni-item" data-type="service" data-id="' + s.id + '" role="option">';
            html += '  <div class="omni-item-icon">⚡</div>';
            html += '  <div class="omni-item-info">';
            html += '    <div class="omni-item-name">' + highlightMatch(s.name, q) + '</div>';
            html += '    <div class="omni-item-meta"><span class="omni-cat">' + escapeHtml(s.category) + '</span> · <span class="omni-price">' + escapeHtml(s.price) + '</span></div>';
            html += '  </div>';
            html += '  <span class="omni-item-badge">' + escapeHtml(s.badge) + '</span>';
            html += '</div>';
          });
        }

        html += '</div>';
        dropdown.innerHTML = html;
        dropdown.classList.remove('hidden');
        activeIndex = -1;

        // Bind clicks
        var items = dropdown.querySelectorAll('.omni-item');
        items.forEach(function (item) {
          item.addEventListener('click', function () {
            selectItem(item);
          });
        });
      }

      function selectItem(itemEl) {
        var type = itemEl.getAttribute('data-type');
        var id = itemEl.getAttribute('data-id');
        dropdown.classList.add('hidden');

        if (type === 'service') {
          var foundSrv = SERVICES_INDEX.find(function (s) { return s.id === id; });
          if (foundSrv && foundSrv.action) foundSrv.action();
        } else if (type === 'product') {
          if (window.openProductDetailModal) {
            window.openProductDetailModal(id);
          } else {
            // Trigger buy on existing card or store modal
            var buyBtn = document.querySelector('[data-buy="' + id + '"]');
            if (buyBtn) {
              buyBtn.click();
            } else if (window.openStoreAppModal) {
              window.openStoreAppModal();
            }
          }
        }
      }

      function highlightMatch(text, query) {
        if (!text) return '';
        var lower = text.toLowerCase();
        var idx = lower.indexOf(query);
        if (idx === -1) return escapeHtml(text);
        return escapeHtml(text.slice(0, idx)) +
               '<mark class="omni-mark">' + escapeHtml(text.slice(idx, idx + query.length)) + '</mark>' +
               escapeHtml(text.slice(idx + query.length));
      }

      function escapeHtml(s) {
        return String(s || '').replace(/[&<>"']/g, function (c) {
          return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
      }

      function renderDefaultSuggestions() {
        var html = '<div class="omni-section-title" style="padding:8px 12px 4px;font-size:11px;font-weight:800;color:var(--text-dim);letter-spacing:0.5px">💡 GỢI Ý TRUY CẬP NHANH</div>';
        var quickSuggestions = [
          { name: 'Nạp tiền VietQR Napas 24/7 (3 giây)', badge: 'TỰ ĐỘNG', icon: '💳', cat: 'Nạp tiền', action: function() { if (typeof window.openTopupModal === 'function') window.openTopupModal(); else { var b = document.getElementById('topupNavBtn'); if (b) b.click(); } } },
          { name: 'Cài đặt tài khoản & cấu hình Shop', badge: 'CÀI ĐẶT', icon: '⚙️', cat: 'Cài đặt', action: function() { if (typeof window.openSettingsApp === 'function') window.openSettingsApp(); else if (typeof window.showCustomerDashboard === 'function') window.showCustomerDashboard('security'); else if (typeof window.openProfileModal === 'function') window.openProfileModal('security'); } },
          { name: 'Bot Zalo Cloud AI & Thuê SIM OTP Zalo', badge: 'BOT VIP', icon: '🤖', cat: 'Zalo', action: function() { window.location.href = '/thuebot'; } },
          { name: 'Thuê Web Con Riêng Reseller 60k/tháng', badge: 'WEB CON', icon: '🌐', cat: 'Web Con', action: function() { if (typeof window.openChildPanelModal === 'function') window.openChildPanelModal(); else { var b = document.getElementById('childPanelNavBtn'); if (b) b.click(); } } },
          { name: 'Proxy Sạch IPv4/IPv6 & 4G Xoay MMO', badge: 'PROXY', icon: '🛡️', cat: 'Proxy', action: function() { if (typeof window.openProxyApp === 'function') window.openProxyApp(); else { var b = document.getElementById('topProxyNavBtn'); if (b) b.click(); } } }
        ];

        html += '<div class="omni-results-scroll">';
        quickSuggestions.forEach(function(s, idx) {
          html += '<div class="omni-item msb-quick-omni-item" data-idx="' + idx + '" role="option">';
          html += '  <div class="omni-item-icon">' + s.icon + '</div>';
          html += '  <div class="omni-item-info">';
          html += '    <div class="omni-item-name">' + escapeHtml(s.name) + '</div>';
          html += '    <div class="omni-item-meta"><span class="omni-cat">' + escapeHtml(s.cat) + '</span></div>';
          html += '  </div>';
          html += '  <span class="omni-item-badge">' + escapeHtml(s.badge) + '</span>';
          html += '</div>';
        });
        html += '</div>';

        dropdown.innerHTML = html;
        dropdown.classList.remove('hidden');

        dropdown.querySelectorAll('.msb-quick-omni-item').forEach(function(item) {
          item.addEventListener('click', function() {
            var idx = parseInt(item.getAttribute('data-idx'), 10);
            dropdown.classList.add('hidden');
            if (quickSuggestions[idx] && quickSuggestions[idx].action) {
              quickSuggestions[idx].action();
            }
          });
        });
      }

      // Input event
      input.addEventListener('input', function (e) {
        if (e.target.value.trim().length >= 1) {
          renderResults(e.target.value);
        } else {
          renderDefaultSuggestions();
        }
      });

      input.addEventListener('focus', function () {
        if (input.value.trim().length >= 1) {
          renderResults(input.value);
        } else {
          renderDefaultSuggestions();
        }
      });

      // Keyboard navigation
      input.addEventListener('keydown', function (e) {
        var items = dropdown.querySelectorAll('.omni-item');
        if (!items.length || dropdown.classList.contains('hidden')) return;

        if (e.key === 'ArrowDown') {
          e.preventDefault();
          activeIndex = (activeIndex + 1) % items.length;
          updateActiveItem(items);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          activeIndex = (activeIndex - 1 + items.length) % items.length;
          updateActiveItem(items);
        } else if (e.key === 'Enter') {
          if (activeIndex >= 0 && activeIndex < items.length) {
            e.preventDefault();
            selectItem(items[activeIndex]);
          }
        } else if (e.key === 'Escape') {
          dropdown.classList.add('hidden');
        }
      });

      function updateActiveItem(items) {
        items.forEach(function (it, idx) {
          if (idx === activeIndex) {
            it.classList.add('omni-item-active');
            it.scrollIntoView({ block: 'nearest' });
          } else {
            it.classList.remove('omni-item-active');
          }
        });
      }

      // Click outside to close
      document.addEventListener('click', function (e) {
        if (!wrapper.contains(e.target)) {
          dropdown.classList.add('hidden');
        }
      });
    });

    // Global shortcut Ctrl+K / Cmd+K
    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        var mainSearch = document.getElementById('menuSuggestionInput') || document.getElementById('homeCatalogSearchInput');
        if (mainSearch) {
          mainSearch.focus();
          mainSearch.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
    });

    initMenuMoreDropdown();
  }

  function initMenuMoreDropdown() {
    var moreWrap = document.getElementById('topNavMoreWrap');
    var trigger = document.getElementById('topDropdownTrigger');

    if (!moreWrap || !trigger) return;

    // Toggle on click
    trigger.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      moreWrap.classList.toggle('open');
    });

    // Close when clicking outside
    document.addEventListener('click', function (e) {
      if (!moreWrap.contains(e.target)) {
        moreWrap.classList.remove('open');
      }
    });

    // Close on Escape
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        moreWrap.classList.remove('open');
      }
    });

    // 1. Nạp tiền
    var topupBtn = document.getElementById('topNavMoreTopup');
    if (topupBtn) {
      topupBtn.addEventListener('click', function (e) {
        e.preventDefault();
        moreWrap.classList.remove('open');
        if (typeof window.openTopupModal === 'function') {
          window.openTopupModal(100000);
        } else {
          var b = document.getElementById('topupNavBtn');
          if (b) b.click();
        }
      });
    }

    // 2. Cài đặt
    var settingsBtn = document.getElementById('topNavMoreSettings');
    if (settingsBtn) {
      settingsBtn.addEventListener('click', function (e) {
        e.preventDefault();
        moreWrap.classList.remove('open');
        if (typeof window.openSettingsApp === 'function') {
          window.openSettingsApp();
        } else if (typeof window.showCustomerDashboard === 'function') {
          window.showCustomerDashboard('security');
        } else if (typeof window.openProfileModal === 'function') {
          window.openProfileModal('security');
        }
      });
    }

    // 5. Proxy
    var proxyBtn = document.getElementById('topNavMoreProxy');
    if (proxyBtn) {
      proxyBtn.addEventListener('click', function (e) {
        e.preventDefault();
        moreWrap.classList.remove('open');
        if (typeof window.openProxyApp === 'function') {
          window.openProxyApp();
        } else {
          var b = document.getElementById('topProxyNavBtn');
          if (b) b.click();
        }
      });
    }

    // Close dropdown when any item clicked
    moreWrap.querySelectorAll('.dnav-dropdown-item').forEach(function (item) {
      item.addEventListener('click', function () {
        moreWrap.classList.remove('open');
      });
    });
  }

  function initAll() {
    initOmnisearch();
    initMenuMoreDropdown();
  }

  window.NKhoiOmnisearch = {
    init: initAll
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
})();
