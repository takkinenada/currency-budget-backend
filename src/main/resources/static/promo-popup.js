(function () {
    'use strict';

    /**
     * Налаштування мем-реклами PCPicker:
     * 1) popup — спливаюче вікно по центру (1 раз за сесію)
     * 2) inlineBanner — постійний горизонтальний банер під карткою вибору бюджету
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
            ]
        },
        inlineBanner: {
            enabled: true,
            image: '/img/banner-wide.jpg', // Розмір 1200x280 px
            action: 'CONTACT',              // 'CONTACT' або посилання типу 'https://t.me/...'
            closable: true                  // Чи можна закрити хрестиком
        }
    };

    const SESSION_KEY = 'pcpicker_promo_shown_v1';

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

            /* === Спливаюче вікно === */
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
                gap: 6px;
                height: 200px;
                padding: 20px;
                text-align: center;
                background: linear-gradient(135deg, #1D222B 0%, #11161F 100%);
                color: #B6F24A;
                font-weight: 700;
                font-size: 14px;
            }
            .pcp-promo-fallback small {
                color: #939AA8;
                font-size: 12px;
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
            
            /* === Горизонтальний «висячий» банер на сторінці === */
            .pcp-inline-banner {
                position: relative;
                width: 100%;
                max-width: 660px;
                margin: 14px auto 4px;
                border-radius: 14px;
                border: 1px solid #282E3A;
                background: #161B22;
                overflow: hidden;
                cursor: pointer;
                transition: border-color 0.2s ease, transform 0.2s ease;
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
                height: 110px;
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
                    border-radius: 14px;
                    margin-top: 14px;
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

        const banner = cfg.banners[Math.floor(Math.random() * cfg.banners.length)];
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

    function renderInlineBanner() {
        const cfg = PROMO_CONFIG.inlineBanner;
        if (!cfg || !cfg.enabled || !cfg.image) return;

        const anchor = document.getElementById('formCard');
        if (!anchor || !anchor.parentNode) return;
        if (document.getElementById('pcpInlinePromoBanner')) return;

        const wrap = document.createElement('div');
        wrap.id = 'pcpInlinePromoBanner';
        wrap.className = 'pcp-inline-banner';
        wrap.innerHTML = `
            ${cfg.closable ? '<button type="button" class="pcp-inline-banner-close" aria-label="Сховати банер">✕</button>' : ''}
            <img src="${escapeHtml(cfg.image)}" alt="Банер PCPicker" class="pcp-inline-banner-img">
        `;

        const imgEl = wrap.querySelector('.pcp-inline-banner-img');
        if (imgEl) {
            imgEl.addEventListener('error', () => {
                imgEl.outerHTML = `
                    <div class="pcp-promo-fallback">
                        <span>📢 Горизонтальний мем-банер (1200×280 px)</span>
                        <small>Закиньте картинку у static${escapeHtml(cfg.image)}</small>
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

        anchor.insertAdjacentElement('afterend', wrap);
    }

    function init() {
        injectPromoStyles();
        renderInlineBanner();
        setTimeout(showPromoPopup, Math.max(0, Number(PROMO_CONFIG.popup?.delayMs) || 0));
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();