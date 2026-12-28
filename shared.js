(function () {
  'use strict';

  const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

  function toEnglishDigits(str) {
    if (str == null) return '';
    return String(str)
      .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
      .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
  }

  function toPersianDigits(val) {
    if (val == null) return '';
    return String(val).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)]);
  }

  function formatToman(amount) {
    const n = Number(amount);
    if (!Number.isFinite(n)) return '';
    return toPersianDigits(n.toLocaleString('en-US')) + ' تومان';
  }

  /**
   * Normalizes an Iranian mobile number into WhatsApp E.164 format without '+':
   * 09123456789 -> 989123456789
   * +989123456789 -> 989123456789
   * 9123456789 -> 989123456789
   * Returns "" if not a valid Iranian mobile number.
   */
  function normalizeIranMobile(raw) {
    if (!raw) return '';
    const digits = toEnglishDigits(raw).replace(/\D/g, '');
    if (/^09\d{9}$/.test(digits)) {
      return '98' + digits.slice(1);
    }
    if (/^989\d{9}$/.test(digits)) {
      return digits;
    }
    if (/^00989\d{9}$/.test(digits)) {
      return digits.slice(2);
    }
    if (/^9\d{9}$/.test(digits)) {
      return '98' + digits;
    }
    return '';
  }

  function formatDisplayPhone(raw) {
    if (!raw) return '';
    const digits = toEnglishDigits(raw).replace(/\D/g, '');
    if (/^989\d{9}$/.test(digits)) {
      const local = '0' + digits.slice(2);
      return toPersianDigits(local.slice(0, 4) + '-' + local.slice(4, 7) + '-' + local.slice(7));
    }
    if (/^09\d{9}$/.test(digits)) {
      return toPersianDigits(digits.slice(0, 4) + '-' + digits.slice(4, 7) + '-' + digits.slice(7));
    }
    if (/^026\d{8}$/.test(digits)) {
      return toPersianDigits(digits.slice(0, 3) + '-' + digits.slice(3, 7) + '-' + digits.slice(7));
    }
    return toPersianDigits(raw.trim());
  }

  function buildTelHref(raw) {
    if (!raw) return 'tel:+982634401234';
    const digits = toEnglishDigits(raw).replace(/[^\d+]/g, '');
    if (/^09\d{9}$/.test(digits)) {
      return 'tel:+98' + digits.slice(1);
    }
    if (/^989\d{9}$/.test(digits)) {
      return 'tel:+' + digits;
    }
    if (/^0\d{10}$/.test(digits)) {
      return 'tel:+98' + digits.slice(1);
    }
    return digits ? 'tel:' + digits : 'tel:+982634401234';
  }

  function buildWhatsAppUrl(waPhone, message) {
    if (!waPhone) return '';
    const base = 'https://wa.me/' + encodeURIComponent(waPhone);
    if (!message) return base;
    return base + '?text=' + encodeURIComponent(message);
  }

  function getUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const getClean = (key) => {
      const val = params.get(key);
      return val ? val.trim() : '';
    };
    return {
      id: getClean('id'),
      name: getClean('name'),
      phone: getClean('phone'),
      addr: getClean('addr')
    };
  }

  function injectTopBar(name, theme) {
    const existing = document.getElementById('karaj-demo-topbar');
    if (existing) {
      const existingLabel = existing.querySelector('[data-topbar-label]');
      if (existingLabel) existingLabel.textContent = 'پیش‌نمایش اختصاصی برای ' + name;
      return;
    }

    const palette = theme === 'light'
      ? { bg: 'rgba(24, 24, 27, 0.94)', fg: '#fafaf9', border: 'rgba(255,255,255,0.12)', pill: 'rgba(255,255,255,0.12)' }
      : { bg: 'rgba(15, 23, 42, 0.95)', fg: '#f8fafc', border: 'rgba(212, 175, 55, 0.28)', pill: 'rgba(212, 175, 55, 0.16)' };

    const bar = document.createElement('div');
    bar.id = 'karaj-demo-topbar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'نوار پیش‌نمایش اختصاصی');
    bar.style.cssText = [
      'position:sticky',
      'top:0',
      'z-index:900',
      'width:100%',
      'box-sizing:border-box',
      'display:flex',
      'align-items:center',
      'justify-content:space-between',
      'gap:8px',
      'padding:8px 14px',
      'background:' + palette.bg,
      'color:' + palette.fg,
      'border-bottom:1px solid ' + palette.border,
      'font-size:12px',
      'line-height:1.5',
      'backdrop-filter:blur(10px)',
      '-webkit-backdrop-filter:blur(10px)'
    ].join(';');

    const textWrap = document.createElement('div');
    textWrap.style.cssText = 'display:flex;align-items:center;gap:8px;min-width:0;flex:1;';

    const dot = document.createElement('span');
    dot.setAttribute('aria-hidden', 'true');
    dot.style.cssText = 'width:7px;height:7px;border-radius:50%;background:#34d399;flex-shrink:0;box-shadow:0 0 8px rgba(52,211,153,0.7);';

    const label = document.createElement('span');
    label.setAttribute('data-topbar-label', '');
    label.style.cssText = 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
    label.textContent = 'پیش‌نمایش اختصاصی برای ' + name;

    textWrap.appendChild(dot);
    textWrap.appendChild(label);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'بستن نوار پیش‌نمایش');
    closeBtn.textContent = '×';
    closeBtn.style.cssText = [
      'appearance:none',
      'border:0',
      'background:' + palette.pill,
      'color:' + palette.fg,
      'width:24px',
      'height:24px',
      'border-radius:999px',
      'display:inline-flex',
      'align-items:center',
      'justify-content:center',
      'cursor:pointer',
      'font-size:16px',
      'line-height:1',
      'flex-shrink:0',
      'padding:0'
    ].join(';');

    closeBtn.addEventListener('click', () => {
      bar.remove();
    });

    bar.appendChild(textWrap);
    bar.appendChild(closeBtn);
    document.body.prepend(bar);
  }

  /**
   * Light-dismiss fallback for <dialog closedby="any"> on browsers without native closedBy support.
   */
  function setupDialogLightDismiss(dialog) {
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;
    const outside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = outside(e);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && outside(e)) dialog.close();
    });
  }

  function init(options) {
    const opts = options || {};
    const url = getUrlParams();
    const cfg = {
      name: '',
      addr: '',
      passedPhone: '',
      displayPhone: '',
      formattedPhone: '',
      waPhone: '',
      hasPassedMobile: false,
      telHref: '',
      buildWhatsAppUrl: (message) => buildWhatsAppUrl(cfg.waPhone, message)
    };

    function apply(source) {
      const name = source.name || opts.defaultName || 'کسب‌وکار کرج';
      const addr = source.addr || opts.defaultAddr || 'کرج، گوهردشت، بلوار آزادی';
      const passedPhone = source.phone || '';
      const displayPhone = passedPhone || opts.defaultPhone || '09123456789';

      const passedWaPhone = normalizeIranMobile(passedPhone);
      const defaultWaPhone = normalizeIranMobile(opts.defaultPhone || '09123456789');
      const waPhone = passedWaPhone || defaultWaPhone;
      const hasPassedMobile = Boolean(passedWaPhone);
      const telHref = buildTelHref(displayPhone);

      cfg.name = name;
      cfg.addr = addr;
      cfg.passedPhone = passedPhone;
      cfg.displayPhone = displayPhone;
      cfg.formattedPhone = formatDisplayPhone(displayPhone);
      cfg.waPhone = waPhone;
      cfg.hasPassedMobile = hasPassedMobile;
      cfg.telHref = telHref;

      // Safe textContent injection (never innerHTML with URL params)
      document.querySelectorAll('[data-biz-name]').forEach((el) => {
        el.textContent = name;
      });
      document.querySelectorAll('[data-biz-addr]').forEach((el) => {
        el.textContent = addr;
      });
      document.querySelectorAll('[data-biz-phone]').forEach((el) => {
        el.textContent = cfg.formattedPhone;
      });
      document.querySelectorAll('[data-tel-link]').forEach((el) => {
        el.setAttribute('href', telHref);
      });
      document.querySelectorAll('[data-wa-link]').forEach((el) => {
        const customText = el.getAttribute('data-wa-text') || ('سلام، از صفحه اختصاصی ' + name + ' پیام می‌دهم.');
        const resolved = customText.replace(/\{name\}/g, name);
        if (waPhone) {
          el.setAttribute('href', buildWhatsAppUrl(waPhone, resolved));
          el.setAttribute('target', '_blank');
          el.setAttribute('rel', 'noopener noreferrer');
        }
      });

      const monogram = document.getElementById('salon-monogram');
      if (monogram) {
        monogram.textContent = Array.from(name.trim())[0] || 'س';
      }

      if (opts.titleSuffix) {
        document.title = name + ' | ' + opts.titleSuffix;
      }

      if (opts.showTopBar !== false) {
        injectTopBar(name, opts.topBarTheme || 'dark');
      }
    }

    apply(url);

    if (url.id) {
      fetch('./leads.json')
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          const entry = data && data[url.id];
          if (!entry) return;
          apply({
            name: entry.n || url.name,
            phone: entry.p || url.phone,
            addr: url.addr
          });
          if (typeof opts.onUpdate === 'function') opts.onUpdate(cfg);
          document.dispatchEvent(new CustomEvent('karajdemo:updated', { detail: cfg }));
        })
        .catch(() => {});
    }

    return cfg;
  }

  window.KarajDemo = {
    init,
    toPersianDigits,
    toEnglishDigits,
    formatToman,
    normalizeIranMobile,
    formatDisplayPhone,
    buildTelHref,
    buildWhatsAppUrl,
    getUrlParams,
    setupDialogLightDismiss
  };
})();
