(() => {
    if (window.__PCPickerProfileInitialized) return;
    window.__PCPickerProfileInitialized = true;

    const TOKEN_KEY = 'pcpicker_jwt';
    const USER_KEY = 'pcpicker_user';
    const BASE_URL = ((window.PCPICKER_CONFIG && window.PCPICKER_CONFIG.apiBaseUrl) || '').replace(/\/+$/, '');

    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const STRONG_PASSWORD_REGEX = /^(?=.*[A-Za-zА-Яа-яІіЇїЄєҐґ])(?=.*\d).{8,}$/;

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

    function injectEditModalStyles() {
        if (document.getElementById('pcpEditModalDynamicStyles')) return;
        const style = document.createElement('style');
        style.id = 'pcpEditModalDynamicStyles';
        style.textContent = `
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
        `;
        document.head.appendChild(style);
    }

    const state = {
        token: localStorage.getItem(TOKEN_KEY) || null,
        user: JSON.parse(localStorage.getItem(USER_KEY) || 'null'),
        authMode: 'login',
        authRequestSeq: 0,
        savedBuilds: [],
        availableComponents: null,
        activeFilter: 'ALL',
        pendingSavePayload: null,
        pendingSaveButton: null,
        editingBuildId: null
    };

    let lastProfileMenuToggleAt = 0;

    const SCENARIO_LABELS = {
        GAMING: 'Ігри',
        WORK: 'Монтаж і 3D',
        OFFICE: 'Офіс і навчання',
        UNIVERSAL: 'Універсальний'
    };

    const CATEGORY_LABELS = {
        CPU: 'Процесор',
        GPU: 'Відеокарта',
        RAM: "Пам'ять",
        STORAGE: 'Накопичувач',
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
        return build?.buildId ?? build?.id ?? '';
    }

    function getItemName(item) {
        return item?.componentName || item?.name || 'Комплектуюча';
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

    function setupPasswordVisibilityToggle() {
        const passwordInput = document.getElementById('authPasswordInput');
        if (!passwordInput || document.getElementById('togglePasswordVisibilityBtn')) return;

        const parent = passwordInput.parentElement;
        if (!parent) return;

        const wrapper = document.createElement('div');
        wrapper.className = 'pcp-password-wrap';
        parent.insertBefore(wrapper, passwordInput);
        wrapper.appendChild(passwordInput);

        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.id = 'togglePasswordVisibilityBtn';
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
        const container = document.getElementById('pcpToastContainer');
        if (!container) return;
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

            throw new Error(errorMessage);
        }

        return data !== null ? data : { rawText: text ? text.trim() : '' };
    }

    function saveSession(token, userObj, fallbackName) {
        const cleanToken = String(token || '').replace(/^Bearer\s+/i, '').trim();
        state.token = cleanToken;
        const displayName = getUserDisplayName(userObj, fallbackName);
        state.user = {
            id: userObj?.id || null,
            email: userObj?.email || '',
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
        const nameInput = document.getElementById('authNameInput');
        const emailInput = document.getElementById('authEmailInput');
        const passwordInput = document.getElementById('authPasswordInput');
        const serverErr = document.getElementById('authServerError');
        const submitBtn = document.getElementById('authSubmitBtn');

        if (!submitBtn || submitBtn.disabled) return;

        const email = emailInput.value.trim();
        const password = passwordInput.value;
        const name = nameInput.value.trim();
        const isRegister = state.authMode === 'register';

        serverErr.hidden = true;

        if (!validateAuthForm(email, password, isRegister)) {
            return;
        }

        const requestId = ++state.authRequestSeq;
        submitBtn.disabled = true;

        const wakeTimer = setTimeout(() => {
            if (submitBtn && submitBtn.disabled && state.authRequestSeq === requestId) {
                submitBtn.textContent = 'Сервер прокидається (до 30 с)...';
            }
        }, 3500);

        try {
            const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
            const body = isRegister ? { name, email, password } : { email, password };

            let data = await apiFetch(endpoint, {
                method: 'POST',
                body: JSON.stringify(body)
            });

            let token = data?.token || data?.accessToken || data?.jwt
                || (data?.rawText && data.rawText.startsWith('eyJ') ? data.rawText : null);

            if (isRegister && !token) {
                data = await apiFetch('/api/auth/login', {
                    method: 'POST',
                    body: JSON.stringify({ email, password })
                });
                token = data?.token || data?.accessToken || data?.jwt
                    || (data?.rawText && data.rawText.startsWith('eyJ') ? data.rawText : null);
            }

            if (!token) {
                throw new Error('Сервер не повернув токен авторизації');
            }

            saveSession(token, data?.user || { email, name }, name);
            closeAuthModal();
            await loadSavedBuilds();

            if (state.pendingSavePayload) {
                const payload = state.pendingSavePayload;
                const btn = state.pendingSaveButton;
                state.pendingSavePayload = null;
                state.pendingSaveButton = null;
                await saveBuildToProfile(payload, btn);
            }
        } catch (err) {
            if (state.authRequestSeq === requestId) {
                serverErr.textContent = err.message;
                serverErr.hidden = false;
            }
        } finally {
            clearTimeout(wakeTimer);
            if (state.authRequestSeq === requestId) {
                submitBtn.disabled = false;
                submitBtn.textContent = state.authMode === 'register' ? 'Створити акаунт' : 'Увійти';
            }
        }
    }

    async function saveBuildToProfile(buildPayload, buttonEl) {
        if (!state.token) {
            state.pendingSavePayload = buildPayload;
            state.pendingSaveButton = buttonEl;
            openAuthModal('login');
            return;
        }

        if (buttonEl) buttonEl.disabled = true;
        try {
            await apiFetch('/api/profile/builds', {
                method: 'POST',
                body: JSON.stringify(buildPayload)
            });

            if (buttonEl) {
                buttonEl.classList.add('is-saved');
                buttonEl.innerHTML = '✓ Збережено';
            }

            showToast('Збірку збережено. Ми покажемо, коли ціна зміниться.');
            await loadSavedBuilds();
        } catch (err) {
            showToast(err.message);
        } finally {
            if (buttonEl) buttonEl.disabled = false;
        }
    }

    async function loadSavedBuilds() {
        if (!state.token) return;
        try {
            const list = await apiFetch('/api/profile/builds');
            state.savedBuilds = Array.isArray(list) ? list : [];
            renderHeaderProfile();
            renderMyBuildsGrid();
        } catch (err) {
            console.error('Failed to load saved builds:', err);
        }
    }

    async function deleteSavedBuild(buildId) {
        if (!buildId) return;
        try {
            await apiFetch(`/api/profile/builds/${encodeURIComponent(buildId)}`, {
                method: 'DELETE'
            });
            state.savedBuilds = state.savedBuilds.filter(
                (b) => String(getBuildId(b)) !== String(buildId)
            );
            renderHeaderProfile();
            renderMyBuildsGrid();
            showToast('Збірку видалено з профілю.');
        } catch (err) {
            showToast(err.message || 'Не вдалося видалити збірку');
        }
    }

    function ensureEditModalExists() {
        injectEditModalStyles();
        let backdrop = document.getElementById('editBuildModal');
        if (backdrop) return backdrop;

        backdrop = document.createElement('div');
        backdrop.id = 'editBuildModal';
        backdrop.className = 'pcp-modal-backdrop';
        backdrop.hidden = true;
        backdrop.innerHTML = `
            <div class="pcp-auth-modal pcp-edit-modal" role="dialog" aria-modal="true" aria-labelledby="editBuildModalTitle">
                <button type="button" class="pcp-modal-close" id="closeEditBuildModalBtn" aria-label="Закрити">✕</button>
                <h2 id="editBuildModalTitle" class="auth-modal-title">Редагувати збірку</h2>
                <p class="auth-modal-subtitle">Зміни назву, сценарій або заміни комплектуючі.</p>

                <form id="editBuildForm" class="auth-form" novalidate>
                    <div class="auth-field">
                        <label for="editBuildTitleInput">НАЗВА ЗБІРКИ</label>
                        <input type="text" id="editBuildTitleInput" required>
                    </div>

                    <div class="auth-field">
                        <label for="editBuildScenarioSelect">СЦЕНАРІЙ</label>
                        <select id="editBuildScenarioSelect" class="pcp-edit-select">
                            <option value="UNIVERSAL">Універсальний</option>
                            <option value="GAMING">Ігри</option>
                            <option value="WORK">Монтаж і 3D</option>
                            <option value="OFFICE">Офіс і навчання</option>
                        </select>
                    </div>

                    <div id="editBuildPartsContainer" class="pcp-edit-parts"></div>

                    <div class="pcp-edit-total-row">
                        <span>Нова вартість збірки:</span>
                        <strong id="editBuildTotalPrice">0 ₴</strong>
                    </div>

                    <div id="editBuildError" class="auth-server-error" hidden></div>

                    <button type="submit" id="saveEditedBuildBtn" class="auth-submit-btn">Зберегти зміни</button>
                </form>
            </div>
        `;
        document.body.appendChild(backdrop);

        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop) closeEditBuildModal();
        });
        document.getElementById('closeEditBuildModalBtn')?.addEventListener('click', closeEditBuildModal);
        document.getElementById('editBuildForm')?.addEventListener('submit', handleEditBuildSubmit);

        return backdrop;
    }

    function closeEditBuildModal() {
        const modal = document.getElementById('editBuildModal');
        if (modal) modal.hidden = true;
        state.editingBuildId = null;
        document.body.style.overflow = '';
    }

    function recalculateEditModalTotal() {
        const container = document.getElementById('editBuildPartsContainer');
        const totalEl = document.getElementById('editBuildTotalPrice');
        if (!container || !totalEl) return;

        let sum = 0;
        container.querySelectorAll('select[data-edit-part-select]').forEach((sel) => {
            const opt = sel.options[sel.selectedIndex];
            sum += Number(opt?.dataset?.price || 0);
        });
        totalEl.textContent = formatUah(sum);
    }

    async function openEditBuildModal(buildId) {
        const build = state.savedBuilds.find((b) => String(getBuildId(b)) === String(buildId));
        if (!build) return;

        const modal = ensureEditModalExists();
        state.editingBuildId = getBuildId(build);

        const titleInput = document.getElementById('editBuildTitleInput');
        const scenarioSelect = document.getElementById('editBuildScenarioSelect');
        const partsContainer = document.getElementById('editBuildPartsContainer');
        const errorBox = document.getElementById('editBuildError');

        titleInput.value = build.title || '';
        scenarioSelect.value = SCENARIO_LABELS[build.scenario] ? build.scenario : 'UNIVERSAL';
        errorBox.hidden = true;
        partsContainer.innerHTML = `<div class="saved-unchanged-note">Завантаження комплектуючих...</div>`;

        modal.hidden = false;
        document.body.style.overflow = 'hidden';

        if (!state.availableComponents) {
            try {
                const comps = await apiFetch('/api/profile/components');
                state.availableComponents = Array.isArray(comps) ? comps : [];
            } catch (err) {
                state.availableComponents = [];
            }
        }

        const items = build.items || [];
        partsContainer.innerHTML = items.map((item) => {
            const cat = String(item.category || '').toUpperCase();
            const catLabel = CATEGORY_LABELS[cat] || cat;
            const currentId = String(item.componentId ?? '');

            let optionsList = state.availableComponents.filter(
                (c) => String(c.category || '').toUpperCase() === cat
            );

            if (optionsList.length === 0 && currentId) {
                optionsList = [{
                    id: item.componentId,
                    name: getItemName(item),
                    category: cat,
                    priceUah: item.currentPriceUah ?? item.savedPriceUah ?? 0
                }];
            }

            const optionsHtml = optionsList.map((opt) => {
                const selected = String(opt.id) === currentId ? 'selected' : '';
                return `<option value="${escapeHtml(opt.id)}" data-price="${Number(opt.priceUah || 0)}" ${selected}>
                    ${escapeHtml(opt.name)} — ${formatUah(opt.priceUah)}
                </option>`;
            }).join('');

            return `
                <div class="auth-field">
                    <label>${escapeHtml(catLabel)}</label>
                    <select class="pcp-edit-select" data-edit-part-select>${optionsHtml}</select>
                </div>
            `;
        }).join('');

        partsContainer.querySelectorAll('select[data-edit-part-select]').forEach((sel) => {
            sel.addEventListener('change', recalculateEditModalTotal);
        });

        recalculateEditModalTotal();
    }

    async function handleEditBuildSubmit(event) {
        event.preventDefault();
        if (!state.editingBuildId) return;

        const titleInput = document.getElementById('editBuildTitleInput');
        const scenarioSelect = document.getElementById('editBuildScenarioSelect');
        const partsContainer = document.getElementById('editBuildPartsContainer');
        const errorBox = document.getElementById('editBuildError');
        const submitBtn = document.getElementById('saveEditedBuildBtn');

        const componentIds = Array.from(
            partsContainer.querySelectorAll('select[data-edit-part-select]')
        )
            .map((sel) => Number(sel.value))
            .filter((id) => !Number.isNaN(id) && id > 0);

        errorBox.hidden = true;
        submitBtn.disabled = true;

        try {
            await apiFetch(`/api/profile/builds/${encodeURIComponent(state.editingBuildId)}`, {
                method: 'PUT',
                body: JSON.stringify({
                    title: titleInput.value.trim(),
                    scenario: scenarioSelect.value,
                    componentIds
                })
            });

            closeEditBuildModal();
            showToast('Збірку оновлено.');
            await loadSavedBuilds();
        } catch (err) {
            errorBox.textContent = err.message || 'Помилка оновлення збірки';
            errorBox.hidden = false;
        } finally {
            submitBtn.disabled = false;
        }
    }

    function openMyBuildsView() {
        const section = document.getElementById('myBuildsSection');
        if (!section) return;
        section.hidden = false;
        section.scrollIntoView({ behavior: 'smooth' });
        loadSavedBuilds();
    }

    function closeMyBuildsView() {
        const section = document.getElementById('myBuildsSection');
        if (section) section.hidden = true;
    }

    function renderMyBuildsGrid() {
        injectEditModalStyles();
        const grid = document.getElementById('myBuildsGrid');
        const cheaperSummary = document.getElementById('cheaperSummaryBadge');
        if (!grid) return;

        const cheaperList = state.savedBuilds.filter((b) => Number(b.priceDiffUah) < 0);
        const expensiveList = state.savedBuilds.filter((b) => Number(b.priceDiffUah) > 0);

        document.getElementById('countAll').textContent = state.savedBuilds.length;
        document.getElementById('countCheaper').textContent = cheaperList.length;
        document.getElementById('countExpensive').textContent = expensiveList.length;

        if (cheaperList.length > 0) {
            cheaperSummary.hidden = false;
            cheaperSummary.textContent = `🔔 ${cheaperList.length} ${cheaperList.length === 1 ? 'збірка подешевшала' : 'збірки подешевшали'}`;
        } else {
            cheaperSummary.hidden = true;
        }

        const filtered = state.savedBuilds.filter((b) => {
            const diff = Number(b.priceDiffUah) || 0;
            if (state.activeFilter === 'CHEAPER') return diff < 0;
            if (state.activeFilter === 'EXPENSIVE') return diff > 0;
            return true;
        });

        if (filtered.length === 0) {
            grid.innerHTML = `<div class="my-builds-empty">У цій категорії поки немає збережених збірок.</div>`;
            return;
        }

        grid.innerHTML = filtered.map((build) => {
            const bId = getBuildId(build);
            const diff = Number(build.priceDiffUah) || 0;
            const isCheaper = diff < 0;
            const isExpensive = diff > 0;
            const scenarioLabel = SCENARIO_LABELS[build.scenario] || build.scenario || 'Збірка ПК';

            let deltaBadgeHtml = `<span class="price-delta-badge unchanged">= Без змін</span>`;
            if (isCheaper) {
                deltaBadgeHtml = `<span class="price-delta-badge cheaper">▼ -${formatUah(Math.abs(diff))} дешевше</span>`;
            } else if (isExpensive) {
                deltaBadgeHtml = `<span class="price-delta-badge expensive">▲ +${formatUah(diff)} дорожче</span>`;
            }

            const changedItems = (build.items || []).filter((item) => Number(item.priceDiffUah) !== 0);
            const changesBlockHtml = changedItems.length > 0
                ? `
                    <div class="saved-changes-box">
                        <div class="saved-changes-heading">Що змінилось з моменту збереження</div>
                        ${changedItems.map((item) => {
                    const itemDiff = Number(item.priceDiffUah);
                    const sign = itemDiff > 0 ? '+' : '-';
                    const cls = itemDiff < 0 ? 'cheaper' : 'expensive';
                    const catTitle = CATEGORY_LABELS[item.category] || item.category;
                    return `
                                <div class="saved-change-item">
                                    <span>${escapeHtml(catTitle)} · ${escapeHtml(getItemName(item))}</span>
                                    <span class="saved-change-diff ${cls}">${sign}${formatUah(Math.abs(itemDiff))}</span>
                                </div>
                            `;
                }).join('')}
                    </div>
                `
                : `<p class="saved-unchanged-note">Ціни всіх деталей не змінились. Перевіряємо щодня.</p>`;

            return `
                <article class="saved-build-card ${isCheaper ? 'is-cheaper' : ''}">
                    <div class="saved-card-top">
                        <span class="scenario-tag">${escapeHtml(scenarioLabel)}</span>
                        <span class="saved-date">${escapeHtml(formatSavedDate(build.createdAt))}</span>
                    </div>

                    <h3 class="saved-card-title">${escapeHtml(build.title)}</h3>

                    <div>
                        <div class="saved-price-label">Зараз</div>
                        <div class="saved-price-row">
                            <span class="saved-current-price">${formatUah(build.currentTotalPriceUah)}</span>
                            ${diff !== 0 ? `<span class="saved-old-price">${formatUah(build.savedTotalPriceUah)}</span>` : ''}
                            ${deltaBadgeHtml}
                        </div>
                    </div>

                    ${changesBlockHtml}

                    <div class="saved-card-actions saved-card-actions--three">
                        <button type="button" class="btn-open-saved-build" data-open-build-id="${escapeHtml(bId)}">Відкрити</button>
                        <button type="button" class="btn-edit-saved-build" data-edit-build-id="${escapeHtml(bId)}">Редагувати</button>
                        <button type="button" class="btn-delete-saved-build" data-delete-build-id="${escapeHtml(bId)}">Видалити</button>
                    </div>
                </article>
            `;
        }).join('');

        grid.querySelectorAll('[data-delete-build-id]').forEach((btn) => {
            btn.addEventListener('click', () => deleteSavedBuild(btn.dataset.deleteBuildId));
        });

        grid.querySelectorAll('[data-edit-build-id]').forEach((btn) => {
            btn.addEventListener('click', () => openEditBuildModal(btn.dataset.editBuildId));
        });

        grid.querySelectorAll('[data-open-build-id]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const targetId = String(btn.dataset.openBuildId);
                const build = state.savedBuilds.find((b) => String(getBuildId(b)) === targetId);
                if (build && typeof window.onOpenSavedBuild === 'function') {
                    closeMyBuildsView();
                    window.onOpenSavedBuild(build);
                }
            });
        });
    }

    async function init() {
        injectEditModalStyles();
        setupPasswordVisibilityToggle();
        renderHeaderProfile();
        syncAuthModeUI(state.authMode);

        document.addEventListener('click', (e) => {
            if (e.target.closest('#openAuthModalBtn')) {
                e.preventDefault();
                openAuthModal('login');
                return;
            }

            if (e.target.closest('#profileMenuTriggerBtn')) {
                e.preventDefault();
                toggleProfileDropdown();
                return;
            }

            if (e.target.closest('#menuMyBuildsBtn')) {
                e.preventDefault();
                closeProfileDropdown();
                openMyBuildsView();
                return;
            }

            if (e.target.closest('#menuLogoutBtn')) {
                e.preventDefault();
                closeProfileDropdown();
                clearSession();
                return;
            }

            if (!e.target.closest('#profileMenuWrap')) {
                closeProfileDropdown();
            }

            const tabBtn = e.target.closest('#authModal .auth-tab');
            if (tabBtn) {
                e.preventDefault();
                state.authRequestSeq++;
                syncAuthModeUI(tabBtn.dataset.authTab);
                return;
            }

            if (e.target.closest('#authSwitchModeBtn')) {
                e.preventDefault();
                state.authRequestSeq++;
                syncAuthModeUI(state.authMode === 'login' ? 'register' : 'login');
                return;
            }

            if (e.target.closest('#closeAuthModalBtn') || e.target.id === 'authModal') {
                closeAuthModal();
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                closeProfileDropdown();
                closeAuthModal();
                closeEditBuildModal();
            }
        });

        const emailInput = document.getElementById('authEmailInput');
        const passwordInput = document.getElementById('authPasswordInput');

        emailInput?.addEventListener('input', () => {
            emailInput.classList.remove('input-invalid');
            const emailErr = getOrCreateEmailErrorEl();
            if (emailErr) emailErr.hidden = true;
            const serverErr = document.getElementById('authServerError');
            if (serverErr) serverErr.hidden = true;
        });

        passwordInput?.addEventListener('input', () => {
            passwordInput.classList.remove('input-invalid');
            const passwordErr = document.getElementById('authPasswordError');
            if (passwordErr) passwordErr.hidden = true;
            const serverErr = document.getElementById('authServerError');
            if (serverErr) serverErr.hidden = true;
        });

        document.getElementById('authForm')?.addEventListener('submit', handleAuthSubmit);
        document.getElementById('closeMyBuildsBtn')?.addEventListener('click', closeMyBuildsView);

        document.querySelectorAll('#myBuildsFilters .filter-pill').forEach((pill) => {
            pill.addEventListener('click', () => {
                state.activeFilter = pill.dataset.filter;
                document.querySelectorAll('#myBuildsFilters .filter-pill').forEach((p) => p.classList.remove('active'));
                pill.classList.add('active');
                renderMyBuildsGrid();
            });
        });

        if (state.token) {
            try {
                const me = await apiFetch('/api/auth/me');
                if (me && !me.rawText) {
                    saveSession(state.token, me, state.user?.name);
                }
            } catch (err) {
                if (!state.token) return;
            }
            await loadSavedBuilds();
        }
    }

    window.PCPickerProfile = {
        saveBuild: saveBuildToProfile,
        openMyBuilds: openMyBuildsView
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();