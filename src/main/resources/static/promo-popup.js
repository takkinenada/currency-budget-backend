(function () {
    'use strict';

    /**
     * Налаштування мем-реклами PCPicker:
     * 1) popup         — спливаюче вікно по центру (1 раз за сесію)
     * 2) inlineBanner  — горизонтальний банер під формою вибору бюджету
     * 3) resultsBanner — горизонтальний банер між картками збірок та порівняльною таблицею
     * 4) stickyBottom  — закріплений нижній банер-стікер поверх екрана
     */
    const PROMO_CONFIG = {
        popup: {
            enabled: true,
            delayMs: 700,
            oncePerSession: true,
            banners: [
                {
                    image: '/img/meme-1.jpg',
                    buttonText: "Зв'язок з командою",
                    action: 'CONTACT'
                },
                {
                    image: '/img/meme-2.jpg',
                    buttonText: "Зв'язок з командою",
                    action: 'CONTACT'
                },
                {
                    image: '/img/meme-3.jpg',
                    buttonText: "Зв'язок з командою",
                    action: 'CONTACT'
                }
            ]
        },
        inlineBanner: {
            enabled: true,
            images: ['/img/banner-wide.jpg'], // 1200×280 px (можна додати ще через кому)
            action: 'CONTACT',
            closable: false
        },
        resultsBanner: {
            enabled: false,
            images: ['/img/banner-results.png'], // 1200×280 px — показується між збірками і таблицею
            action: 'CONTACT',
            closable: false
        },
        stickyBottom: {
            enabled: false,
            delayMs: 2500,                      // З'являється через 2.5 сек після відкриття сайту
            images: ['/img/banner-sticky.png'], // 728×90 або 1200×160 px
            action: 'CONTACT',
            closable: false
        }
    };

    const SESSION_KEY = 'pcpicker_promo_shown_v1';

    function pickRandom(list) {
        if (!Array.isArray(list) || list.length === 0) return null;
        return list[Math.floor(Math.random() * list.length)];
    }

    function injectPromoStyles() {
        if (document.getElementById('pcpPromoPopupStyles')) return;
        const style = document.createElement('style');
        style.id = 'pcpPromoPopupStyles';
        style.textContent = `
            @keyframes pcpPromoFadeIn {
                from { opacity: 0; }
                to { opacity: 1; }
            }
            @keyframes pcpPromoPopIn {
                from { opacity: 0; transform: scale(0.92) translateY(12px); }
                to { opacity: 1; transform: scale(1) translateY(0); }
            }
            @keyframes pcpStickySlideUp {
                from { opacity: 0; transform: translate(-50%, 24px); }
                to { opacity: 1; transform: translate(-50%, 0); }
            }

            /* === 1. Спливаюче вікно по центру === */
            .pcp-promo-backdrop {
                position: fixed;
                inset: 0;
                z-index: 1200;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 16px;
                background: rgba(8, 11, 16, 0.74);
                backdrop-filter: blur(4px);
                -webkit-backdrop-filter: blur(4px);
                animation: pcpPromoFadeIn 0.22s ease-out;
            }
            .pcp-promo-card {
                position: relative;
                width: 100%;
                max-width: 460px;
                border-radius: 22px;
                border: 1px solid #282E3A;
                background: #161B22;
                color: #F2F4F8;
                overflow: hidden;
                box-shadow: 0 24px 64px rgba(0, 0, 0, 0.68);
                animation: pcpPromoPopIn 0.28s cubic-bezier(0.16, 1, 0.3, 1);
            }
            [data-theme="light"] .pcp-promo-card {
                border-color: #CBD5E1;
                background: #FFFFFF;
                color: #0F172A;
                box-shadow: 0 20px 52px rgba(15, 23, 42, 0.25);
            }
            .pcp-promo-close {
                position: absolute;
                top: 12px;
                right: 12px;
                z-index: 5;
                width: 34px;
                height: 34px;
                padding: 0;
                border-radius: 50%;
                border: 1px solid rgba(255, 255, 255, 0.24);
                background: rgba(14, 17, 22, 0.78);
                color: #FFFFFF;
                font-size: 16px;
                font-weight: 700;
                line-height: 1;
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                transition: transform 0.15s ease, background-color 0.15s ease;
            }
            .pcp-promo-close:hover {
                background: #EF4444;
                border-color: #EF4444;
                transform: scale(1.06);
            }
            .pcp-promo-media {
                position: relative;
                width: 100%;
                background: #0E1116;
                cursor: pointer;
            }
            .pcp-promo-img {
                display: block;
                width: 100%;
                max-height: 440px;
                object-fit: cover;
            }
            .pcp-promo-fallback {
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                gap: 5px;
                height: 180px;
                padding: 16px;
                text-align: center;
                background: linear-gradient(135deg, #1D222B 0%, #11161F 100%);
                color: #B6F24A;
                font-weight: 700;
                font-size: 13px;
            }
            .pcp-promo-fallback small {
                color: #939AA8;
                font-size: 11px;
                font-weight: 500;
            }
            .pcp-promo-body {
                padding: 14px 16px 16px;
            }
            .pcp-promo-cta {
                display: block;
                width: 100%;
                height: 44px;
                padding: 0 16px;
                border: none;
                border-radius: 12px;
                background: #B6F24A;
                color: #0E1116;
                font-family: inherit;
                font-size: 14px;
                font-weight: 800;
                cursor: pointer;
                transition: filter 0.15s ease, transform 0.12s ease;
            }
            .pcp-promo-cta:hover {
                filter: brightness(1.05);
            }
            .pcp-promo-cta:active {
                transform: scale(0.98);
            }

            /* === 2 і 3. Горизонтальні банери на сторінці === */
            .pcp-inline-banner {
                position: relative;
                width: 100%;
                max-width: 660px;
                margin: 16px auto 6px;
                border-radius: 14px;
                border: 1px solid #282E3A;
                background: #161B22;
                overflow: hidden;
                cursor: pointer;
                transition: border-color 0.2s ease, transform 0.2s ease;
            }
            .pcp-inline-banner--results {
                margin: 22px auto 18px;
            }
            .pcp-inline-banner:hover {
                border-color: #B6F24A;
            }
            [data-theme="light"] .pcp-inline-banner {
                border-color: #CBD5E1;
                background: #FFFFFF;
            }
            [data-theme="light"] .pcp-inline-banner:hover {
                border-color: #65A30D;
            }
            .pcp-inline-banner-img {
                display: block;
                width: 100%;
                height: auto;
                max-height: 165px;
                object-fit: cover;
            }
            .pcp-inline-banner-close {
                position: absolute;
                top: 7px;
                right: 7px;
                z-index: 4;
                width: 24px;
                height: 24px;
                padding: 0;
                border-radius: 50%;
                border: 1px solid rgba(255, 255, 255, 0.22);
                background: rgba(14, 17, 22, 0.78);
                color: #FFFFFF;
                font-size: 12px;
                font-weight: 700;
                line-height: 1;
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                transition: background-color 0.15s ease;
            }
            .pcp-inline-banner-close:hover {
                background: #EF4444;
                border-color: #EF4444;
            }
            .pcp-inline-banner .pcp-promo-fallback {
                height: 105px;
            }

            /* === 4. Закріплений нижній банер-стікер === */
            .pcp-sticky-banner {
                position: fixed;
                left: 50%;
                bottom: 14px;
                transform: translateX(-50%);
                z-index: 950;
                width: calc(100% - 24px);
                max-width: 640px;
                border-radius: 14px;
                border: 1px solid #282E3A;
                background: #161B22;
                overflow: hidden;
                box-shadow: 0 14px 36px rgba(0, 0, 0, 0.58);
                cursor: pointer;
                animation: pcpStickySlideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);
                transition: border-color 0.2s ease;
            }
            .pcp-sticky-banner:hover {
                border-color: #B6F24A;
            }
            [data-theme="light"] .pcp-sticky-banner {
                border-color: #CBD5E1;
                background: #FFFFFF;
                box-shadow: 0 12px 30px rgba(15, 23, 42, 0.18);
            }
            .pcp-sticky-banner-img {
                display: block;
                width: 100%;
                height: auto;
                max-height: 86px;
                object-fit: cover;
            }
            .pcp-sticky-banner .pcp-promo-fallback {
                height: 76px;
            }

            @media (max-width: 480px) {
                .pcp-promo-card {
                    max-width: 370px;
                    border-radius: 18px;
                }
                .pcp-promo-img {
                    max-height: 360px;
                }
                .pcp-inline-banner {
                    border-radius: 12px;
                    margin-top: 14px;
                }
                .pcp-sticky-banner {
                    bottom: 10px;
                    border-radius: 12px;
                }
                .pcp-sticky-banner-img {
                    max-height: 68px;
                }
            }
        `;
        (document.head || document.documentElement).appendChild(style);
    }

    function escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function handlePromoAction(actionRaw) {
        const action = String(actionRaw || 'CONTACT');
        if (/^(https?:\/\/|mailto:|tel:)/i.test(action)) {
            window.open(action, '_blank', 'noopener,noreferrer');
        } else if (action === 'CONTACT') {
            const contactModal = document.getElementById('contactModal')
                || document.getElementById('aboutModal')
                || document.getElementById('teamModal');
            if (contactModal) {
                contactModal.hidden = false;
            } else {
                const footer = document.querySelector('footer, .footer, #contacts');
                if (footer) {
                    footer.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
            }
        }
    }

    function showPromoPopup() {
        const cfg = PROMO_CONFIG.popup;
        if (!cfg || !cfg.enabled || !Array.isArray(cfg.banners) || cfg.banners.length === 0) {
            return;
        }

        if (cfg.oncePerSession) {
            try {
                if (sessionStorage.getItem(SESSION_KEY) === '1') return;
                sessionStorage.setItem(SESSION_KEY, '1');
            } catch (e) {}
        }

        const banner = pickRandom(cfg.banners);
        const backdrop = document.createElement('div');
        backdrop.className = 'pcp-promo-backdrop';
        backdrop.setAttribute('role', 'dialog');
        backdrop.setAttribute('aria-modal', 'true');
        backdrop.setAttribute('aria-label', banner.buttonText || 'Промо-банер');

        backdrop.innerHTML = `
            <div class="pcp-promo-card">
                <button type="button" class="pcp-promo-close" aria-label="Закрити">✕</button>
                <div class="pcp-promo-media" data-promo-action>
                    <img
                        src="${escapeHtml(banner.image)}"
                        alt="Мем-банер"
                        class="pcp-promo-img"
                    >
                </div>
                ${banner.buttonText ? `
                    <div class="pcp-promo-body">
                        <button type="button" class="pcp-promo-cta" data-promo-action>${escapeHtml(banner.buttonText)}</button>
                    </div>
                ` : ''}
            </div>
        `;

        const imgEl = backdrop.querySelector('.pcp-promo-img');
        if (imgEl) {
            imgEl.addEventListener('error', () => {
                const mediaWrap = backdrop.querySelector('.pcp-promo-media');
                if (mediaWrap) {
                    mediaWrap.innerHTML = `
                        <div class="pcp-promo-fallback">
                            <span>🖼️ Місце для мему (1000×800 px)</span>
                            <small>Закиньте файл у static${escapeHtml(banner.image)}</small>
                        </div>
                    `;
                }
            }, { once: true });
        }

        function closePopup() {
            document.removeEventListener('keydown', onEsc);
            backdrop.remove();
        }

        function onEsc(e) {
            if (e.key === 'Escape') closePopup();
        }

        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop || e.target.closest('.pcp-promo-close')) {
                closePopup();
                return;
            }
            if (e.target.closest('[data-promo-action]')) {
                closePopup();
                handlePromoAction(banner.action);
            }
        });

        document.addEventListener('keydown', onEsc);
        document.body.appendChild(backdrop);
    }

    function createHorizontalBanner({ id, extraClass, image, action, closable, fallbackTitle }) {
        if (document.getElementById(id)) return null;

        const wrap = document.createElement('div');
        wrap.id = id;
        wrap.className = `pcp-inline-banner ${extraClass || ''}`.trim();
        wrap.innerHTML = `
            ${closable ? '<button type="button" class="pcp-inline-banner-close" aria-label="Сховати банер">✕</button>' : ''}
            <img src="${escapeHtml(image)}" alt="Банер PCPicker" class="pcp-inline-banner-img">
        `;

        const imgEl = wrap.querySelector('.pcp-inline-banner-img');
        if (imgEl) {
            imgEl.addEventListener('error', () => {
                imgEl.outerHTML = `
                    <div class="pcp-promo-fallback">
                        <span>${escapeHtml(fallbackTitle)}</span>
                        <small>Закиньте картинку у static${escapeHtml(image)}</small>
                    </div>
                `;
            }, { once: true });
        }

        wrap.addEventListener('click', (e) => {
            if (e.target.closest('.pcp-inline-banner-close')) {
                wrap.remove();
                return;
            }
            handlePromoAction(action);
        });

        return wrap;
    }

    function renderInlineBanner() {
        const cfg = PROMO_CONFIG.inlineBanner;
        if (!cfg || !cfg.enabled) return;

        const img = pickRandom(cfg.images);
        const anchor = document.getElementById('formCard');
        if (!img || !anchor || !anchor.parentNode) return;

        const bannerEl = createHorizontalBanner({
            id: 'pcpInlinePromoBanner',
            image: img,
            action: cfg.action,
            closable: cfg.closable,
            fallbackTitle: '📢 Банер під бюджетом (1200×280 px)'
        });
        if (bannerEl) {
            anchor.insertAdjacentElement('afterend', bannerEl);
        }
    }

    function renderResultsBanner() {
        const cfg = PROMO_CONFIG.resultsBanner;
        if (!cfg || !cfg.enabled) return;

        const img = pickRandom(cfg.images);
        const anchor = document.getElementById('buildsGrid');
        if (!img || !anchor || !anchor.parentNode) return;

        const bannerEl = createHorizontalBanner({
            id: 'pcpResultsPromoBanner',
            extraClass: 'pcp-inline-banner--results',
            image: img,
            action: cfg.action,
            closable: cfg.closable,
            fallbackTitle: '📢 Банер між збірками і таблицею (1200×280 px)'
        });
        if (bannerEl) {
            anchor.insertAdjacentElement('afterend', bannerEl);
        }
    }

    function renderStickyBottomBanner() {
        const cfg = PROMO_CONFIG.stickyBottom;
        if (!cfg || !cfg.enabled) return;

        const img = pickRandom(cfg.images);
        if (!img || document.getElementById('pcpStickyBottomBanner')) return;

        const wrap = document.createElement('div');
        wrap.id = 'pcpStickyBottomBanner';
        wrap.className = 'pcp-sticky-banner';
        wrap.innerHTML = `
            ${cfg.closable ? '<button type="button" class="pcp-inline-banner-close" aria-label="Сховати нижній банер">✕</button>' : ''}
            <img src="${escapeHtml(img)}" alt="Нижній банер PCPicker" class="pcp-sticky-banner-img">
        `;

        const imgEl = wrap.querySelector('.pcp-sticky-banner-img');
        if (imgEl) {
            imgEl.addEventListener('error', () => {
                imgEl.outerHTML = `
                    <div class="pcp-promo-fallback">
                        <span>📌 Нижній банер-стікер (728×90 або 1200×160 px)</span>
                        <small>Закиньте картинку у static${escapeHtml(img)}</small>
                    </div>
                `;
            }, { once: true });
        }

        wrap.addEventListener('click', (e) => {
            if (e.target.closest('.pcp-inline-banner-close')) {
                wrap.remove();
                return;
            }
            handlePromoAction(cfg.action);
        });

        document.body.appendChild(wrap);
    }

    function init() {
        injectPromoStyles();
        renderInlineBanner();
        renderResultsBanner();

        setTimeout(showPromoPopup, Math.max(0, Number(PROMO_CONFIG.popup?.delayMs) || 0));
        setTimeout(renderStickyBottomBanner, Math.max(0, Number(PROMO_CONFIG.stickyBottom?.delayMs) || 0));
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();