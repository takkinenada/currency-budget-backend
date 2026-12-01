(() => {
    if (window.__PCPickerProfileInitialized) return;
    window.__PCPickerProfileInitialized = true;

    const TOKEN_KEY = 'pcpicker_jwt';
    const USER_KEY = 'pcpicker_user';
    const BASE_URL = ((window.PCPICKER_CONFIG && window.PCPICKER_CONFIG.apiBaseUrl) || '').replace(/\/+$/, '');

    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const STRONG_PASSWORD_REGEX = /^(?=.*[A-Za-zА-Яа-яІіЇїЄєҐґ])(?=.*\d).{8,}$/;
    const NICKNAME_REGEX = /^[A-Za-zА-Яа-яІіЇїЄєҐґ0-9_]+$/;
    const MAX_COMPARE_BUILDS = 3;

    const EYE_OPEN_SVG = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
            <circle cx="12" cy="12" r="3"></circle>
        </svg>
    `;

    const EYE_OFF_SVG = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"></path>
            <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"></path>
            <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"></path>
            <line x1="1" y1="1" x2="23" y2="23"></line>
        </svg>
    `;

    function buildApiUrl(path) {
        if (/^https?:\/\//i.test(path)) return path;
        const normalized = path.startsWith('/') ? path : `/${path}`;
        return `${BASE_URL}${normalized}`;
    }

    function injectProfileFeatureStyles() {
        if (document.getElementById('pcpEditModalDynamicStyles')) return;
        const style = document.createElement('style');
        style.id = 'pcpEditModalDynamicStyles';
        style.textContent = `
            .build-card__actions {
                min-width: 0;
            }
            .build-card__shop-btn {
                min-width: 0;
            }
            .btn-save-build {
                min-width: 0;
                max-width: 100%;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
            }
            .pcp-profile-menu-wrap {
                position: relative;
                display: inline-flex;
                align-items: center;
            }
            .btn-header-profile.pcp-profile-trigger {
                display: inline-flex;
                align-items: center;
                gap: 8px;
                height: 38px;
                padding: 0 12px 0 6px;
                border-radius: 999px;
                border: 1px solid var(--pcp-border, #282E3A);
                background: var(--pcp-surface, #161B22);
                color: var(--pcp-text, #F2F4F8);
                cursor: pointer;
                transition: border-color 0.2s, background-color 0.2s;
            }
            .btn-header-profile.pcp-profile-trigger:hover,
            .btn-header-profile.pcp-profile-trigger[aria-expanded="true"] {
                border-color: var(--pcp-accent, #B6F02B);
                background: var(--pcp-surface-2, #1D222B);
            }
            [data-theme="light"] .btn-header-profile.pcp-profile-trigger {
                border-color: #CBD5E1;
                background: #FFFFFF;
                color: #0F172A;
            }
            [data-theme="light"] .btn-header-profile.pcp-profile-trigger:hover,
            [data-theme="light"] .btn-header-profile.pcp-profile-trigger[aria-expanded="true"] {
                border-color: #65A30D;
                background: #F8FAFC;
            }
            .header-profile-name {
                max-width: 132px;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
                font-size: 13px;
                font-weight: 700;
                color: inherit;
            }
            .header-profile-count-badge {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                min-width: 20px;
                height: 20px;
                padding: 0 6px;
                border-radius: 999px;
                background: rgba(182, 242, 74, 0.16);
                color: #B6F24A;
                font-family: 'JetBrains Mono', monospace;
                font-size: 11px;
                font-weight: 700;
                line-height: 1;
            }
            [data-theme="light"] .header-profile-count-badge {
                background: rgba(101, 163, 13, 0.14);
                color: #3D5E06;
            }
            .header-profile-chevron {
                color: var(--pcp-text-muted, #939AA8);
                flex-shrink: 0;
                transition: transform 0.2s ease, color 0.2s ease;
            }
            .btn-header-profile.pcp-profile-trigger[aria-expanded="true"] .header-profile-chevron {
                transform: rotate(180deg);
                color: var(--pcp-accent, #B6F02B);
            }
            [data-theme="light"] .btn-header-profile.pcp-profile-trigger[aria-expanded="true"] .header-profile-chevron {
                color: #3D5E06;
            }
            .pcp-profile-dropdown {
                position: absolute;
                top: calc(100% + 8px);
                right: 0;
                z-index: 60;
                min-width: 224px;
                padding: 6px;
                border-radius: 14px;
                border: 1px solid var(--pcp-border, #282E3A);
                background: var(--pcp-surface, #161B22);
                box-shadow: 0 14px 32px rgba(0, 0, 0, 0.48);
            }
            .pcp-profile-dropdown[hidden] {
                display: none !important;
            }
            [data-theme="light"] .pcp-profile-dropdown {
                border-color: #CBD5E1;
                background: #FFFFFF;
                box-shadow: 0 12px 28px rgba(15, 23, 42, 0.14);
            }
            .pcp-profile-dropdown__header {
                padding: 8px 10px 9px;
            }
            .pcp-profile-dropdown__name {
                font-size: 13px;
                font-weight: 700;
                color: var(--pcp-text, #F2F4F8);
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
            }
            [data-theme="light"] .pcp-profile-dropdown__name {
                color: #0F172A;
            }
            .pcp-profile-dropdown__email {
                margin-top: 2px;
                font-size: 12px;
                color: var(--pcp-text-muted, #939AA8);
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
            }
            [data-theme="light"] .pcp-profile-dropdown__email {
                color: #64748B;
            }
            .pcp-profile-dropdown__divider {
                height: 1px;
                margin: 4px 0;
                background: var(--pcp-border, #282E3A);
            }
            [data-theme="light"] .pcp-profile-dropdown__divider {
                background: #E2E8F0;
            }
            .pcp-profile-dropdown__item {
                display: flex;
                align-items: center;
                gap: 9px;
                width: 100%;
                padding: 9px 10px;
                border: none;
                border-radius: 9px;
                background: transparent;
                color: var(--pcp-text, #F2F4F8);
                font-family: inherit;
                font-size: 13px;
                font-weight: 600;
                text-align: left;
                cursor: pointer;
                transition: background-color 0.15s, color 0.15s;
            }
            .pcp-profile-dropdown__item:hover {
                background: var(--pcp-surface-2, #1D222B);
                color: var(--pcp-accent, #B6F02B);
            }
            [data-theme="light"] .pcp-profile-dropdown__item {
                color: #0F172A;
            }
            [data-theme="light"] .pcp-profile-dropdown__item:hover {
                background: #F1F5F9;
                color: #3D5E06;
            }
            .pcp-profile-dropdown__item--danger {
                color: #F87171;
            }
            [data-theme="light"] .pcp-profile-dropdown__item--danger {
                color: #DC2626;
            }
            .pcp-profile-dropdown__item--danger:hover {
                color: var(--pcp-red, #EF4444) !important;
            }
            .pcp-profile-dropdown__badge {
                margin-left: auto;
                padding: 2px 7px;
                border-radius: 999px;
                background: rgba(148, 163, 184, 0.14);
                color: var(--pcp-text-muted, #939AA8);
                font-family: 'JetBrains Mono', monospace;
                font-size: 11px;
                font-weight: 700;
            }
            @media (max-width: 480px) {
                .btn-header-profile.pcp-profile-trigger {
                    padding: 0 9px 0 5px;
                    gap: 6px;
                }
                .header-profile-name {
                    max-width: 78px;
                    font-size: 12px;
                }
            }
            .pcp-password-wrap {
                position: relative;
                display: flex;
                align-items: center;
                width: 100%;
            }
            .pcp-password-wrap input {
                width: 100% !important;
                padding-right: 44px !important;
            }
            .pcp-password-toggle {
                position: absolute;
                right: 8px;
                top: 50%;
                transform: translateY(-50%);
                display: inline-flex;
                align-items: center;
                justify-content: center;
                width: 32px;
                height: 32px;
                padding: 0;
                border: none;
                border-radius: 8px;
                background: transparent;
                color: var(--pcp-text-muted, #939AA8);
                cursor: pointer;
                transition: color 0.2s, background-color 0.2s;
            }
            .pcp-password-toggle:hover {
                color: var(--pcp-accent, #B6F02B);
                background: rgba(255, 255, 255, 0.05);
            }
            [data-theme="light"] .pcp-password-toggle:hover {
                color: #3D5E06;
                background: rgba(15, 23, 42, 0.06);
            }

            /* === Модальне вікно «Налаштування профілю» === */
            .pcp-settings-modal {
                max-width: 460px !important;
                max-height: 92vh !important;
                overflow-y: auto !important;
                padding: 24px !important;
            }
            .pcp-settings-banner {
                display: flex;
                align-items: flex-start;
                gap: 10px;
                padding: 12px 14px;
                margin-bottom: 16px;
                border-radius: 12px;
                border: 1px solid rgba(34, 197, 94, 0.45);
                background: rgba(34, 197, 94, 0.12);
                color: #4ADE80;
                font-size: 13px;
                line-height: 18px;
                font-weight: 600;
            }
            .pcp-settings-banner[hidden] {
                display: none !important;
            }
            [data-theme="light"] .pcp-settings-banner {
                border-color: #22C55E;
                background: #DCFCE7;
                color: #15803D;
            }
            .pcp-settings-section-title {
                font-size: 14px;
                font-weight: 700;
                color: var(--ink, #EEF1F5);
                margin-bottom: 10px;
            }
            .pcp-settings-divider {
                height: 1px;
                margin: 18px 0;
                background: var(--line, #2C323C);
            }
            .pcp-settings-hint {
                margin-top: 5px;
                font-size: 12px;
                line-height: 16px;
                color: var(--ink-muted, #9AA3AF);
            }
            .pcp-settings-error {
                margin-top: 5px;
                font-size: 12px;
                line-height: 16px;
                font-weight: 600;
                color: #EF4444;
            }
            .pcp-settings-error[hidden] {
                display: none !important;
            }
            .pcp-settings-input-wrap {
                position: relative;
                display: flex;
                align-items: center;
                width: 100%;
            }
            .pcp-settings-input-wrap input {
                width: 100% !important;
                height: 44px;
                padding: 0 38px 0 14px;
                border-radius: 10px;
                border: 1px solid var(--line, #2C323C);
                background: var(--surface-raised, #20252E);
                color: var(--ink, #EEF1F5);
                font-size: 14px;
                outline: none;
                transition: border-color 0.2s;
            }
            .pcp-settings-input-wrap input:focus {
                border-color: var(--accent, #B6F24A);
            }
            .pcp-settings-input-wrap input.is-invalid {
                border-color: #EF4444 !important;
            }
            .pcp-settings-input-wrap input.is-valid {
                border-color: #22C55E !important;
            }
            .pcp-settings-input-check {
                position: absolute;
                right: 12px;
                color: #22C55E;
                font-weight: 700;
                font-size: 14px;
                pointer-events: none;
            }
            .pcp-settings-input-check[hidden] {
                display: none !important;
            }
            .pcp-password-wrap.has-valid-check input {
                padding-right: 64px !important;
            }
            .pcp-password-wrap .pcp-settings-input-check {
                right: 40px;
            }
            .pcp-strength-bars {
                display: grid;
                grid-template-columns: repeat(4, 1fr);
                gap: 6px;
                margin-top: 8px;
            }
            .pcp-strength-seg {
                height: 3px;
                border-radius: 999px;
                background: var(--line, #2C323C);
                transition: background-color 0.2s;
            }
            .pcp-strength-seg.is-weak { background: #EF4444; }
            .pcp-strength-seg.is-medium { background: #F59E0B; }
            .pcp-strength-seg.is-good { background: #22C55E; }
            .pcp-strength-label {
                margin-top: 5px;
                font-size: 12px;
                font-weight: 600;
            }
            .pcp-strength-label[hidden] {
                display: none !important;
            }
            .pcp-strength-label.is-weak { color: #EF4444; }
            .pcp-strength-label.is-medium { color: #F59E0B; }
            .pcp-strength-label.is-good { color: #22C55E; }
            [data-theme="light"] .pcp-strength-label.is-good { color: #15803D; }

            .pcp-settings-footer {
                display: flex;
                align-items: center;
                justify-content: flex-end;
                gap: 10px;
                margin-top: 22px;
            }
            .pcp-settings-cancel-btn {
                height: 42px;
                padding: 0 18px;
                border-radius: 10px;
                border: 1px solid var(--line-strong, #4A5260);
                background: var(--surface-raised, #20252E);
                color: var(--ink, #EEF1F5);
                font-size: 14px;
                font-weight: 600;
                cursor: pointer;
                transition: border-color 0.15s;
            }
            .pcp-settings-cancel-btn:hover {
                border-color: var(--ink, #EEF1F5);
            }
            .pcp-settings-save-btn {
                height: 42px;
                padding: 0 20px;
                border: none;
                border-radius: 10px;
                background: var(--accent, #B6F24A);
                color: #0E1116;
                font-size: 14px;
                font-weight: 700;
                cursor: pointer;
                transition: background-color 0.15s, opacity 0.15s;
            }
            .pcp-settings-save-btn:hover:not(:disabled) {
                background: var(--accent-hover, #C6F76A);
            }
            .pcp-settings-save-btn:disabled {
                opacity: 0.45;
                cursor: not-allowed;
            }

            /* === Вибір і порівняння 2-3 збірок у «Мої збірки» === */
            .saved-build-card {
                position: relative;
                transition: border-color 0.2s ease, box-shadow 0.2s ease;
            }
            .saved-build-card.is-selected-for-compare {
                border-color: #B6F24A !important;
                box-shadow: 0 0 0 1px #B6F24A;
            }
            [data-theme="light"] .saved-build-card.is-selected-for-compare {
                border-color: #65A30D !important;
                box-shadow: 0 0 0 1px #65A30D;
            }
            .saved-card-compare-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                margin-bottom: 10px;
            }
            .saved-compare-check {
                display: inline-flex;
                align-items: center;
                gap: 7px;
                padding: 4px 10px;
                border-radius: 999px;
                border: 1px solid var(--line-strong, #4A5260);
                background: var(--surface-raised, #20252E);
                color: var(--ink-muted, #9AA3AF);
                font-family: inherit;
                font-size: 12px;
                font-weight: 600;
                cursor: pointer;
                user-select: none;
                transition: border-color 0.15s, background-color 0.15s, color 0.15s;
            }
            .saved-compare-check:hover {
                border-color: #B6F24A;
                color: var(--ink, #EEF1F5);
            }
            .saved-compare-check.is-checked {
                border-color: #B6F24A;
                background: rgba(182, 242, 74, 0.16);
                color: #B6F24A;
            }
            [data-theme="light"] .saved-compare-check.is-checked {
                border-color: #65A30D;
                background: rgba(101, 163, 13, 0.14);
                color: #3F6212;
            }
            .saved-compare-check__box {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                width: 15px;
                height: 15px;
                border-radius: 4px;
                border: 1.5px solid currentColor;
                font-size: 10px;
                font-weight: 800;
                line-height: 1;
            }
            .saved-compare-check.is-checked .saved-compare-check__box {
                background: #B6F24A;
                border-color: #B6F24A;
                color: #0E1116;
            }
            [data-theme="light"] .saved-compare-check.is-checked .saved-compare-check__box {
                background: #65A30D;
                border-color: #65A30D;
                color: #FFFFFF;
            }
            .pcp-compare-hint-bar {
                margin-top: 18px;
                padding: 12px 16px;
                border-radius: 12px;
                border: 1px solid var(--line, #2C323C);
                background: var(--surface, #171B22);
                color: var(--ink-muted, #9AA3AF);
                font-size: 13px;
                line-height: 18px;
            }
            .pcp-compare-hint-bar[hidden] {
                display: none !important;
            }
            .pcp-compare-floating-bar {
                position: sticky;
                bottom: 16px;
                z-index: 40;
                display: flex;
                align-items: center;
                justify-content: space-between;
                flex-wrap: wrap;
                gap: 14px;
                margin-top: 20px;
                padding: 12px 18px;
                border-radius: 16px;
                border: 1px solid var(--line-strong, #4A5260);
                background: var(--surface, #171B22);
                box-shadow: 0 14px 36px rgba(0, 0, 0, 0.48);
            }
            .pcp-compare-floating-bar[hidden] {
                display: none !important;
            }
            [data-theme="light"] .pcp-compare-floating-bar {
                background: #0F172A;
                border-color: #1E293B;
                color: #F8FAFC;
                box-shadow: 0 12px 28px rgba(15, 23, 42, 0.25);
            }
            .pcp-compare-floating-bar__left {
                display: flex;
                align-items: center;
                gap: 12px;
                font-size: 14px;
                font-weight: 700;
                color: #F2F4F8;
            }
            .pcp-compare-clear-btn {
                border: none;
                background: transparent;
                color: #9AA3AF;
                font-family: inherit;
                font-size: 12px;
                font-weight: 600;
                text-decoration: underline;
                cursor: pointer;
            }
            .pcp-compare-clear-btn:hover {
                color: #FFFFFF;
            }
            .pcp-compare-go-btn {
                height: 40px;
                padding: 0 18px;
                border: none;
                border-radius: 10px;
                background: #B6F24A;
                color: #0E1116;
                font-family: inherit;
                font-size: 14px;
                font-weight: 700;
                white-space: nowrap;
                cursor: pointer;
                transition: opacity 0.15s, background-color 0.15s;
            }
            .pcp-compare-go-btn:hover:not(:disabled) {
                background: #C6F76A;
            }
            .pcp-compare-go-btn:disabled {
                opacity: 0.45;
                cursor: not-allowed;
            }

            /* === Таблиця порівняння 2-3 збірок === */
            .pcp-saved-compare-view {
                margin-top: 8px;
            }
            .pcp-saved-compare-view[hidden] {
                display: none !important;
            }
            .pcp-saved-compare-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                flex-wrap: wrap;
                gap: 12px;
                margin-bottom: 16px;
            }
            .pcp-saved-compare-back {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                padding: 8px 14px;
                border-radius: 10px;
                border: 1px solid var(--line, #2C323C);
                background: var(--surface, #171B22);
                color: var(--accent, #B6F24A);
                font-family: inherit;
                font-size: 13px;
                font-weight: 700;
                cursor: pointer;
                transition: border-color 0.15s;
            }
            [data-theme="light"] .pcp-saved-compare-back {
                color: #3D5E06;
            }
            .pcp-saved-compare-back:hover {
                border-color: var(--accent, #B6F24A);
            }
            .pcp-saved-compare-title {
                font-size: 20px;
                font-weight: 800;
                color: var(--ink, #EEF1F5);
            }
            .pcp-saved-compare-scroll {
                width: 100%;
                overflow-x: auto;
                border-radius: 16px;
                border: 1px solid var(--line, #2C323C);
                background: var(--surface, #171B22);
                -webkit-overflow-scrolling: touch;
            }
            .pcp-saved-cmp-table {
                width: 100%;
                min-width: 640px;
                border-collapse: collapse;
            }
            .pcp-saved-cmp-table th,
            .pcp-saved-cmp-table td {
                padding: 14px 18px;
                text-align: left;
                border-bottom: 1px solid var(--line, #2C323C);
                font-size: 13px;
                line-height: 20px;
                vertical-align: middle;
            }
            .pcp-saved-cmp-table tr:last-child td {
                border-bottom: none;
            }
            .pcp-saved-cmp-table thead th {
                background: var(--surface-raised, #20252E);
                vertical-align: top;
            }
            .pcp-saved-cmp-table th:first-child,
            .pcp-saved-cmp-table td:first-child {
                position: sticky;
                left: 0;
                z-index: 2;
                width: 176px;
                min-width: 146px;
                background: var(--surface, #171B22);
                color: var(--ink-muted, #9AA3AF);
                font-weight: 600;
            }
            .pcp-saved-cmp-table thead th:first-child {
                background: var(--surface-raised, #20252E);
            }
            .pcp-saved-cmp-col-title {
                margin-top: 8px;
                font-size: 15px;
                line-height: 20px;
                font-weight: 700;
                color: var(--ink, #EEF1F5);
            }
            .pcp-saved-cmp-col-date {
                margin-top: 3px;
                font-size: 11px;
                color: var(--ink-muted, #9AA3AF);
            }
            .pcp-saved-cmp-price {
                font-family: 'JetBrains Mono', monospace;
                font-size: 16px;
                font-weight: 700;
                color: var(--ink, #EEF1F5);
            }
            .pcp-saved-cmp-price.is-best {
                color: #B6F24A;
            }
            [data-theme="light"] .pcp-saved-cmp-price.is-best {
                color: #3D5E06;
            }
            .pcp-saved-cmp-delta {
                display: inline-block;
                margin-top: 4px;
                padding: 2px 8px;
                border-radius: 999px;
                font-family: 'JetBrains Mono', monospace;
                font-size: 11px;
                font-weight: 700;
            }
            .pcp-saved-cmp-delta--best {
                background: rgba(182, 242, 74, 0.16);
                color: #B6F24A;
            }
            [data-theme="light"] .pcp-saved-cmp-delta--best {
                background: rgba(101, 163, 13, 0.16);
                color: #3D5E06;
            }
            .pcp-saved-cmp-delta--diff {
                background: rgba(245, 158, 11, 0.14);
                color: #F59E0B;
            }
            [data-theme="light"] .pcp-saved-cmp-delta--diff {
                color: #B45309;
            }
            .pcp-saved-cmp-part {
                color: var(--ink, #EEF1F5);
                font-weight: 600;
            }
            .pcp-saved-cmp-part.is-diff {
                color: #B6F24A;
            }
            [data-theme="light"] .pcp-saved-cmp-part.is-diff {
                color: #3D5E06;
            }
            .pcp-saved-cmp-part-price {
                display: block;
                margin-top: 2px;
                font-family: 'JetBrains Mono', monospace;
                font-size: 11px;
                color: var(--ink-muted, #9AA3AF);
            }
            .pcp-saved-cmp-pill {
                display: inline-flex;
                align-items: center;
                gap: 5px;
                padding: 3px 9px;
                border-radius: 999px;
                font-size: 11px;
                font-weight: 700;
            }
            .pcp-saved-cmp-pill--ok {
                background: rgba(34, 197, 94, 0.14);
                color: #22C55E;
            }
            [data-theme="light"] .pcp-saved-cmp-pill--ok {
                color: #15803D;
            }
            .pcp-saved-cmp-pill--warn {
                background: rgba(245, 158, 11, 0.16);
                color: #F59E0B;
            }
            [data-theme="light"] .pcp-saved-cmp-pill--warn {
                color: #B45309;
            }
            .pcp-saved-cmp-pill--danger {
                background: rgba(239, 68, 68, 0.16);
                color: #EF4444;
            }
            [data-theme="light"] .pcp-saved-cmp-pill--danger {
                color: #B91C1C;
            }
            .pcp-saved-cmp-open-btn {
                width: 100%;
                height: 38px;
                border-radius: 10px;
                border: 1px solid var(--line-strong, #4A5260);
                background: var(--surface-raised, #20252E);
                color: var(--ink, #EEF1F5);
                font-family: inherit;
                font-size: 13px;
                font-weight: 700;
                cursor: pointer;
                transition: border-color 0.15s, background-color 0.15s;
            }
            .pcp-saved-cmp-open-btn:hover {
                border-color: #B6F24A;
            }

            .saved-card-actions.saved-card-actions--three {
                display: grid !important;
                grid-template-columns: 1fr 1fr !important;
                gap: 8px !important;
                margin-top: auto;
            }
            .saved-card-actions.saved-card-actions--three .btn-open-saved-build {
                grid-column: 1 / -1 !important;
                width: 100% !important;
            }
            .saved-card-actions.saved-card-actions--three .btn-edit-saved-build,
            .saved-card-actions.saved-card-actions--three .btn-delete-saved-build {
                display: inline-flex !important;
                align-items: center !important;
                justify-content: center !important;
                width: 100% !important;
                height: 38px !important;
                padding: 0 12px !important;
                border-radius: 10px !important;
                border: 1px solid var(--pcp-border, #282E3A) !important;
                background: var(--pcp-surface-2, #1D222B) !important;
                color: var(--pcp-text, #F2F4F8) !important;
                font-family: inherit !important;
                font-size: 13px !important;
                font-weight: 600 !important;
                cursor: pointer !important;
                transition: border-color 0.2s, color 0.2s, background-color 0.2s !important;
            }
            .saved-card-actions.saved-card-actions--three .btn-edit-saved-build:hover {
                border-color: var(--pcp-accent, #B6F02B) !important;
            }
            .saved-card-actions.saved-card-actions--three .btn-delete-saved-build:hover {
                border-color: var(--pcp-red, #EF4444) !important;
                color: var(--pcp-red, #EF4444) !important;
            }
            .pcp-edit-modal {
                max-width: 520px !important;
                max-height: 90vh !important;
                overflow-y: auto !important;
            }
            .pcp-edit-parts {
                display: flex;
                flex-direction: column;
                gap: 10px;
            }
            .pcp-edit-select {
                appearance: none !important;
                -webkit-appearance: none !important;
                width: 100% !important;
                height: 42px !important;
                padding: 0 36px 0 14px !important;
                border-radius: 10px !important;
                border: 1px solid var(--pcp-border, #282E3A) !important;
                background-color: var(--pcp-surface-2, #1D222B) !important;
                background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23939AA8' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E") !important;
                background-repeat: no-repeat !important;
                background-position: right 12px center !important;
                color: var(--pcp-text, #F2F4F8) !important;
                color-scheme: dark !important;
                font-family: inherit !important;
                font-size: 13px !important;
                outline: none !important;
                cursor: pointer !important;
            }
            [data-theme="light"] .pcp-edit-select {
                color-scheme: light !important;
            }
            .pcp-edit-select option {
                background-color: var(--pcp-surface-2, #1D222B);
                color: var(--pcp-text, #F2F4F8);
            }
            .pcp-edit-select:focus {
                border-color: var(--pcp-accent, #B6F02B) !important;
            }
            .pcp-edit-total-row {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 12px 14px;
                border-radius: 10px;
                background: var(--pcp-surface-2, #1D222B);
                border: 1px solid var(--pcp-border, #282E3A);
                font-size: 13px;
            }
            .pcp-edit-total-row strong {
                font-family: 'JetBrains Mono', monospace;
                font-size: 16px;
                color: var(--pcp-accent, #B6F02B);
            }
            @media (max-width: 640px) {
                .pcp-saved-cmp-table {
                    min-width: 500px;
                }
                .pcp-saved-cmp-table th,
                .pcp-saved-cmp-table td {
                    padding: 11px 12px;
                    font-size: 12px;
                }
            }
        `;
        document.head.appendChild(style);
    }

    const state = {
        token: localStorage.getItem(TOKEN_KEY) || null,
        user: JSON.parse(localStorage.getItem(USER_KEY) || 'null'),
        authMode: 'login',
        authRequestSeq: 0,
        savedBuilds: [],
        selectedCompareIds: new Set(),
        isCompareViewOpen: false,
        availableComponents: null,
        activeFilter: 'ALL',
        pendingSavePayload: null,
        pendingSaveButton: null,
        editingBuildId: null,
        hiddenMainSiblings: []
    };

    let lastProfileMenuToggleAt = 0;

    const SCENARIO_LABELS = {
        GAMING: 'Ігри',
        WORK: 'Монтаж і 3D',
        OFFICE: 'Офіс і навчання',
        UNIVERSAL: 'Універсальний'
    };

    const SCENARIO_TAG_CLASS = {
        GAMING: 'tag--power',
        WORK: 'tag--tech',
        OFFICE: 'tag--value',
        UNIVERSAL: 'tag--value'
    };

    const CATEGORY_LABELS = {
        CPU: 'Процесор',
        GPU: 'Відеокарта',
        RAM: "Пам'ять",
        STORAGE: 'Накопичувач',
        SSD: 'Накопичувач',
        MOTHERBOARD: 'Мат. плата',
        PSU: 'Блок живлення',
        CASE: 'Корпус'
    };

    function escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function formatUah(amount) {
        const num = Math.round(Number(amount) || 0);
        return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₴';
    }

    function formatSavedDate(isoDate) {
        if (!isoDate) return '';
        const d = new Date(isoDate);
        if (Number.isNaN(d.getTime())) return '';
        return 'Збережено ' + d.toLocaleDateString('uk-UA', { day: 'numeric', month: 'short' });
    }

    function getBuildId(build) {
        return String(build?.buildId ?? build?.id ?? '');
    }

    function getBuildCurrentPrice(build) {
        return Number(build?.currentTotalPriceUah ?? build?.totalPrice ?? build?.savedTotalPriceUah ?? 0);
    }

    function getBuildSavedPrice(build) {
        return Number(build?.savedTotalPriceUah ?? getBuildCurrentPrice(build));
    }

    function getBuildPriceDiff(build) {
        if (build?.priceDiffUah !== undefined && build?.priceDiffUah !== null) {
            return Number(build.priceDiffUah);
        }
        return getBuildCurrentPrice(build) - getBuildSavedPrice(build);
    }

    function getItemName(item) {
        return item?.componentName || item?.name || 'Комплектуюча';
    }

    function getItemCurrentPrice(item) {
        return Number(item?.currentPriceUah ?? item?.price ?? item?.savedPriceUah ?? 0);
    }

    function getUserDisplayName(userObj, fallbackName) {
        const explicitName = String(userObj?.name || '').trim();
        if (explicitName) return explicitName;
        const fallback = String(fallbackName || '').trim();
        if (fallback) return fallback;
        const emailPrefix = String(userObj?.email || '').split('@')[0].trim();
        if (emailPrefix) return emailPrefix;
        return 'Користувач';
    }

    function getOrCreateEmailErrorEl() {
        let el = document.getElementById('authEmailError');
        if (!el) {
            const emailInput = document.getElementById('authEmailInput');
            if (emailInput && emailInput.parentElement) {
                el = document.createElement('span');
                el.id = 'authEmailError';
                el.className = 'auth-field-error';
                el.hidden = true;
                el.textContent = 'Введіть коректний email (наприклад, name@gmail.com)';
                emailInput.parentElement.appendChild(el);
            }
        }
        return el;
    }

    function attachPasswordToggleToInput(passwordInput, btnId) {
        if (!passwordInput) return;
        const parent = passwordInput.parentElement;
        if (!parent || parent.classList.contains('pcp-password-wrap')) return;

        const wrapper = document.createElement('div');
        wrapper.className = 'pcp-password-wrap';
        parent.insertBefore(wrapper, passwordInput);
        wrapper.appendChild(passwordInput);

        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        if (btnId) toggleBtn.id = btnId;
        toggleBtn.className = 'pcp-password-toggle';
        toggleBtn.setAttribute('aria-label', 'Показати пароль');
        toggleBtn.setAttribute('aria-pressed', 'false');
        toggleBtn.title = 'Показати пароль';
        toggleBtn.innerHTML = EYE_OPEN_SVG;

        toggleBtn.addEventListener('click', () => {
            const isCurrentlyHidden = passwordInput.type === 'password';
            passwordInput.type = isCurrentlyHidden ? 'text' : 'password';
            toggleBtn.innerHTML = isCurrentlyHidden ? EYE_OFF_SVG : EYE_OPEN_SVG;
            const label = isCurrentlyHidden ? 'Сховати пароль' : 'Показати пароль';
            toggleBtn.setAttribute('aria-label', label);
            toggleBtn.setAttribute('aria-pressed', String(isCurrentlyHidden));
            toggleBtn.title = label;
            passwordInput.focus();
        });

        wrapper.appendChild(toggleBtn);
    }

    function setupPasswordVisibilityToggle() {
        const passwordInput = document.getElementById('authPasswordInput');
        if (!passwordInput || document.getElementById('togglePasswordVisibilityBtn')) return;
        attachPasswordToggleToInput(passwordInput, 'togglePasswordVisibilityBtn');
    }

    function resetPasswordVisibility() {
        const passwordInput = document.getElementById('authPasswordInput');
        const toggleBtn = document.getElementById('togglePasswordVisibilityBtn');
        if (passwordInput) {
            passwordInput.type = 'password';
        }
        if (toggleBtn) {
            toggleBtn.innerHTML = EYE_OPEN_SVG;
            toggleBtn.setAttribute('aria-label', 'Показати пароль');
            toggleBtn.setAttribute('aria-pressed', 'false');
            toggleBtn.title = 'Показати пароль';
        }
    }

    function showToast(message) {
        let container = document.getElementById('pcpToastContainer');
        if (!container) {
            container = document.createElement('div');
            container.id = 'pcpToastContainer';
            container.className = 'pcp-toast-container';
            document.body.appendChild(container);
        }
        const toast = document.createElement('div');
        toast.className = 'pcp-toast';
        toast.textContent = message;
        container.appendChild(toast);
        setTimeout(() => toast.remove(), 4200);
    }

    async function apiFetch(path, options = {}) {
        const headers = {
            'Content-Type': 'application/json',
            ...(options.headers || {})
        };
        if (state.token) {
            headers.Authorization = `Bearer ${state.token}`;
        }

        const response = await fetch(buildApiUrl(path), {
            ...options,
            headers
        });

        if (response.status === 401) {
            clearSession();
            throw new Error('Потрібно увійти в акаунт');
        }

        const text = await response.text();
        let data = null;
        try {
            data = text ? JSON.parse(text) : null;
        } catch (e) {
            data = null;
        }

        if (!response.ok) {
            const validationMsg = Array.isArray(data?.errors)
                ? data.errors.map((err) => err.defaultMessage || err.message || err).join(', ')
                : (data?.errors && typeof data.errors === 'object' ? Object.values(data.errors).join(', ') : null);

            const errorMessage = validationMsg
                || data?.detail
                || data?.message
                || data?.error
                || (text && text.trim().length > 0 && text.trim().length < 240 ? text.trim() : null)
                || `Помилка сервера (${response.status})`;

            const err = new Error(errorMessage);
            err.status = response.status;
            throw err;
        }

        return data !== null ? data : { rawText: text ? text.trim() : '' };
    }

    function saveSession(token, userObj, fallbackName) {
        const cleanToken = String(token || '').replace(/^Bearer\s+/i, '').trim();
        state.token = cleanToken;
        const displayName = getUserDisplayName(userObj, fallbackName);
        state.user = {
            id: userObj?.id ?? state.user?.id ?? null,
            email: userObj?.email || state.user?.email || '',
            name: displayName
        };
        localStorage.setItem(TOKEN_KEY, cleanToken);
        localStorage.setItem(USER_KEY, JSON.stringify(state.user));
        renderHeaderProfile();
    }

    function clearSession() {
        state.token = null;
        state.user = null;
        state.savedBuilds = [];
        state.selectedCompareIds.clear();
        state.isCompareViewOpen = false;
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        renderHeaderProfile();
        closeMyBuildsView();
    }

    function closeProfileDropdown() {
        const menu = document.getElementById('profileDropdownMenu');
        const trigger = document.getElementById('profileMenuTriggerBtn');
        if (menu) menu.hidden = true;
        if (trigger) trigger.setAttribute('aria-expanded', 'false');
    }

    function toggleProfileDropdown() {
        const now = Date.now();
        if (now - lastProfileMenuToggleAt < 120) return;
        lastProfileMenuToggleAt = now;

        const menu = document.getElementById('profileDropdownMenu');
        const trigger = document.getElementById('profileMenuTriggerBtn');
        if (!menu || !trigger) return;
        const willOpen = menu.hidden;
        menu.hidden = !willOpen;
        trigger.setAttribute('aria-expanded', String(willOpen));
    }

    function renderHeaderProfile() {
        const slot = document.getElementById('headerProfileSlot');
        if (!slot) return;

        const existingMenu = document.getElementById('profileDropdownMenu');
        const wasOpen = Boolean(existingMenu && !existingMenu.hidden);

        if (!state.token || !state.user) {
            slot.innerHTML = `<button type="button" class="btn-header-login" id="openAuthModalBtn">Увійти</button>`;
            return;
        }

        const displayName = getUserDisplayName(state.user);
        const initial = displayName.charAt(0).toUpperCase();
        const buildsCount = state.savedBuilds.length;
        const tooltipText = state.user.email
            ? `${displayName} (${state.user.email})`
            : displayName;

        slot.innerHTML = `
            <div class="pcp-profile-menu-wrap" id="profileMenuWrap">
                <button
                    type="button"
                    class="btn-header-profile pcp-profile-trigger"
                    id="profileMenuTriggerBtn"
                    aria-haspopup="menu"
                    aria-expanded="${wasOpen ? 'true' : 'false'}"
                    title="${escapeHtml(tooltipText)}"
                >
                    <span class="profile-avatar-circle">${escapeHtml(initial)}</span>
                    <span class="header-profile-name">${escapeHtml(displayName)}</span>
                    <span class="header-profile-count-badge" title="Збережених збірок: ${buildsCount}">${buildsCount}</span>
                    <svg class="header-profile-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <polyline points="6 9 12 15 18 9"></polyline>
                    </svg>
                </button>

                <div class="pcp-profile-dropdown" id="profileDropdownMenu" role="menu" ${wasOpen ? '' : 'hidden'}>
                    <div class="pcp-profile-dropdown__header">
                        <div class="pcp-profile-dropdown__name">${escapeHtml(displayName)}</div>
                        ${state.user.email ? `<div class="pcp-profile-dropdown__email">${escapeHtml(state.user.email)}</div>` : ''}
                    </div>
                    <div class="pcp-profile-dropdown__divider"></div>
                    <button type="button" class="pcp-profile-dropdown__item" id="menuMyBuildsBtn" role="menuitem">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
                        </svg>
                        <span>Мої збірки</span>
                        <span class="pcp-profile-dropdown__badge">${buildsCount}</span>
                    </button>
                    <button type="button" class="pcp-profile-dropdown__item" id="menuProfileSettingsBtn" role="menuitem">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <circle cx="12" cy="12" r="3"></circle>
                            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
                        </svg>
                        <span>Налаштування</span>
                    </button>
                    <button type="button" class="pcp-profile-dropdown__item pcp-profile-dropdown__item--danger" id="menuLogoutBtn" role="menuitem">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                            <polyline points="16 17 21 12 16 7"></polyline>
                            <line x1="21" y1="12" x2="9" y2="12"></line>
                        </svg>
                        <span>Вийти</span>
                    </button>
                </div>
            </div>
        `;
    }

    /* === Модальне вікно «Налаштування профілю» (зміна ніка та пароля) === */
    function evaluatePasswordStrength(pwd) {
        if (!pwd) return { level: 0, label: '', cls: '' };
        let score = 0;
        if (pwd.length >= 8) score++;
        if (/\d/.test(pwd)) score++;
        if (/[A-Za-zА-Яа-яІіЇїЄєҐґ]/.test(pwd)) score++;
        if (pwd.length >= 11 && (/[^A-Za-zА-Яа-яІіЇїЄєҐґ0-9]/.test(pwd) || (/[a-zа-яіїєґ]/.test(pwd) && /[A-ZА-ЯІЇЄҐ]/.test(pwd)))) {
            score++;
        }

        if (pwd.length < 8 || score <= 1) {
            return { level: 1, label: 'Надійність: слабка', cls: 'is-weak' };
        }
        if (score === 2) {
            return { level: 2, label: 'Надійність: середня', cls: 'is-medium' };
        }
        if (score === 3) {
            return { level: 3, label: 'Надійність: добра', cls: 'is-good' };
        }
        return { level: 4, label: 'Надійність: відмінна', cls: 'is-good' };
    }

    function ensureProfileSettingsModal() {
        injectProfileFeatureStyles();
        let backdrop = document.getElementById('profileSettingsModal');
        if (backdrop) return backdrop;

        backdrop = document.createElement('div');
        backdrop.id = 'profileSettingsModal';
        backdrop.className = 'pcp-modal-backdrop';
        backdrop.hidden = true;
        backdrop.innerHTML = `
            <div class="pcp-auth-modal pcp-settings-modal" role="dialog" aria-modal="true" aria-labelledby="profileSettingsTitle">
                <button type="button" class="pcp-modal-close" id="closeProfileSettingsBtn" aria-label="Закрити">✕</button>

                <h2 id="profileSettingsTitle" class="auth-modal-title">Налаштування профілю</h2>
                <p id="profileSettingsEmail" class="auth-modal-subtitle"></p>

                <div id="profileSettingsBanner" class="pcp-settings-banner" hidden>
                    <span>✓</span>
                    <span id="profileSettingsBannerText">Зміни збережено.</span>
                </div>

                <form id="profileSettingsForm" class="auth-form" novalidate>
                    <div>
                        <div class="pcp-settings-section-title">Нік</div>
                        <div class="auth-field">
                            <label for="settingsNickInput">НОВИЙ НІК</label>
                            <div class="pcp-settings-input-wrap">
                                <input type="text" id="settingsNickInput" maxlength="50" autocomplete="nickname">
                                <span id="settingsNickCheck" class="pcp-settings-input-check" hidden>✓</span>
                            </div>
                            <div class="pcp-settings-hint">Від 2 до 50 символів: літери, цифри, «_»</div>
                            <div id="settingsNickError" class="pcp-settings-error" hidden></div>
                        </div>
                    </div>

                    <div class="pcp-settings-divider"></div>

                    <div>
                        <div class="pcp-settings-section-title">Пароль</div>

                        <div class="auth-field">
                            <label for="settingsCurrentPwdInput">ПОТОЧНИЙ ПАРОЛЬ</label>
                            <div class="pcp-settings-input-wrap">
                                <input type="password" id="settingsCurrentPwdInput" placeholder="••••••••" autocomplete="current-password">
                            </div>
                            <div id="settingsCurrentPwdError" class="pcp-settings-error" hidden></div>
                        </div>

                        <div class="auth-field" style="margin-top: 12px;">
                            <label for="settingsNewPwdInput">НОВИЙ ПАРОЛЬ</label>
                            <div class="pcp-settings-input-wrap">
                                <input type="password" id="settingsNewPwdInput" placeholder="••••••••" autocomplete="new-password">
                            </div>
                            <div class="pcp-settings-hint">Мінімум 8 символів, хоча б одна цифра</div>
                            <div class="pcp-strength-bars" id="settingsStrengthBars">
                                <span class="pcp-strength-seg"></span>
                                <span class="pcp-strength-seg"></span>
                                <span class="pcp-strength-seg"></span>
                                <span class="pcp-strength-seg"></span>
                            </div>
                            <div id="settingsStrengthLabel" class="pcp-strength-label" hidden></div>
                            <div id="settingsNewPwdError" class="pcp-settings-error" hidden></div>
                        </div>

                        <div class="auth-field" style="margin-top: 12px;">
                            <label for="settingsConfirmPwdInput">ПОВТОРИ НОВИЙ ПАРОЛЬ</label>
                            <div class="pcp-settings-input-wrap">
                                <input type="password" id="settingsConfirmPwdInput" placeholder="••••••••" autocomplete="new-password">
                                <span id="settingsConfirmPwdCheck" class="pcp-settings-input-check" hidden>✓</span>
                            </div>
                            <div id="settingsConfirmPwdError" class="pcp-settings-error" hidden></div>
                        </div>
                    </div>

                    <div class="pcp-settings-footer">
                        <button type="button" id="cancelProfileSettingsBtn" class="pcp-settings-cancel-btn">Скасувати</button>
                        <button type="submit" id="saveProfileSettingsBtn" class="pcp-settings-save-btn">Зберегти зміни</button>
                    </div>
                </form>
            </div>
        `;
        document.body.appendChild(backdrop);

        attachPasswordToggleToInput(document.getElementById('settingsCurrentPwdInput'));
        attachPasswordToggleToInput(document.getElementById('settingsNewPwdInput'));
        attachPasswordToggleToInput(document.getElementById('settingsConfirmPwdInput'));

        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop) closeProfileSettingsModal();
        });
        document.getElementById('closeProfileSettingsBtn')?.addEventListener('click', closeProfileSettingsModal);
        document.getElementById('cancelProfileSettingsBtn')?.addEventListener('click', closeProfileSettingsModal);

        const nickInput = document.getElementById('settingsNickInput');
        const currentPwdInput = document.getElementById('settingsCurrentPwdInput');
        const newPwdInput = document.getElementById('settingsNewPwdInput');
        const confirmPwdInput = document.getElementById('settingsConfirmPwdInput');

        nickInput?.addEventListener('input', () => {
            nickInput.classList.remove('is-invalid', 'is-valid');
            document.getElementById('settingsNickCheck').hidden = true;
            document.getElementById('settingsNickError').hidden = true;
            document.getElementById('profileSettingsBanner').hidden = true;
        });

        currentPwdInput?.addEventListener('input', () => {
            currentPwdInput.classList.remove('is-invalid');
            document.getElementById('settingsCurrentPwdError').hidden = true;
            document.getElementById('profileSettingsBanner').hidden = true;
        });

        function updatePasswordFieldsUI() {
            const newVal = newPwdInput.value;
            const confirmVal = confirmPwdInput.value;

            newPwdInput.classList.remove('is-invalid');
            document.getElementById('settingsNewPwdError').hidden = true;
            document.getElementById('profileSettingsBanner').hidden = true;

            const strength = evaluatePasswordStrength(newVal);
            const bars = document.querySelectorAll('#settingsStrengthBars .pcp-strength-seg');
            const labelEl = document.getElementById('settingsStrengthLabel');

            bars.forEach((seg, index) => {
                seg.classList.remove('is-weak', 'is-medium', 'is-good');
                if (strength.level > 0 && index < strength.level) {
                    seg.classList.add(strength.cls);
                }
            });

            if (strength.level > 0) {
                labelEl.textContent = strength.label;
                labelEl.className = `pcp-strength-label ${strength.cls}`;
                labelEl.hidden = false;
            } else {
                labelEl.hidden = true;
            }

            const confirmWrap = confirmPwdInput.closest('.pcp-password-wrap');
            const confirmCheck = document.getElementById('settingsConfirmPwdCheck');
            const confirmErr = document.getElementById('settingsConfirmPwdError');

            confirmPwdInput.classList.remove('is-invalid', 'is-valid');
            confirmErr.hidden = true;

            if (confirmVal && newVal && confirmVal === newVal && STRONG_PASSWORD_REGEX.test(newVal)) {
                confirmPwdInput.classList.add('is-valid');
                confirmCheck.hidden = false;
                confirmWrap?.classList.add('has-valid-check');
            } else {
                confirmCheck.hidden = true;
                confirmWrap?.classList.remove('has-valid-check');
            }
        }

        newPwdInput?.addEventListener('input', updatePasswordFieldsUI);
        confirmPwdInput?.addEventListener('input', updatePasswordFieldsUI);
        document.getElementById('profileSettingsForm')?.addEventListener('submit', handleProfileSettingsSubmit);

        return backdrop;
    }

    function openProfileSettingsModal() {
        if (!state.token || !state.user) return;
        const modal = ensureProfileSettingsModal();

        const emailEl = document.getElementById('profileSettingsEmail');
        const bannerEl = document.getElementById('profileSettingsBanner');
        const nickInput = document.getElementById('settingsNickInput');
        const nickCheck = document.getElementById('settingsNickCheck');
        const nickErr = document.getElementById('settingsNickError');
        const currentPwd = document.getElementById('settingsCurrentPwdInput');
        const newPwd = document.getElementById('settingsNewPwdInput');
        const confirmPwd = document.getElementById('settingsConfirmPwdInput');
        const cancelBtn = document.getElementById('cancelProfileSettingsBtn');

        emailEl.textContent = state.user.email || '';
        bannerEl.hidden = true;

        nickInput.value = getUserDisplayName(state.user);
        nickInput.classList.remove('is-invalid', 'is-valid');
        nickCheck.hidden = true;
        nickErr.hidden = true;

        [currentPwd, newPwd, confirmPwd].forEach((inp) => {
            if (!inp) return;
            inp.value = '';
            inp.type = 'password';
            inp.classList.remove('is-invalid', 'is-valid');
            const wrap = inp.closest('.pcp-password-wrap');
            wrap?.classList.remove('has-valid-check');
            const toggle = wrap?.querySelector('.pcp-password-toggle');
            if (toggle) {
                toggle.innerHTML = EYE_OPEN_SVG;
                toggle.setAttribute('aria-pressed', 'false');
            }
        });

        document.getElementById('settingsCurrentPwdError').hidden = true;
        document.getElementById('settingsNewPwdError').hidden = true;
        document.getElementById('settingsConfirmPwdError').hidden = true;
        document.getElementById('settingsConfirmPwdCheck').hidden = true;
        document.getElementById('settingsStrengthLabel').hidden = true;
        document.querySelectorAll('#settingsStrengthBars .pcp-strength-seg').forEach((s) => {
            s.classList.remove('is-weak', 'is-medium', 'is-good');
        });

        if (cancelBtn) cancelBtn.textContent = 'Скасувати';

        modal.hidden = false;
        document.body.style.overflow = 'hidden';
        nickInput.focus();
    }

    function closeProfileSettingsModal() {
        const modal = document.getElementById('profileSettingsModal');
        if (modal) modal.hidden = true;
        document.body.style.overflow = '';
    }

    async function handleProfileSettingsSubmit(event) {
        event.preventDefault();
        if (!state.token || !state.user) return;

        const nickInput = document.getElementById('settingsNickInput');
        const nickCheck = document.getElementById('settingsNickCheck');
        const nickErr = document.getElementById('settingsNickError');

        const currentPwdInput = document.getElementById('settingsCurrentPwdInput');
        const currentPwdErr = document.getElementById('settingsCurrentPwdError');
        const newPwdInput = document.getElementById('settingsNewPwdInput');
        const newPwdErr = document.getElementById('settingsNewPwdError');
        const confirmPwdInput = document.getElementById('settingsConfirmPwdInput');
        const confirmPwdErr = document.getElementById('settingsConfirmPwdError');

        const bannerEl = document.getElementById('profileSettingsBanner');
        const bannerTextEl = document.getElementById('profileSettingsBannerText');
        const saveBtn = document.getElementById('saveProfileSettingsBtn');
        const cancelBtn = document.getElementById('cancelProfileSettingsBtn');

        const currentName = getUserDisplayName(state.user);
        const nextName = nickInput.value.trim();
        const isNickChanged = nextName !== currentName;

        const currentPwd = currentPwdInput.value;
        const newPwd = newPwdInput.value;
        const confirmPwd = confirmPwdInput.value;
        const isPwdAttempted = Boolean(currentPwd || newPwd || confirmPwd);

        bannerEl.hidden = true;
        nickErr.hidden = true;
        currentPwdErr.hidden = true;
        newPwdErr.hidden = true;
        confirmPwdErr.hidden = true;
        nickInput.classList.remove('is-invalid');
        currentPwdInput.classList.remove('is-invalid');
        newPwdInput.classList.remove('is-invalid');
        confirmPwdInput.classList.remove('is-invalid');

        let hasClientError = false;

        if (isNickChanged) {
            if (nextName.length < 2 || nextName.length > 50) {
                nickInput.classList.add('is-invalid');
                nickErr.textContent = '✕ Ім\'я має містити від 2 до 50 символів';
                nickErr.hidden = false;
                hasClientError = true;
            } else if (!NICKNAME_REGEX.test(nextName)) {
                nickInput.classList.add('is-invalid');
                nickErr.textContent = '✕ Дозволені лише літери, цифри та символ «_»';
                nickErr.hidden = false;
                hasClientError = true;
            }
        }

        if (isPwdAttempted) {
            if (!currentPwd) {
                currentPwdInput.classList.add('is-invalid');
                currentPwdErr.textContent = '✕ Введіть поточний пароль';
                currentPwdErr.hidden = false;
                hasClientError = true;
            }
            if (newPwd.length < 8) {
                newPwdInput.classList.add('is-invalid');
                newPwdErr.textContent = '✕ Мінімум 8 символів';
                newPwdErr.hidden = false;
                hasClientError = true;
            } else if (!STRONG_PASSWORD_REGEX.test(newPwd)) {
                newPwdInput.classList.add('is-invalid');
                newPwdErr.textContent = '✕ Додайте хоча б 1 літеру та 1 цифру';
                newPwdErr.hidden = false;
                hasClientError = true;
            }
            if (newPwd !== confirmPwd) {
                confirmPwdInput.classList.add('is-invalid');
                confirmPwdErr.textContent = '✕ Паролі не збігаються';
                confirmPwdErr.hidden = false;
                hasClientError = true;
            }
        }

        if (hasClientError) return;

        if (!isNickChanged && !isPwdAttempted) {
            showToast('Змін не виявлено.');
            return;
        }

        saveBtn.disabled = true;
        saveBtn.textContent = 'Збереження...';

        let nickSaved = false;
        let pwdSaved = false;

        try {
            if (isNickChanged) {
                let updatedUser = null;
                try {
                    updatedUser = await apiFetch('/api/profile', {
                        method: 'PATCH',
                        body: JSON.stringify({ name: nextName })
                    });
                } catch (patchErr) {
                    if (patchErr.status === 405 || patchErr.status === 404) {
                        updatedUser = await apiFetch('/api/profile/name', {
                            method: 'PUT',
                            body: JSON.stringify({ name: nextName })
                        });
                    } else {
                        throw patchErr;
                    }
                }

                saveSession(
                    state.token,
                    updatedUser && !updatedUser.rawText ? updatedUser : { ...state.user, name: nextName },
                    nextName
                );
                nickInput.classList.add('is-valid');
                nickCheck.hidden = false;
                nickSaved = true;
            }

            if (isPwdAttempted) {
                await apiFetch('/api/profile/password', {
                    method: 'PUT',
                    body: JSON.stringify({
                        currentPassword: currentPwd,
                        newPassword: newPwd
                    })
                });

                currentPwdInput.value = '';
                newPwdInput.value = '';
                confirmPwdInput.value = '';
                document.getElementById('settingsConfirmPwdCheck').hidden = true;
                confirmPwdInput.classList.remove('is-valid');
                confirmPwdInput.closest('.pcp-password-wrap')?.classList.remove('has-valid-check');
                document.getElementById('settingsStrengthLabel').hidden = true;
                document.querySelectorAll('#settingsStrengthBars .pcp-strength-seg').forEach((s) => {
                    s.classList.remove('is-weak', 'is-medium', 'is-good');
                });
                pwdSaved = true;
            }

            if (nickSaved || pwdSaved) {
                bannerTextEl.textContent = pwdSaved
                    ? 'Зміни збережено. Новий пароль діє з наступного входу.'
                    : 'Зміни ніка збережено.';
                bannerEl.hidden = false;
                if (cancelBtn) cancelBtn.textContent = 'Закрити';
                showToast('Налаштування профілю оновлено.');
            }
        } catch (err) {
            const msg = String(err.message || '');
            if (isPwdAttempted && (err.status === 403 || /поточн|current|password|парол/i.test(msg))) {
                currentPwdInput.classList.add('is-invalid');
                currentPwdErr.textContent = err.status === 403
                    ? '✕ Неправильний поточний пароль'
                    : `✕ ${msg}`;
                currentPwdErr.hidden = false;
            } else if (isNickChanged && !nickSaved) {
                nickInput.classList.add('is-invalid');
                nickErr.textContent = `✕ ${msg || 'Не вдалося оновити нік'}`;
                nickErr.hidden = false;
            } else {
                newPwdInput.classList.add('is-invalid');
                newPwdErr.textContent = `✕ ${msg || 'Помилка збереження'}`;
                newPwdErr.hidden = false;
            }
        } finally {
            saveBtn.disabled = false;
            saveBtn.textContent = 'Зберегти зміни';
        }
    }

    function syncAuthModeUI(mode) {
        const normalizedMode = mode === 'register' ? 'register' : 'login';
        state.authMode = normalizedMode;
        const isRegister = normalizedMode === 'register';

        const title = document.getElementById('authModalTitle');
        const nameGroup = document.getElementById('authNameGroup');
        const submitBtn = document.getElementById('authSubmitBtn');
        const switchBtn = document.getElementById('authSwitchModeBtn');
        const emailInput = document.getElementById('authEmailInput');
        const emailErr = getOrCreateEmailErrorEl();
        const passwordInput = document.getElementById('authPasswordInput');
        const passwordErr = document.getElementById('authPasswordError');
        const serverErr = document.getElementById('authServerError');

        document.querySelectorAll('#authModal .auth-tab').forEach((tab) => {
            const isActive = tab.dataset.authTab === normalizedMode;
            tab.classList.toggle('active', isActive);
            tab.setAttribute('aria-selected', String(isActive));
        });

        if (title) {
            title.textContent = isRegister ? 'Створи акаунт' : 'Вхід у PCPicker';
        }
        if (nameGroup) {
            nameGroup.hidden = !isRegister;
        }
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = isRegister ? 'Створити акаунт' : 'Увійти';
        }
        if (switchBtn) {
            switchBtn.textContent = isRegister ? 'Вже є акаунт? Увійти' : 'Немає акаунта? Зареєструватися';
        }

        if (emailInput) emailInput.classList.remove('input-invalid');
        if (emailErr) emailErr.hidden = true;

        if (passwordInput) {
            passwordInput.setAttribute('autocomplete', isRegister ? 'new-password' : 'current-password');
            passwordInput.classList.remove('input-invalid');
        }
        if (passwordErr) {
            passwordErr.textContent = isRegister
                ? 'Мінімум 8 символів, хоча б 1 літера та 1 цифра'
                : 'Мінімум 8 символів';
            passwordErr.hidden = true;
        }
        if (serverErr) {
            serverErr.hidden = true;
        }
    }

    function openAuthModal(mode = 'login') {
        const modal = document.getElementById('authModal');
        if (!modal) return;

        setupPasswordVisibilityToggle();
        resetPasswordVisibility();
        syncAuthModeUI(mode);

        modal.hidden = false;
        document.body.style.overflow = 'hidden';
    }

    function closeAuthModal() {
        const modal = document.getElementById('authModal');
        if (modal) modal.hidden = true;
        resetPasswordVisibility();
        document.body.style.overflow = '';
    }

    function validateAuthForm(email, password, isRegister) {
        const emailInput = document.getElementById('authEmailInput');
        const emailErr = getOrCreateEmailErrorEl();
        const passwordInput = document.getElementById('authPasswordInput');
        const passwordErr = document.getElementById('authPasswordError');

        let firstInvalidEl = null;

        if (!EMAIL_REGEX.test(email)) {
            emailInput?.classList.add('input-invalid');
            if (emailErr) {
                emailErr.textContent = 'Введіть коректний email (наприклад, name@gmail.com)';
                emailErr.hidden = false;
            }
            firstInvalidEl = emailInput;
        } else {
            emailInput?.classList.remove('input-invalid');
            if (emailErr) emailErr.hidden = true;
        }

        const isPasswordValid = isRegister
            ? STRONG_PASSWORD_REGEX.test(password)
            : password.length >= 8;

        if (!isPasswordValid) {
            passwordInput?.classList.add('input-invalid');
            if (passwordErr) {
                passwordErr.textContent = isRegister
                    ? 'Мінімум 8 символів, хоча б 1 літера та 1 цифра'
                    : 'Мінімум 8 символів';
                passwordErr.hidden = false;
            }
            if (!firstInvalidEl) firstInvalidEl = passwordInput;
        } else {
            passwordInput?.classList.remove('input-invalid');
            if (passwordErr) passwordErr.hidden = true;
        }

        if (firstInvalidEl) {
            firstInvalidEl.focus();
            return false;
        }
        return true;
    }

    async function handleAuthSubmit(event) {
        event.preventDefault();
        const emailInput = document.getElementById('authEmailInput');
        const passwordInput = document.getElementById('authPasswordInput');
        const nameInput = document.getElementById('authNameInput');
        const serverErr = document.getElementById('authServerError');
        const submitBtn = document.getElementById('authSubmitBtn');

        const email = emailInput.value.trim();
        const password = passwordInput.value;
        const name = nameInput.value.trim();

        const isRegister = state.authMode === 'register';
        serverErr.hidden = true;

        if (!validateAuthForm(email, password, isRegister)) {
            return;
        }

        const reqSeq = ++state.authRequestSeq;
        submitBtn.disabled = true;
        submitBtn.textContent = isRegister ? 'Реєстрація...' : 'Вхід...';

        try {
            const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
            const body = isRegister ? { email, password, name } : { email, password };

            const data = await apiFetch(endpoint, {
                method: 'POST',
                body: JSON.stringify(body)
            });

            if (reqSeq !== state.authRequestSeq) return;

            const token = data?.token || data?.accessToken || data?.jwt || data?.rawText;
            if (!token || typeof token !== 'string' || token.split('.').length < 2) {
                throw new Error('Сервер не повернув токен авторизації');
            }

            const userPayload = data?.user && typeof data.user === 'object' ? data.user : data;
            saveSession(
                token,
                {
                    id: userPayload?.id ?? null,
                    email: userPayload?.email || email,
                    name: userPayload?.name || (isRegister ? name : '')
                },
                isRegister ? name : ''
            );

            await fetchCurrentUser();
            await fetchSavedBuilds();

            closeAuthModal();
            showToast(isRegister ? 'Акаунт створено!' : 'Вітаємо з поверненням!');

            if (state.pendingSavePayload) {
                const payload = state.pendingSavePayload;
                const btn = state.pendingSaveButton;
                state.pendingSavePayload = null;
                state.pendingSaveButton = null;
                await saveBuildFromMainCard(payload, btn);
            }
        } catch (err) {
            if (reqSeq !== state.authRequestSeq) return;
            serverErr.textContent = err.message;
            serverErr.hidden = false;
        } finally {
            if (reqSeq === state.authRequestSeq) {
                submitBtn.disabled = false;
                submitBtn.textContent = isRegister ? 'Створити акаунт' : 'Увійти';
            }
        }
    }

    async function fetchCurrentUser() {
        if (!state.token) return;
        try {
            const me = await apiFetch('/api/auth/me');
            if (me && !me.rawText) {
                saveSession(state.token, me, state.user?.name);
            }
        } catch (err) {
            console.warn('Не вдалося отримати профіль:', err.message);
        }
    }

    async function fetchSavedBuilds() {
        if (!state.token) return [];
        try {
            const list = await apiFetch('/api/profile/builds');
            state.savedBuilds = Array.isArray(list) ? list : [];

            const validIds = new Set(state.savedBuilds.map((b) => getBuildId(b)));
            for (const id of Array.from(state.selectedCompareIds)) {
                if (!validIds.has(id)) state.selectedCompareIds.delete(id);
            }
            if (state.selectedCompareIds.size < 2) {
                state.isCompareViewOpen = false;
            }

            renderHeaderProfile();
            renderSavedBuildsGrid();
            return state.savedBuilds;
        } catch (err) {
            console.warn('Помилка завантаження збірок:', err.message);
            renderSavedBuildsGrid();
            showToast(`Не вдалося завантажити збірки: ${err.message}`);
            return [];
        }
    }

    function ensureMyBuildsViewSection() {
        let view = document.getElementById('myBuildsView');
        if (view) return view;

        const host = document.getElementById('mainContent') || document.querySelector('main') || document.body;
        view = document.createElement('section');
        view.id = 'myBuildsView';
        view.className = 'my-builds-section container';
        view.hidden = true;
        view.innerHTML = `
            <div class="my-builds-header">
                <div>
                    <h1 class="my-builds-title">Мої збірки</h1>
                    <p class="my-builds-subtitle">Збережені конфігурації ПК та відстеження змін цін</p>
                </div>
                <div class="my-builds-header-actions">
                    <button type="button" class="btn-back-to-builder" id="closeMyBuildsBtn">← Назад до підбору</button>
                </div>
            </div>

            <div class="my-builds-filters" id="myBuildsFilterBar">
                <button type="button" class="filter-pill filter-chip active" data-filter="ALL">Усі</button>
                <button type="button" class="filter-pill filter-chip" data-filter="GAMING">Ігри</button>
                <button type="button" class="filter-pill filter-chip" data-filter="WORK">Монтаж і 3D</button>
                <button type="button" class="filter-pill filter-chip" data-filter="OFFICE">Офіс і навчання</button>
                <button type="button" class="filter-pill filter-chip" data-filter="UNIVERSAL">Універсальний</button>
            </div>

            <div class="my-builds-grid" id="savedBuildsGrid"></div>

            <div class="my-builds-empty" id="savedBuildsEmpty" hidden>
                <p>У вас поки немає збережених збірок у цій категорії.</p>
                <button type="button" class="btn-back-to-builder" id="emptyGoPickerBtn" style="margin-top: 12px;">Підібрати ПК</button>
            </div>
        `;
        host.appendChild(view);
        return view;
    }

    /* === Вибір та порівняння 2–3 збережених збірок === */
    function ensureCompareElements() {
        const view = ensureMyBuildsViewSection();
        const grid = document.getElementById('savedBuildsGrid');
        if (!view || !grid) return {};

        let hintBar = document.getElementById('savedCompareHintBar');
        if (!hintBar) {
            hintBar = document.createElement('div');
            hintBar.id = 'savedCompareHintBar';
            hintBar.className = 'pcp-compare-hint-bar';
            hintBar.textContent = 'Оберіть 2 або 3 збірки за допомогою прапорців на картках, щоб порівняти їх за ціною, запасом БЖ та комплектуючими.';
            grid.insertAdjacentElement('afterend', hintBar);
        }

        let floatingBar = document.getElementById('savedCompareFloatingBar');
        if (!floatingBar) {
            floatingBar = document.createElement('div');
            floatingBar.id = 'savedCompareFloatingBar';
            floatingBar.className = 'pcp-compare-floating-bar';
            floatingBar.hidden = true;
            floatingBar.innerHTML = `
                <div class="pcp-compare-floating-bar__left">
                    <span id="savedCompareCountText">Обрано 0 з 3</span>
                    <button type="button" id="savedCompareClearBtn" class="pcp-compare-clear-btn">Очистити</button>
                </div>
                <button type="button" id="savedCompareGoBtn" class="pcp-compare-go-btn" disabled>Порівняти →</button>
            `;
            hintBar.insertAdjacentElement('afterend', floatingBar);

            document.getElementById('savedCompareClearBtn')?.addEventListener('click', () => {
                state.selectedCompareIds.clear();
                state.isCompareViewOpen = false;
                renderSavedBuildsGrid();
            });

            document.getElementById('savedCompareGoBtn')?.addEventListener('click', () => {
                if (state.selectedCompareIds.size < 2) {
                    showToast('Оберіть принаймні 2 збірки для порівняння.');
                    return;
                }
                state.isCompareViewOpen = true;
                renderSavedBuildsGrid();
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });
        }

        let compareView = document.getElementById('savedBuildsCompareView');
        if (!compareView) {
            compareView = document.createElement('section');
            compareView.id = 'savedBuildsCompareView';
            compareView.className = 'pcp-saved-compare-view';
            compareView.hidden = true;
            floatingBar.insertAdjacentElement('afterend', compareView);

            compareView.addEventListener('click', (e) => {
                if (e.target.closest('#backFromSavedCompareBtn')) {
                    state.isCompareViewOpen = false;
                    renderSavedBuildsGrid();
                    return;
                }
                const openBtn = e.target.closest('[data-compare-open-id]');
                if (openBtn) {
                    openSavedBuildInMain(openBtn.dataset.compareOpenId);
                }
            });
        }

        return { hintBar, floatingBar, compareView };
    }

    function updateCompareFloatingBar(totalFilteredCount) {
        const { hintBar, floatingBar } = ensureCompareElements();
        if (!hintBar || !floatingBar) return;

        const selectedCount = state.selectedCompareIds.size;

        if (state.isCompareViewOpen || totalFilteredCount < 2) {
            hintBar.hidden = true;
            floatingBar.hidden = true;
            return;
        }

        if (selectedCount === 0) {
            hintBar.hidden = false;
            floatingBar.hidden = true;
            return;
        }

        hintBar.hidden = true;
        floatingBar.hidden = false;

        const countText = document.getElementById('savedCompareCountText');
        const goBtn = document.getElementById('savedCompareGoBtn');

        if (countText) {
            countText.textContent = selectedCount === 1
                ? 'Обрано 1 з 3 (оберіть ще хоча б 1)'
                : `Обрано ${selectedCount} з ${MAX_COMPARE_BUILDS}`;
        }
        if (goBtn) {
            goBtn.disabled = selectedCount < 2;
            goBtn.textContent = selectedCount >= 2
                ? `Порівняти (${selectedCount}) →`
                : 'Порівняти →';
        }
    }

    function toggleBuildCompareSelection(buildId) {
        const id = String(buildId);
        if (state.selectedCompareIds.has(id)) {
            state.selectedCompareIds.delete(id);
            if (state.selectedCompareIds.size < 2) {
                state.isCompareViewOpen = false;
            }
        } else {
            if (state.selectedCompareIds.size >= MAX_COMPARE_BUILDS) {
                showToast(`Можна обрати максимум ${MAX_COMPARE_BUILDS} збірки для порівняння.`);
                return;
            }
            state.selectedCompareIds.add(id);
        }
        renderSavedBuildsGrid();
    }

    function analyzeBuildMetrics(build) {
        const items = Array.isArray(build?.items) ? build.items : [];
        const byCat = {};
        let totalTdp = Number(build?.estimatedTdpWatts || 0);
        const hasBackendTdp = totalTdp > 0;
        if (!hasBackendTdp) totalTdp = 50;
        let psuWatts = 0;

        items.forEach((item) => {
            const rawCat = String(item.category || '').toUpperCase();
            const cat = rawCat === 'SSD' ? 'STORAGE' : rawCat;
            byCat[cat] = item;

            const name = getItemName(item);
            const explicitPsu = Number(item.psuWattage ?? 0);
            const explicitWatts = Number(item.tdpWatts ?? item.wattage ?? item.tdp ?? item.powerWattage ?? 0);

            if (cat === 'PSU') {
                if (explicitPsu > 0) {
                    psuWatts = explicitPsu;
                } else if (explicitWatts > 0) {
                    psuWatts = explicitWatts;
                } else {
                    const m = name.match(/(\d{3,4})\s*(?:W|Вт|вт)/i);
                    psuWatts = m ? Number(m[1]) : 600;
                }
            } else if (!hasBackendTdp) {
                if (explicitWatts > 0) {
                    totalTdp += explicitWatts;
                } else if (cat === 'CPU') {
                    totalTdp += /i9|Ryzen 9/i.test(name) ? 150 : (/i7|Ryzen 7/i.test(name) ? 105 : 65);
                } else if (cat === 'GPU') {
                    totalTdp += /4090|5090/i.test(name) ? 450
                        : (/4080|5080|7900/i.test(name) ? 320
                            : (/4070|5070|7800|7700/i.test(name) ? 220
                                : (/4060|3060|7600|6600/i.test(name) ? 140 : 120)));
                }
            }
        });

        const loadPct = psuWatts > 0 ? Math.round((totalTdp / psuWatts) * 100) : 0;
        let psuStatus = 'ok';
        let psuLabel = psuWatts > 0 ? `${totalTdp} / ${psuWatts} Вт (${loadPct}%)` : `~${totalTdp} Вт`;

        if (psuWatts > 0 && loadPct > 85) {
            psuStatus = 'danger';
            psuLabel += ' • Перевантаження';
        } else if (psuWatts > 0 && loadPct > 70) {
            psuStatus = 'warn';
            psuLabel += ' • Малий запас';
        } else if (psuWatts > 0) {
            psuLabel += ' • Оптимально';
        }

        return { byCat, totalTdp, psuWatts, loadPct, psuStatus, psuLabel };
    }

    function renderSavedBuildsCompareTable() {
        const { compareView } = ensureCompareElements();
        const grid = document.getElementById('savedBuildsGrid');
        const emptyState = document.getElementById('savedBuildsEmpty');
        const filterBar = document.getElementById('myBuildsFilterBar');
        if (!compareView) return;

        const selectedBuilds = state.savedBuilds.filter((b) =>
            state.selectedCompareIds.has(getBuildId(b))
        );

        if (selectedBuilds.length < 2) {
            state.isCompareViewOpen = false;
            compareView.hidden = true;
            if (filterBar) filterBar.hidden = false;
            renderSavedBuildsGrid();
            return;
        }

        if (grid) grid.hidden = true;
        if (emptyState) emptyState.hidden = true;
        if (filterBar) filterBar.hidden = true;
        compareView.hidden = false;

        const prices = selectedBuilds.map((b) => getBuildCurrentPrice(b));
        const minPrice = Math.min(...prices);
        const metricsList = selectedBuilds.map((b) => analyzeBuildMetrics(b));

        const headerColsHtml = selectedBuilds.map((build) => {
            const scenarioKey = String(build.scenario || 'UNIVERSAL').toUpperCase();
            const scenarioName = SCENARIO_LABELS[scenarioKey] || build.scenario || 'Універсальний';
            const tagClass = SCENARIO_TAG_CLASS[scenarioKey] || 'tag--value';
            const dateText = formatSavedDate(build.createdAt);

            return `
                <th>
                    <span class="tag ${tagClass}">${escapeHtml(scenarioName)}</span>
                    <div class="pcp-saved-cmp-col-title">${escapeHtml(build.title || 'Моя збірка')}</div>
                    ${dateText ? `<div class="pcp-saved-cmp-col-date">${escapeHtml(dateText)}</div>` : ''}
                </th>
            `;
        }).join('');

        const priceColsHtml = selectedBuilds.map((build) => {
            const price = getBuildCurrentPrice(build);
            const diff = price - minPrice;
            const pctDiff = minPrice > 0 ? Math.round((diff / minPrice) * 100) : 0;
            const isCheapest = diff === 0;

            return `
                <td>
                    <div class="pcp-saved-cmp-price ${isCheapest ? 'is-best' : ''}">${formatUah(price)}</div>
                    ${isCheapest
                ? `<span class="pcp-saved-cmp-delta pcp-saved-cmp-delta--best">✓ Найдешевша</span>`
                : `<span class="pcp-saved-cmp-delta pcp-saved-cmp-delta--diff">+${formatUah(diff)} (+${pctDiff}%)</span>`
            }
                </td>
            `;
        }).join('');

        const psuColsHtml = metricsList.map((m) => {
            const pillClass = m.psuStatus === 'danger'
                ? 'pcp-saved-cmp-pill--danger'
                : (m.psuStatus === 'warn' ? 'pcp-saved-cmp-pill--warn' : 'pcp-saved-cmp-pill--ok');
            return `
                <td>
                    <span class="pcp-saved-cmp-pill ${pillClass}">${escapeHtml(m.psuLabel)}</span>
                </td>
            `;
        }).join('');

        const partCategories = [
            { key: 'CPU', label: 'Процесор' },
            { key: 'GPU', label: 'Відеокарта' },
            { key: 'RAM', label: "Оперативна пам'ять" },
            { key: 'STORAGE', label: 'Накопичувач' },
            { key: 'MOTHERBOARD', label: 'Материнська плата' },
            { key: 'PSU', label: 'Блок живлення' },
            { key: 'CASE', label: 'Корпус' }
        ];

        const partRowsHtml = partCategories.map(({ key, label }) => {
            const names = metricsList.map((m) => (m.byCat[key] ? getItemName(m.byCat[key]) : '—'));
            const uniqueNames = new Set(names.filter((n) => n !== '—'));
            const hasDiff = uniqueNames.size > 1;

            const cells = metricsList.map((m) => {
                const item = m.byCat[key];
                if (!item) return `<td>—</td>`;
                const itemPrice = getItemCurrentPrice(item);
                return `
                    <td>
                        <div class="pcp-saved-cmp-part ${hasDiff ? 'is-diff' : ''}">${escapeHtml(getItemName(item))}</div>
                        ${itemPrice > 0 ? `<span class="pcp-saved-cmp-part-price">${formatUah(itemPrice)}</span>` : ''}
                    </td>
                `;
            }).join('');

            return `
                <tr>
                    <td>${escapeHtml(label)}</td>
                    ${cells}
                </tr>
            `;
        }).join('');

        const actionColsHtml = selectedBuilds.map((build) => {
            const id = getBuildId(build);
            return `
                <td>
                    <button type="button" class="pcp-saved-cmp-open-btn" data-compare-open-id="${escapeHtml(id)}">
                        Відкрити збірку
                    </button>
                </td>
            `;
        }).join('');

        compareView.innerHTML = `
            <div class="pcp-saved-compare-header">
                <button type="button" id="backFromSavedCompareBtn" class="pcp-saved-compare-back">
                    ← Назад до списку збірок
                </button>
                <h2 class="pcp-saved-compare-title">Порівняння збірок (${selectedBuilds.length})</h2>
            </div>

            <div class="pcp-saved-compare-scroll">
                <table class="pcp-saved-cmp-table">
                    <thead>
                        <tr>
                            <th>Параметр</th>
                            ${headerColsHtml}
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Загальна вартість</td>
                            ${priceColsHtml}
                        </tr>
                        <tr>
                            <td>Споживання / БЖ</td>
                            ${psuColsHtml}
                        </tr>
                        ${partRowsHtml}
                        <tr>
                            <td>Дія</td>
                            ${actionColsHtml}
                        </tr>
                    </tbody>
                </table>
            </div>
        `;
    }

    function renderSavedBuildsGrid() {
        ensureMyBuildsViewSection();
        const grid = document.getElementById('savedBuildsGrid');
        const emptyState = document.getElementById('savedBuildsEmpty');
        const filterBar = document.getElementById('myBuildsFilterBar');
        if (!grid || !emptyState) return;

        const { compareView } = ensureCompareElements();

        if (state.isCompareViewOpen && state.selectedCompareIds.size >= 2) {
            updateCompareFloatingBar(state.savedBuilds.length);
            renderSavedBuildsCompareTable();
            return;
        }

        if (compareView) compareView.hidden = true;
        if (filterBar) filterBar.hidden = false;
        grid.hidden = false;

        const filtered = state.activeFilter === 'ALL'
            ? state.savedBuilds
            : state.savedBuilds.filter((b) => String(b.scenario || '').toUpperCase() === state.activeFilter);

        if (filtered.length === 0) {
            grid.innerHTML = '';
            emptyState.hidden = false;
            updateCompareFloatingBar(0);
            return;
        }

        emptyState.hidden = true;
        grid.innerHTML = filtered.map((build) => {
            const id = getBuildId(build);
            const isSelected = state.selectedCompareIds.has(id);
            const scenarioKey = String(build.scenario || 'UNIVERSAL').toUpperCase();
            const scenarioName = SCENARIO_LABELS[scenarioKey] || build.scenario || 'Універсальний';
            const tagClass = SCENARIO_TAG_CLASS[scenarioKey] || 'tag--value';
            const title = build.title || 'Моя збірка';
            const dateText = formatSavedDate(build.createdAt);
            const items = Array.isArray(build.items) ? build.items : [];

            const currentPrice = getBuildCurrentPrice(build);
            const savedPrice = getBuildSavedPrice(build);
            const priceDiff = getBuildPriceDiff(build);
            const isCheaper = priceDiff < 0;

            let priceHtml = `<div class="saved-card-price">${formatUah(currentPrice)}</div>`;
            if (priceDiff !== 0) {
                const badgeCls = isCheaper ? 'cheaper' : 'expensive';
                const badgeSign = isCheaper ? '−' : '+';
                priceHtml = `
                    <div class="saved-price-row">
                        <span class="saved-current-price">${formatUah(currentPrice)}</span>
                        <span class="saved-old-price">${formatUah(savedPrice)}</span>
                        <span class="price-delta-badge ${badgeCls}">${badgeSign}${formatUah(Math.abs(priceDiff))}</span>
                    </div>
                `;
            }

            const partsHtml = items.map((item) => {
                const cat = CATEGORY_LABELS[String(item.category || '').toUpperCase()] || item.category || '';
                return `
                    <div class="saved-part-row">
                        <span class="saved-part-cat">${escapeHtml(cat)}</span>
                        <span class="saved-part-name" title="${escapeHtml(getItemName(item))}">${escapeHtml(getItemName(item))}</span>
                    </div>
                `;
            }).join('');

            return `
                <article class="saved-build-card ${isSelected ? 'is-selected-for-compare' : ''} ${isCheaper ? 'is-cheaper' : ''}" data-build-id="${escapeHtml(id)}">
                    <div class="saved-card-compare-row">
                        <button
                            type="button"
                            class="saved-compare-check ${isSelected ? 'is-checked' : ''}"
                            data-action="toggle-compare"
                            data-id="${escapeHtml(id)}"
                            aria-pressed="${String(isSelected)}"
                        >
                            <span class="saved-compare-check__box">${isSelected ? '✓' : ''}</span>
                            <span>${isSelected ? 'Обрано' : 'До порівняння'}</span>
                        </button>
                        <span class="saved-card-date">${escapeHtml(dateText)}</span>
                    </div>
                    <div class="saved-card-top">
                        <span class="tag ${tagClass}">${escapeHtml(scenarioName)}</span>
                    </div>
                    <h3 class="saved-card-title">${escapeHtml(title)}</h3>
                    ${priceHtml}
                    <div class="saved-card-parts">${partsHtml}</div>
                    <div class="saved-card-actions saved-card-actions--three">
                        <button type="button" class="btn-open-saved-build" data-action="open" data-id="${escapeHtml(id)}">
                            Відкрити збірку
                        </button>
                        <button type="button" class="btn-edit-saved-build" data-action="edit" data-id="${escapeHtml(id)}">
                            Редагувати
                        </button>
                        <button type="button" class="btn-delete-saved-build" data-action="delete" data-id="${escapeHtml(id)}">
                            Видалити
                        </button>
                    </div>
                </article>
            `;
        }).join('');

        updateCompareFloatingBar(filtered.length);
    }

    function openMyBuildsView() {
        if (!state.token) {
            openAuthModal('login');
            return;
        }

        const view = ensureMyBuildsViewSection();
        const mainContent = document.getElementById('mainContent') || document.querySelector('main');

        state.isCompareViewOpen = false;

        if (mainContent) {
            if (mainContent.contains(view)) {
                state.hiddenMainSiblings = [];
                Array.from(mainContent.children).forEach((child) => {
                    if (child !== view && !child.hidden) {
                        child.hidden = true;
                        state.hiddenMainSiblings.push(child);
                    }
                });
                mainContent.hidden = false;
            } else {
                mainContent.hidden = true;
            }
        }

        view.hidden = false;
        renderSavedBuildsGrid();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        fetchSavedBuilds();
    }

    function closeMyBuildsView() {
        const view = document.getElementById('myBuildsView');
        const mainContent = document.getElementById('mainContent') || document.querySelector('main');
        state.isCompareViewOpen = false;
        if (view) view.hidden = true;

        if (mainContent) {
            if (view && mainContent.contains(view)) {
                state.hiddenMainSiblings.forEach((el) => {
                    el.hidden = false;
                });
                state.hiddenMainSiblings = [];
            } else {
                mainContent.hidden = false;
            }
        }
    }

    function openSavedBuildInMain(buildId) {
        const build = state.savedBuilds.find((b) => String(getBuildId(b)) === String(buildId));
        if (!build) return;

        const normalizedItems = (build.items || []).map((item) => ({
            ...item,
            componentName: getItemName(item),
            name: getItemName(item),
            price: getItemCurrentPrice(item)
        }));

        const normalizedBuild = {
            ...build,
            totalPrice: getBuildCurrentPrice(build),
            items: normalizedItems
        };

        closeMyBuildsView();

        if (typeof window.PCPickerRenderExternalBuilds === 'function') {
            window.PCPickerRenderExternalBuilds([normalizedBuild]);
            showToast(`Збірку «${build.title}» відкрито в конфігураторі.`);
        } else {
            showToast('Оновіть app.js для відкриття збереженої збірки.');
        }
    }

    async function deleteSavedBuild(buildId) {
        try {
            await apiFetch(`/api/profile/builds/${encodeURIComponent(buildId)}`, { method: 'DELETE' });
            state.savedBuilds = state.savedBuilds.filter((b) => String(getBuildId(b)) !== String(buildId));
            state.selectedCompareIds.delete(String(buildId));
            if (state.selectedCompareIds.size < 2) {
                state.isCompareViewOpen = false;
            }
            renderHeaderProfile();
            renderSavedBuildsGrid();
            showToast('Збірку видалено.');
        } catch (err) {
            showToast(`Помилка видалення: ${err.message}`);
        }
    }

    /* === Редагування збереженої збірки === */
    async function fetchAvailableComponents() {
        if (Array.isArray(state.availableComponents) && state.availableComponents.length > 0) {
            return state.availableComponents;
        }
        const endpoints = ['/api/profile/components', '/api/components'];
        for (const endpoint of endpoints) {
            try {
                const res = await apiFetch(endpoint);
                const list = Array.isArray(res) ? res : (Array.isArray(res?.content) ? res.content : []);
                if (list.length > 0) {
                    state.availableComponents = list;
                    return state.availableComponents;
                }
            } catch (err) {
                if (err.status !== 404 && err.status !== 405) {
                    throw err;
                }
            }
        }
        return [];
    }

    function ensureEditBuildModal() {
        injectProfileFeatureStyles();
        let backdrop = document.getElementById('editSavedBuildModal');
        if (backdrop) return backdrop;

        backdrop = document.createElement('div');
        backdrop.id = 'editSavedBuildModal';
        backdrop.className = 'pcp-modal-backdrop';
        backdrop.hidden = true;
        backdrop.innerHTML = `
            <div class="pcp-auth-modal pcp-edit-modal" role="dialog" aria-modal="true" aria-labelledby="editBuildModalTitle">
                <button type="button" class="pcp-modal-close" id="closeEditBuildModalBtn" aria-label="Закрити">✕</button>
                <h2 id="editBuildModalTitle" class="auth-modal-title">Редагувати збірку</h2>
                <form id="editSavedBuildForm" class="auth-form">
                    <div class="auth-field">
                        <label for="editBuildTitleInput">Назва збірки</label>
                        <input type="text" id="editBuildTitleInput" required maxlength="100">
                    </div>
                    <div class="auth-field">
                        <label for="editBuildScenarioSelect">Сценарій</label>
                        <select id="editBuildScenarioSelect" class="pcp-edit-select">
                            <option value="GAMING">Ігри</option>
                            <option value="WORK">Монтаж і 3D</option>
                            <option value="OFFICE">Офіс і навчання</option>
                            <option value="UNIVERSAL">Універсальний</option>
                        </select>
                    </div>
                    <div class="auth-field">
                        <label>Комплектуючі</label>
                        <div id="editBuildPartsList" class="pcp-edit-parts"></div>
                    </div>
                    <div class="pcp-edit-total-row">
                        <span>Орієнтовна сума:</span>
                        <strong id="editBuildTotalValue">0 ₴</strong>
                    </div>
                    <p id="editBuildError" class="auth-server-error" hidden></p>
                    <button type="submit" id="editBuildSubmitBtn" class="auth-submit-btn">Зберегти зміни</button>
                </form>
            </div>
        `;
        document.body.appendChild(backdrop);

        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop) closeEditBuildModal();
        });
        document.getElementById('closeEditBuildModalBtn')?.addEventListener('click', closeEditBuildModal);
        document.getElementById('editSavedBuildForm')?.addEventListener('submit', handleEditBuildSubmit);

        return backdrop;
    }

    function updateEditModalTotal() {
        const selects = document.querySelectorAll('#editBuildPartsList select');
        let total = 0;
        selects.forEach((sel) => {
            const opt = sel.options[sel.selectedIndex];
            total += Number(opt?.dataset?.price || 0);
        });
        const totalEl = document.getElementById('editBuildTotalValue');
        if (totalEl) totalEl.textContent = formatUah(total);
    }

    async function openEditBuildModal(buildId) {
        const build = state.savedBuilds.find((b) => String(getBuildId(b)) === String(buildId));
        if (!build) return;

        const modal = ensureEditBuildModal();
        state.editingBuildId = idOrStr(getBuildId(build));

        const titleInput = document.getElementById('editBuildTitleInput');
        const scenarioSelect = document.getElementById('editBuildScenarioSelect');
        const partsList = document.getElementById('editBuildPartsList');
        const errorEl = document.getElementById('editBuildError');

        titleInput.value = build.title || '';
        const scenarioUpper = String(build.scenario || 'UNIVERSAL').toUpperCase();
        scenarioSelect.value = SCENARIO_LABELS[scenarioUpper] ? scenarioUpper : 'UNIVERSAL';
        errorEl.hidden = true;
        partsList.innerHTML = `<div class="saved-part-cat">Завантаження списку комплектуючих...</div>`;

        modal.hidden = false;
        document.body.style.overflow = 'hidden';

        try {
            const components = await fetchAvailableComponents();
            const items = Array.isArray(build.items) ? build.items : [];

            partsList.innerHTML = items.map((item, idx) => {
                const cat = String(item.category || '').toUpperCase();
                const catLabel = CATEGORY_LABELS[cat] || item.category || `Компонент ${idx + 1}`;
                const sameCatComponents = components.filter((c) => {
                    const cCat = String(c.category || c.type || '').toUpperCase();
                    if (cat === 'STORAGE' || cat === 'SSD') {
                        return cCat === 'STORAGE' || cCat === 'SSD';
                    }
                    return cCat === cat;
                });

                const currentId = item.componentId ?? item.id;
                const currentPrice = getItemCurrentPrice(item);
                const options = sameCatComponents.map((c) => ({
                    id: c.id,
                    name: c.name,
                    price: Number(c.price ?? c.priceUah ?? 0)
                }));

                if (!options.some((c) => String(c.id) === String(currentId))) {
                    options.unshift({
                        id: currentId,
                        name: getItemName(item),
                        price: currentPrice
                    });
                }

                const optionsHtml = options.map((comp) => {
                    const selected = String(comp.id) === String(currentId) ? 'selected' : '';
                    return `<option value="${escapeHtml(comp.id)}" data-price="${Number(comp.price) || 0}" ${selected}>
                        ${escapeHtml(comp.name)} (${formatUah(comp.price)})
                    </option>`;
                }).join('');

                return `
                    <div>
                        <div class="saved-part-cat" style="margin-bottom: 4px;">${escapeHtml(catLabel)}</div>
                        <select class="pcp-edit-select" data-item-index="${idx}" data-category="${escapeHtml(item.category || '')}">
                            ${optionsHtml}
                        </select>
                    </div>
                `;
            }).join('');

            partsList.querySelectorAll('select').forEach((sel) => {
                sel.addEventListener('change', updateEditModalTotal);
            });
            updateEditModalTotal();
        } catch (err) {
            partsList.innerHTML = '';
            errorEl.textContent = `Не вдалося завантажити комплектуючі: ${err.message}`;
            errorEl.hidden = false;
        }
    }

    function idOrStr(val) {
        const num = Number(val);
        return !Number.isNaN(num) && String(num) === String(val) ? num : val;
    }

    function closeEditBuildModal() {
        const modal = document.getElementById('editSavedBuildModal');
        if (modal) modal.hidden = true;
        state.editingBuildId = null;
        document.body.style.overflow = '';
    }

    async function handleEditBuildSubmit(event) {
        event.preventDefault();
        if (!state.editingBuildId) return;

        const titleInput = document.getElementById('editBuildTitleInput');
        const scenarioSelect = document.getElementById('editBuildScenarioSelect');
        const submitBtn = document.getElementById('editBuildSubmitBtn');
        const errorEl = document.getElementById('editBuildError');

        const title = titleInput.value.trim();
        if (!title) {
            errorEl.textContent = 'Введіть назву збірки';
            errorEl.hidden = false;
            return;
        }

        const selects = document.querySelectorAll('#editBuildPartsList select');
        const componentIds = Array.from(selects)
            .map((sel) => idOrStr(sel.value))
            .filter((v) => v !== '' && v !== null && v !== undefined);

        errorEl.hidden = true;
        submitBtn.disabled = true;
        submitBtn.textContent = 'Збереження...';

        try {
            const payload = {
                title,
                scenario: scenarioSelect.value,
                componentIds
            };

            const updated = await apiFetch(`/api/profile/builds/${encodeURIComponent(state.editingBuildId)}`, {
                method: 'PUT',
                body: JSON.stringify(payload)
            });

            if (updated && !updated.rawText) {
                state.savedBuilds = state.savedBuilds.map((b) =>
                    String(getBuildId(b)) === String(state.editingBuildId) ? updated : b
                );
            } else {
                await fetchSavedBuilds();
            }

            renderHeaderProfile();
            renderSavedBuildsGrid();
            closeEditBuildModal();
            showToast(`Збірку «${title}» оновлено!`);
        } catch (err) {
            errorEl.textContent = err.message;
            errorEl.hidden = false;
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Зберегти зміни';
        }
    }

    function extractBuildFromCard(cardEl) {
        const title = cardEl.querySelector('.card-title, h3')?.textContent?.trim() || 'Збірка ПК';
        const rawIds = cardEl.dataset.componentIds || '';
        const componentIds = rawIds
            .split(',')
            .map((v) => v.trim())
            .filter(Boolean)
            .map((v) => (Number.isNaN(Number(v)) ? v : Number(v)));

        const scenarioSelect = document.getElementById('scenarioSelect');
        const scenarioMap = {
            gaming: 'GAMING',
            work: 'WORK',
            office: 'OFFICE',
            universal: 'UNIVERSAL'
        };
        const scenario = scenarioMap[scenarioSelect?.value] || 'UNIVERSAL';

        return { title, scenario, componentIds };
    }

    async function saveBuildFromMainCard(payload, btnEl) {
        if (!state.token) {
            state.pendingSavePayload = payload;
            state.pendingSaveButton = btnEl;
            openAuthModal('login');
            return;
        }

        if (!payload.componentIds || payload.componentIds.length === 0) {
            showToast('Спочатку підберіть збірку, щоб зберегти її.');
            return;
        }

        if (btnEl) {
            btnEl.disabled = true;
            btnEl.textContent = 'Зберігаємо...';
        }

        try {
            const saved = await apiFetch('/api/profile/builds', {
                method: 'POST',
                body: JSON.stringify(payload)
            });

            if (saved && !saved.rawText) {
                state.savedBuilds.unshift(saved);
            } else {
                await fetchSavedBuilds();
            }
            renderHeaderProfile();

            if (btnEl) {
                btnEl.classList.add('is-saved');
                btnEl.textContent = '✓ Збережено';
                btnEl.title = 'Збережено в «Мої збірки»';
            }
            showToast(`Збірку «${payload.title}» збережено!`);
        } catch (err) {
            if (btnEl) {
                btnEl.disabled = false;
                btnEl.textContent = 'Зберегти';
            }
            showToast(`Помилка: ${err.message}`);
        }
    }

    function bindEvents() {
        injectProfileFeatureStyles();

        document.addEventListener('click', (e) => {
            const triggerBtn = e.target.closest('#profileMenuTriggerBtn');
            if (triggerBtn) {
                e.stopPropagation();
                toggleProfileDropdown();
                return;
            }

            if (e.target.closest('#menuMyBuildsBtn')) {
                closeProfileDropdown();
                openMyBuildsView();
                return;
            }

            if (e.target.closest('#menuProfileSettingsBtn')) {
                closeProfileDropdown();
                openProfileSettingsModal();
                return;
            }

            if (e.target.closest('#menuLogoutBtn')) {
                closeProfileDropdown();
                clearSession();
                showToast('Ви вийшли з акаунта.');
                return;
            }

            if (!e.target.closest('#profileMenuWrap')) {
                closeProfileDropdown();
            }

            if (e.target.closest('#openAuthModalBtn')) {
                openAuthModal('login');
                return;
            }

            const tabBtn = e.target.closest('#authModal .auth-tab');
            if (tabBtn && tabBtn.dataset.authTab) {
                syncAuthModeUI(tabBtn.dataset.authTab);
                return;
            }

            if (e.target.closest('#authSwitchModeBtn')) {
                syncAuthModeUI(state.authMode === 'login' ? 'register' : 'login');
                return;
            }

            if (e.target.closest('#closeMyBuildsBtn') || e.target.closest('#emptyGoPickerBtn')) {
                closeMyBuildsView();
                return;
            }

            const chip = e.target.closest('#myBuildsFilterBar .filter-chip');
            if (chip) {
                document.querySelectorAll('#myBuildsFilterBar .filter-chip').forEach((c) => c.classList.remove('active'));
                chip.classList.add('active');
                state.activeFilter = chip.dataset.filter || 'ALL';
                state.isCompareViewOpen = false;
                renderSavedBuildsGrid();
                return;
            }

            const gridActionBtn = e.target.closest('#savedBuildsGrid button[data-action]');
            if (gridActionBtn) {
                const action = gridActionBtn.dataset.action;
                const id = gridActionBtn.dataset.id;
                if (action === 'toggle-compare') toggleBuildCompareSelection(id);
                if (action === 'open') openSavedBuildInMain(id);
                if (action === 'edit') openEditBuildModal(id);
                if (action === 'delete') {
                    if (gridActionBtn.dataset.confirmPending === 'true') {
                        clearTimeout(Number(gridActionBtn.dataset.confirmTimer));
                        gridActionBtn.disabled = true;
                        gridActionBtn.textContent = 'Видаляємо...';
                        deleteSavedBuild(id);
                    } else {
                        gridActionBtn.dataset.confirmPending = 'true';
                        gridActionBtn.classList.add('is-confirming');
                        gridActionBtn.textContent = 'Точно видалити?';

                        const timerId = setTimeout(() => {
                            if (document.body.contains(gridActionBtn)) {
                                delete gridActionBtn.dataset.confirmPending;
                                gridActionBtn.classList.remove('is-confirming');
                                gridActionBtn.textContent = 'Видалити';
                            }
                        }, 3000);
                        gridActionBtn.dataset.confirmTimer = String(timerId);
                    }
                }
                return;
            }

            const saveBtn = e.target.closest('.btn-save-build');
            if (saveBtn) {
                const card = saveBtn.closest('.build-card');
                if (card) {
                    const payload = extractBuildFromCard(card);
                    saveBuildFromMainCard(payload, saveBtn);
                }
            }
        });

        document.getElementById('closeAuthModalBtn')?.addEventListener('click', closeAuthModal);
        document.getElementById('authModal')?.addEventListener('click', (e) => {
            if (e.target.id === 'authModal') closeAuthModal();
        });

        document.getElementById('authForm')?.addEventListener('submit', handleAuthSubmit);

        document.getElementById('authEmailInput')?.addEventListener('input', (e) => {
            e.target.classList.remove('input-invalid');
            const emailErr = getOrCreateEmailErrorEl();
            if (emailErr) emailErr.hidden = true;
            const serverErr = document.getElementById('authServerError');
            if (serverErr) serverErr.hidden = true;
        });

        document.getElementById('authPasswordInput')?.addEventListener('input', (e) => {
            e.target.classList.remove('input-invalid');
            const pwdErr = document.getElementById('authPasswordError');
            if (pwdErr) pwdErr.hidden = true;
            const serverErr = document.getElementById('authServerError');
            if (serverErr) serverErr.hidden = true;
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                closeProfileDropdown();
                closeProfileSettingsModal();
                closeEditBuildModal();
                closeAuthModal();
            }
        });

        setupPasswordVisibilityToggle();
        renderHeaderProfile();
        if (state.token) {
            fetchCurrentUser();
            fetchSavedBuilds();
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bindEvents);
    } else {
        bindEvents();
    }
})();