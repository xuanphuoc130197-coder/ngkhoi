/**
 * NKHOI SHOP — DUAL LANGUAGE ENGINE (i18n.js)
 * Supports: Vietnamese (vi) [Default] & English (en)
 * Preserves existing Vietnamese texts with seamless toggle & persistence
 */

(function () {
  'use strict';

  var STORAGE_KEY = 'nkhoi_lang';
  var DEFAULT_LANG = 'vi';

  var dictionary = {
    vi: {
      // Navigation
      nav_home: 'Trang Chủ',
      nav_store: 'Cửa Hàng',
      nav_buff: 'Buff MXH',
      nav_other: 'Dịch Vụ Khác',
      nav_pricing: 'Bảng Giá',
      nav_child_panel: 'Thuê Web Con',
      nav_affiliate: 'Tiếp Thị Liên Kết',
      nav_api: 'API Tích Hợp',
      nav_cart: 'Giỏ Hàng',
      nav_wallet: 'Số Dư Ví',
      nav_topup: 'Nạp Tiền',
      nav_login: 'Đăng Nhập',
      nav_register: 'Đăng Ký',
      nav_logout: 'Thoát',
      nav_profile: 'Tài Khoản',
      nav_admin: 'Quản Trị',
      nav_child_owner: 'Quản Lý Web Con',

      // Theme
      theme_light: 'Giao diện Sáng',
      theme_dark: 'Giao diện Tối',
      theme_toggle: 'Đổi Giao Diện',
      lang_toggle: 'English',

      // Hero & Search
      hero_badge: 'HỆ THỐNG DỊCH VỤ SỐ MMO TỰ ĐỘNG 24/7',
      hero_title: 'Sàn Dịch Vụ Số & Giải Pháp Tự Động Hóa MMO',
      hero_desc: 'Cung cấp tài khoản, phần mềm bản quyền, buff tương tác mạng xã hội, thuê số OTP Zalo và cho thuê website con riêng biệt.',
      search_placeholder: 'Tìm kiếm sản phẩm, dịch vụ MXH, sim OTP, web con...',
      search_btn: 'Tìm Kiếm',
      search_all_results: 'Xem tất cả kết quả',
      search_no_results: 'Không tìm thấy kết quả phù hợp.',

      // Stats
      stat_orders: 'Đơn Đã Giao',
      stat_users: 'Khách Hàng',
      stat_uptime: 'Tự Động Hóa',
      stat_support: 'Hỗ Trợ Kỹ Thuật',

      // Services Hub
      services_title: 'Trung Tâm Dịch Vụ MMO',
      service_store_title: 'Kho Tài Khoản Số',
      service_store_desc: 'Bản quyền AI, VPN, Mail, Tool MMO giao tức thì.',
      service_buff_title: 'Tăng Tương Tác MXH',
      service_buff_desc: 'Buff Facebook, TikTok, Instagram, YouTube siêu tốc.',
      service_keomem_title: 'Kéo Mem Nhóm Zalo',
      service_keomem_desc: 'Kéo thành viên nhóm Zalo đúng tệp khách tiềm năng.',
      service_ai_title: 'Dịch Vụ Tài Khoản AI',
      service_ai_desc: 'ChatGPT Plus, Claude Pro, Canva, Midjourney ổn định.',
      service_otp_title: 'Thuê Sim OTP Zalo',
      service_otp_desc: 'Thuê số nhận mã xác thực 24/7, hoàn tiền nếu lỗi.',
      service_child_title: 'Thuê Web Con Riêng',
      service_child_desc: 'Sở hữu sàn riêng tự động kiếm lợi nhuận 60k/tháng.',

      // Products & Store
      featured_title: 'Sản Phẩm Nổi Bật',
      view_store_btn: 'Vào Cửa Hàng Toàn Diện',
      stock_in: 'Còn hàng',
      stock_out: 'Hết hàng',
      btn_buy_now: 'Mua Ngay',
      btn_add_cart: 'Thêm Giỏ Hàng',
      price_currency: 'đ',

      // Trust
      trust_fast_title: 'Giao Dịch Tự Động 100%',
      trust_fast_desc: 'Hệ thống xử lý và bàn giao đơn hàng tức thì trong vòng 5 giây.',
      trust_refund_title: 'Cam Kết Hoàn Tiền',
      trust_refund_desc: 'Hoàn tiền 100% về số dư ví nếu dịch vụ gặp lỗi hoặc quá hạn.',
      trust_sec_title: 'Bảo Mật Chuẩn 2FA',
      trust_sec_desc: 'Mã hóa tài khoản, tích hợp OTP email và cảnh báo Telegram.',
      trust_supp_title: 'Hỗ Trợ Kỹ Thuật 24/7',
      trust_supp_desc: 'Đội ngũ trực tuyến xử lý thắc mắc qua Zalo & Telegram.',

      // Dashboard
      dash_overview: 'Tổng Quan',
      dash_orders: 'Đơn Hàng Đã Mua',
      dash_wallet: 'Ví & Lịch Sử Giao Dịch',
      dash_security: 'Bảo Mật & 2FA',
      dash_affiliate: 'Tiếp Thị Liên Kết',
      dash_api: 'Tích Hợp API',
      dash_topup_btn: 'Nạp Tiền Ngay',
      dash_balance_label: 'Số dư khả dụng',

      // Actions
      action_copy: 'Sao chép',
      action_copied: 'Đã sao chép!',
      action_close: 'Đóng',
      action_save: 'Lưu thay đổi',
      action_cancel: 'Hủy bỏ',
      action_filter: 'Lọc',
      action_search: 'Tìm kiếm'
    },
    en: {
      // Navigation
      nav_home: 'Home',
      nav_store: 'Store',
      nav_buff: 'Social Boost',
      nav_other: 'Other Services',
      nav_pricing: 'Pricing',
      nav_child_panel: 'Child Panel',
      nav_affiliate: 'Affiliate',
      nav_api: 'API Docs',
      nav_cart: 'Cart',
      nav_wallet: 'Wallet',
      nav_topup: 'Top Up',
      nav_login: 'Sign In',
      nav_register: 'Sign Up',
      nav_logout: 'Logout',
      nav_profile: 'My Account',
      nav_admin: 'Admin Panel',
      nav_child_owner: 'Panel Owner',

      // Theme
      theme_light: 'Light Mode',
      theme_dark: 'Dark Mode',
      theme_toggle: 'Toggle Theme',
      lang_toggle: 'Tiếng Việt',

      // Hero & Search
      hero_badge: '24/7 AUTOMATED MMO DIGITAL PLATFORM',
      hero_title: 'Premium Digital Services & MMO Automation',
      hero_desc: 'High-speed delivery of digital accounts, software keys, social media growth, Zalo OTP verification and turnkey reseller child panels.',
      search_placeholder: 'Search products, social boost, sim OTP, child panels...',
      search_btn: 'Search',
      search_all_results: 'View all results',
      search_no_results: 'No matching results found.',

      // Stats
      stat_orders: 'Orders Delivered',
      stat_users: 'Active Clients',
      stat_uptime: 'Automation',
      stat_support: '24/7 Support',

      // Services Hub
      services_title: 'MMO Services Hub',
      service_store_title: 'Digital Accounts',
      service_store_desc: 'AI subscriptions, VPNs, Mail, MMO Tools with instant delivery.',
      service_buff_title: 'Social Growth',
      service_buff_desc: 'Fast engagement for Facebook, TikTok, Instagram, YouTube.',
      service_keomem_title: 'Zalo Group Growth',
      service_keomem_desc: 'Targeted member invites for active business communities.',
      service_ai_title: 'AI Services',
      service_ai_desc: 'ChatGPT Plus, Claude Pro, Canva, Midjourney accounts.',
      service_otp_title: 'Zalo OTP Rent',
      service_otp_desc: '24/7 SMS virtual numbers with auto-refund guarantee.',
      service_child_title: 'Reseller Child Panel',
      service_child_desc: 'Launch your branded digital shop for only 60k VND/month.',

      // Products & Store
      featured_title: 'Featured Products',
      view_store_btn: 'Browse Full Catalog',
      stock_in: 'In Stock',
      stock_out: 'Out of Stock',
      btn_buy_now: 'Buy Now',
      btn_add_cart: 'Add to Cart',
      price_currency: 'VND',

      // Trust
      trust_fast_title: '100% Automated',
      trust_fast_desc: 'Instant delivery system delivers accounts & keys in under 5 seconds.',
      trust_refund_title: 'Money-Back Guarantee',
      trust_refund_desc: '100% automated refund to wallet balance if orders expire or fail.',
      trust_sec_title: '2FA Bank-Grade Security',
      trust_sec_desc: 'Protected accounts with email OTP and Telegram notification alerts.',
      trust_supp_title: '24/7 Technical Support',
      trust_supp_desc: 'Dedicated support team ready to assist via Zalo and Telegram.',

      // Dashboard
      dash_overview: 'Overview',
      dash_orders: 'Order History',
      dash_wallet: 'Wallet & Transactions',
      dash_security: 'Security & 2FA',
      dash_affiliate: 'Affiliate Program',
      dash_api: 'Developer API',
      dash_topup_btn: 'Top Up Now',
      dash_balance_label: 'Available Balance',

      // Actions
      action_copy: 'Copy',
      action_copied: 'Copied!',
      action_close: 'Close',
      action_save: 'Save Changes',
      action_cancel: 'Cancel',
      action_filter: 'Filter',
      action_search: 'Search'
    }
  };

  var currentLang = (function () {
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved && (saved === 'vi' || saved === 'en')) return saved;
    } catch (e) {}
    return DEFAULT_LANG;
  })();

  function t(key, fallback) {
    if (dictionary[currentLang] && dictionary[currentLang][key]) {
      return dictionary[currentLang][key];
    }
    if (dictionary[DEFAULT_LANG] && dictionary[DEFAULT_LANG][key]) {
      return dictionary[DEFAULT_LANG][key];
    }
    return fallback || key;
  }

  function applyLanguage(lang) {
    if (lang !== 'vi' && lang !== 'en') lang = DEFAULT_LANG;
    currentLang = lang;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch (e) {}

    document.documentElement.setAttribute('lang', lang);

    // Apply to elements with data-i18n
    var elements = document.querySelectorAll('[data-i18n]');
    elements.forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      if (key) {
        var text = t(key);
        if (text) el.textContent = text;
      }
    });

    // Apply to elements with data-i18n-ph (placeholder)
    var phElements = document.querySelectorAll('[data-i18n-ph]');
    phElements.forEach(function (el) {
      var key = el.getAttribute('data-i18n-ph');
      if (key) {
        var text = t(key);
        if (text) el.setAttribute('placeholder', text);
      }
    });

    // Apply to elements with data-i18n-title
    var titleElements = document.querySelectorAll('[data-i18n-title]');
    titleElements.forEach(function (el) {
      var key = el.getAttribute('data-i18n-title');
      if (key) {
        var text = t(key);
        if (text) el.setAttribute('title', text);
      }
    });

    // Update lang toggle buttons text
    var toggleBtns = document.querySelectorAll('.lang-toggle-btn');
    toggleBtns.forEach(function (btn) {
      btn.textContent = lang === 'vi' ? 'EN' : 'VI';
      btn.setAttribute('title', lang === 'vi' ? 'Switch to English' : 'Chuyển sang Tiếng Việt');
    });

    // Dispatch event
    window.dispatchEvent(new CustomEvent('nkhoi:langchange', { detail: { lang: lang } }));
  }

  function toggleLanguage() {
    var next = currentLang === 'vi' ? 'en' : 'vi';
    applyLanguage(next);
    return next;
  }

  window.NKhoiI18n = {
    t: t,
    getLang: function () { return currentLang; },
    setLang: applyLanguage,
    toggle: toggleLanguage
  };

  // Run on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      applyLanguage(currentLang);
    });
  } else {
    applyLanguage(currentLang);
  }
})();
