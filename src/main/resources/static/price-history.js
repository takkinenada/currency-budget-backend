(function () {
    'use strict';

    if (window.PriceHistoryModal) return;

    const API_BASE_URL = ((window.PCPICKER_CONFIG && window.PCPICKER_CONFIG.apiBaseUrl) || '').replace(/\/+$/, '');

    function apiUrl(path) {
        if (!path) return API_BASE_URL || '/';
        if (/^https?:\/\//i.test(path)) return path;
        const normalized = path.startsWith('/') ? path : `/${path}`;
        return `${API_BASE_URL}${normalized}`;
    }

    const MONTHS_SHORT = ['СІЧ', 'ЛЮТ', 'БЕР', 'КВІ', 'ТРА', 'ЧЕР', 'ЛИП', 'СЕР', 'ВЕР', 'ЖОВ', 'ЛИС', 'ГРУ'];
    const MONTHS_GENITIVE = [
        'січня', 'лютого', 'березня', 'квітня', 'травня', 'червня',
        'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'
    ];

    const CHART_ICON_SVG = `
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="3 17 9 11 13 15 21 7"></polyline>
            <polyline points="15 7 21 7 21 13"></polyline>
        </svg>
    `;

    const state = {
        isOpen: false,
        componentId: null,
        componentName: '',
        categoryLabel: '',
        storeName: '',
        days: 30,
        requestSeq: 0,
        abortController: null,
        cache: new Map(),
        activePoints: [],
        activeCoords: [],
        activeIndex: -1,
        maxPrice: 0
    };

    let modalEl = null;

    function escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function formatPriceUah(val) {
        const rounded = Math.round(Number(val) || 0);
        return `${rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0')}\u00A0₴`;
    }

    function formatAxisNumber(val) {
        return Math.round(Number(val) || 0)
            .toString()
            .replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0');
    }

    function parseIsoDate(dateStr) {
        const match = String(dateStr || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (!match) return null;
        return {
            year: Number(match[1]),
            month: Number(match[2]) - 1,
            day: Number(match[3])
        };
    }

    function formatShortDate(dateStr) {
        const d = parseIsoDate(dateStr);
        if (!d) return String(dateStr || '');
        const dd = String(d.day).padStart(2, '0');
        return `${dd} ${MONTHS_SHORT[d.month] || ''}`;
    }

    function formatFullDate(dateStr) {
        const d = parseIsoDate(dateStr);
        if (!d) return String(dateStr || '');
        const dd = String(d.day).padStart(2, '0');
        return `${dd} ${MONTHS_GENITIVE[d.month] || ''} ${d.year}`;
    }

    function lockScroll() {
        document.documentElement.style.overflow = 'hidden';
        document.body.style.overflow = 'hidden';
    }

    function unlockScroll() {
        const otherOpen = Array.from(document.querySelectorAll('.modal-backdrop, .pcp-modal-backdrop'))
            .some((el) => !el.hidden);
        if (!otherOpen) {
            document.documentElement.style.overflow = '';
            document.body.style.overflow = '';
        }
    }

    function ensureModal() {
        if (modalEl) return modalEl;

        modalEl = document.createElement('div');
        modalEl.id = 'priceHistoryModal';
        modalEl.className = 'ph-backdrop';
        modalEl.hidden = true;
        modalEl.innerHTML = `
            <div class="ph-modal" role="dialog" aria-modal="true" aria-labelledby="phModalTitle">
                <div class="ph-header">
                    <div>
                        <span class="ph-eyebrow">ІСТОРІЯ ЦІНИ</span>
                        <h3 class="ph-title" id="phModalTitle">Комплектуюча</h3>
                        <p class="ph-subtitle" id="phModalSubtitle">Ціна в магазинах</p>
                    </div>
                    <button type="button" class="ph-close-btn" data-ph-close aria-label="Закрити">✕</button>
                </div>

                <div class="ph-controls">
                    <div class="ph-period-switch" role="group" aria-label="Період історії цін">
                        <button type="button" class="ph-period-btn" data-ph-days="7">7 днів</button>
                        <button type="button" class="ph-period-btn is-active" data-ph-days="30">30 днів</button>
                    </div>
                    <span class="ph-period-note" id="phPeriodNote">Дані за останні 30 днів</span>
                </div>

                <div class="ph-stats-slot" id="phStatsSlot" hidden></div>
                <div id="phContent"></div>

                <div class="ph-footer">
                    <span aria-hidden="true">ⓘ</span>
                    <span>Ціни оновлюються з магазинів. Наведіть або торкніться точки на графіку, щоб побачити дату й ціну.</span>
                </div>
            </div>
        `;

        document.body.appendChild(modalEl);

        modalEl.addEventListener('click', (e) => {
            if (e.target === modalEl || e.target.closest('[data-ph-close]')) {
                close();
                return;
            }

            const periodBtn = e.target.closest('[data-ph-days]');
            if (periodBtn) {
                const nextDays = Number(periodBtn.getAttribute('data-ph-days'));
                if ((nextDays === 7 || nextDays === 30) && nextDays !== state.days) {
                    state.days = nextDays;
                    updatePeriodControls();
                    loadHistory();
                }
                return;
            }

            if (e.target.closest('[data-ph-retry]')) {
                loadHistory(true);
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && state.isOpen) {
                close();
            }
        });

        return modalEl;
    }

    function updatePeriodControls() {
        if (!modalEl) return;
        modalEl.querySelectorAll('[data-ph-days]').forEach((btn) => {
            const active = Number(btn.getAttribute('data-ph-days')) === state.days;
            btn.classList.toggle('is-active', active);
            btn.setAttribute('aria-pressed', String(active));
        });
        const noteEl = modalEl.querySelector('#phPeriodNote');
        if (noteEl) {
            noteEl.textContent = `Дані за останні ${state.days} днів`;
        }
    }

    function renderLoading() {
        const contentEl = modalEl && modalEl.querySelector('#phContent');
        if (!contentEl) return;
        contentEl.innerHTML = `
            <div class="ph-loading" aria-busy="true">
                <div class="ph-loading__title">Завантажуємо історію...</div>
                <div class="ph-loading__sub">Оновлюємо дані про ціни</div>
                <div class="ph-skeleton-cards">
                    <div class="ph-skeleton-card"></div>
                    <div class="ph-skeleton-card"></div>
                    <div class="ph-skeleton-card"></div>
                </div>
                <div class="ph-skeleton-chart"></div>
            </div>
        `;
    }

    function renderEmpty() {
        const contentEl = modalEl && modalEl.querySelector('#phContent');
        if (!contentEl) return;
        contentEl.innerHTML = `
            <div class="ph-empty">
                <div class="ph-empty__icon">${CHART_ICON_SVG}</div>
                <div class="ph-empty__title">Історія цін ще формується</div>
                <p class="ph-empty__text">Щойно з'являться перші дані з магазинів, тут відобразиться графік зміни вартості.</p>
                <span class="ph-empty__pill">
                    <span class="ph-empty__pill-dot" aria-hidden="true"></span>
                    <span>Перевірте трохи пізніше</span>
                </span>
            </div>
        `;
    }

    function renderError(message) {
        const contentEl = modalEl && modalEl.querySelector('#phContent');
        if (!contentEl) return;
        contentEl.innerHTML = `
            <div class="ph-empty">
                <div class="ph-empty__icon">${CHART_ICON_SVG}</div>
                <div class="ph-empty__title">Не вдалося завантажити історію</div>
                <p class="ph-empty__text">${escapeHtml(message || 'Сталася помилка під час запиту до сервера.')}</p>
                <button type="button" class="ph-retry-btn" data-ph-retry>Спробувати ще раз</button>
            </div>
        `;
    }

    /* Плавна монотонна кубічна крива (без «викидів» вище максимуму чи нижче мінімуму) */
    function buildSmoothPath(coords) {
        if (coords.length === 0) return '';
        if (coords.length === 1) {
            return `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`;
        }
        if (coords.length === 2) {
            return `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)} L ${coords[1].x.toFixed(2)} ${coords[1].y.toFixed(2)}`;
        }

        const n = coords.length;
        const dx = [];
        const dy = [];
        const m = [];

        for (let i = 0; i < n - 1; i++) {
            dx[i] = coords[i + 1].x - coords[i].x;
            dy[i] = coords[i + 1].y - coords[i].y;
            m[i] = dx[i] !== 0 ? dy[i] / dx[i] : 0;
        }

        const tangents = new Array(n);
        tangents[0] = m[0];
        tangents[n - 1] = m[n - 2];

        for (let i = 1; i < n - 1; i++) {
            if (m[i - 1] * m[i] <= 0) {
                tangents[i] = 0;
            } else {
                tangents[i] = (m[i - 1] + m[i]) / 2;
            }
        }

        for (let i = 0; i < n - 1; i++) {
            if (m[i] === 0) {
                tangents[i] = 0;
                tangents[i + 1] = 0;
            } else {
                const a = tangents[i] / m[i];
                const b = tangents[i + 1] / m[i];
                const h = Math.hypot(a, b);
                if (h > 3) {
                    const t = 3 / h;
                    tangents[i] = t * a * m[i];
                    tangents[i + 1] = t * b * m[i];
                }
            }
        }

        let d = `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`;
        for (let i = 0; i < n - 1; i++) {
            const p0 = coords[i];
            const p1 = coords[i + 1];
            const step = dx[i] / 3;
            const c1x = p0.x + step;
            const c1y = p0.y + tangents[i] * step;
            const c2x = p1.x - step;
            const c2y = p1.y - tangents[i + 1] * step;
            d += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`;
        }
        return d;
    }

    function renderChart(data) {
        const contentEl = modalEl && modalEl.querySelector('#phContent');
        if (!contentEl) return;

        const rawPoints = Array.isArray(data.points) ? data.points : [];
        const points = rawPoints
            .map((p) => ({
                date: String(p.date || ''),
                priceUah: Number(p.priceUah ?? p.price ?? 0)
            }))
            .filter((p) => p.date && Number.isFinite(p.priceUah) && p.priceUah > 0);

        if (points.length === 0) {
            renderEmpty();
            return;
        }

        const W = 600;
        const H = 235;
        const pad = { top: 18, right: 16, bottom: 32, left: 60 };
        const plotW = W - pad.left - pad.right;
        const plotH = H - pad.top - pad.bottom;

        const prices = points.map((p) => p.priceUah);
        const rawMin = Math.min(...prices);
        const rawMax = Math.max(...prices);
        const spread = rawMax - rawMin;

        const yPadding = spread > 0 ? Math.max(spread * 0.14, 50) : Math.max(rawMax * 0.05, 100);
        const yMin = Math.max(0, rawMin - yPadding);
        const yMax = rawMax + yPadding;
        const yRange = Math.max(1, yMax - yMin);

        const coords = points.map((p, idx) => {
            const x = points.length === 1
                ? pad.left + plotW / 2
                : pad.left + (idx / (points.length - 1)) * plotW;
            const y = pad.top + (1 - (p.priceUah - yMin) / yRange) * plotH;
            return { x, y, date: p.date, priceUah: p.priceUah };
        });

        state.activePoints = points;
        state.activeCoords = coords;
        state.maxPrice = rawMax;
        state.activeIndex = -1;

        const yTicksCount = 4;
        const yGridLines = [];
        for (let i = 0; i <= yTicksCount; i++) {
            const ratio = i / yTicksCount;
            const y = pad.top + ratio * plotH;
            const val = yMax - ratio * yRange;
            yGridLines.push(`
                <line class="ph-grid-line" x1="${pad.left}" y1="${y.toFixed(1)}" x2="${W - pad.right}" y2="${y.toFixed(1)}"></line>
                <text class="ph-axis-label" x="${pad.left - 10}" y="${(y + 4).toFixed(1)}" text-anchor="end">${formatAxisNumber(val)}</text>
            `);
        }

        const xLabelIndexes = [];
        if (points.length === 1) {
            xLabelIndexes.push(0);
        } else {
            const desiredTicks = Math.min(5, points.length);
            for (let i = 0; i < desiredTicks; i++) {
                const idx = Math.round((i / (desiredTicks - 1)) * (points.length - 1));
                if (!xLabelIndexes.includes(idx)) xLabelIndexes.push(idx);
            }
        }

        const xLabels = xLabelIndexes.map((idx, pos) => {
            const anchor = points.length === 1
                ? 'middle'
                : (pos === 0 ? 'start' : (pos === xLabelIndexes.length - 1 ? 'end' : 'middle'));
            return `
                <text class="ph-axis-label" x="${coords[idx].x.toFixed(1)}" y="${H - 8}" text-anchor="${anchor}">
                    ${escapeHtml(formatShortDate(points[idx].date))}
                </text>
            `;
        });

        const linePath = buildSmoothPath(coords);
        const baselineY = (pad.top + plotH).toFixed(2);
        const areaPath = points.length > 1
            ? `${linePath} L ${coords[coords.length - 1].x.toFixed(2)} ${baselineY} L ${coords[0].x.toFixed(2)} ${baselineY} Z`
            : '';

        const singlePointFallbackLine = points.length === 1
            ? `<line class="ph-line-path" x1="${pad.left}" y1="${coords[0].y.toFixed(2)}" x2="${W - pad.right}" y2="${coords[0].y.toFixed(2)}" stroke-dasharray="6 5"></line>`
            : '';

        const gradId = `phAreaGrad_${state.requestSeq}`;

        contentEl.innerHTML = `
            <div class="ph-chart-card">
                <div class="ph-chart-card__head">
                    <div>
                        <div class="ph-chart-card__title">Зміна вартості</div>
                        <div class="ph-chart-card__unit">Ціна, ₴</div>
                    </div>
                    <div class="ph-chart-legend">
                        <span class="ph-chart-legend__dot" aria-hidden="true"></span>
                        <span>Ціна товару</span>
                    </div>
                </div>

                <div class="ph-chart-stage" id="phChartStage">
                    <svg class="ph-svg" id="phChartSvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Графік динаміки ціни">
                        <defs>
                            <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stop-color="#B6F24A" stop-opacity="0.28"></stop>
                                <stop offset="100%" stop-color="#B6F24A" stop-opacity="0.01"></stop>
                            </linearGradient>
                        </defs>

                        ${yGridLines.join('')}
                        ${xLabels.join('')}
                        ${areaPath ? `<path d="${areaPath}" fill="url(#${gradId})"></path>` : ''}
                        ${singlePointFallbackLine}
                        ${points.length > 1 ? `<path class="ph-line-path" d="${linePath}"></path>` : ''}

                        <line class="ph-hover-guide" id="phHoverGuide" x1="0" y1="${pad.top}" x2="0" y2="${pad.top + plotH}" visibility="hidden"></line>
                        <circle class="ph-active-dot-outer" id="phDotOuter" cx="0" cy="0" r="9" visibility="hidden"></circle>
                        <circle class="ph-active-dot-inner" id="phDotInner" cx="0" cy="0" r="4.5" visibility="hidden"></circle>

                        <rect class="ph-hit-overlay" id="phHitOverlay" x="${pad.left}" y="${pad.top}" width="${plotW}" height="${plotH}"></rect>
                    </svg>

                    <div class="ph-tooltip" id="phTooltip" hidden>
                        <div class="ph-tooltip__date" id="phTooltipDate"></div>
                        <div class="ph-tooltip__price" id="phTooltipPrice"></div>
                        <div class="ph-tooltip__diff" id="phTooltipDiff"></div>
                    </div>
                </div>
            </div>
        `;

        bindChartInteraction(W, H);

        if (points.length === 1) {
            showPointAtIndex(0, W, H);
        }
    }

    function showPointAtIndex(idx, viewW, viewH) {
        const stage = modalEl && modalEl.querySelector('#phChartStage');
        const guide = modalEl && modalEl.querySelector('#phHoverGuide');
        const dotOuter = modalEl && modalEl.querySelector('#phDotOuter');
        const dotInner = modalEl && modalEl.querySelector('#phDotInner');
        const tooltip = modalEl && modalEl.querySelector('#phTooltip');
        const dateEl = modalEl && modalEl.querySelector('#phTooltipDate');
        const priceEl = modalEl && modalEl.querySelector('#phTooltipPrice');
        const diffEl = modalEl && modalEl.querySelector('#phTooltipDiff');

        const pt = state.activeCoords[idx];
        if (!pt || !stage || !guide || !dotOuter || !dotInner || !tooltip) return;

        state.activeIndex = idx;

        guide.setAttribute('x1', pt.x.toFixed(2));
        guide.setAttribute('x2', pt.x.toFixed(2));
        guide.setAttribute('visibility', 'visible');

        dotOuter.setAttribute('cx', pt.x.toFixed(2));
        dotOuter.setAttribute('cy', pt.y.toFixed(2));
        dotOuter.setAttribute('visibility', 'visible');

        dotInner.setAttribute('cx', pt.x.toFixed(2));
        dotInner.setAttribute('cy', pt.y.toFixed(2));
        dotInner.setAttribute('visibility', 'visible');

        if (dateEl) dateEl.textContent = formatFullDate(pt.date);
        if (priceEl) priceEl.textContent = formatPriceUah(pt.priceUah);

        if (diffEl) {
            if (state.maxPrice > 0 && pt.priceUah < state.maxPrice) {
                const pct = ((pt.priceUah - state.maxPrice) / state.maxPrice) * 100;
                diffEl.textContent = `${pct.toFixed(1)}% від максимуму`;
                diffEl.hidden = false;
            } else if (state.activeCoords.length > 1) {
                diffEl.textContent = 'Максимум за період';
                diffEl.hidden = false;
            } else {
                diffEl.hidden = true;
            }
        }

        tooltip.hidden = false;

        const stageRect = stage.getBoundingClientRect();
        const tipRect = tooltip.getBoundingClientRect();
        const pxX = (pt.x / viewW) * stageRect.width;
        const pxY = (pt.y / viewH) * stageRect.height;

        let left = pxX - tipRect.width / 2;
        left = Math.max(6, Math.min(stageRect.width - tipRect.width - 6, left));

        let top = pxY - tipRect.height - 14;
        if (top < 4) {
            top = Math.min(stageRect.height - tipRect.height - 4, pxY + 14);
        }

        tooltip.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
    }

    function hideTooltip() {
        if (!modalEl || state.activeCoords.length <= 1) return;
        const guide = modalEl.querySelector('#phHoverGuide');
        const dotOuter = modalEl.querySelector('#phDotOuter');
        const dotInner = modalEl.querySelector('#phDotInner');
        const tooltip = modalEl.querySelector('#phTooltip');

        if (guide) guide.setAttribute('visibility', 'hidden');
        if (dotOuter) dotOuter.setAttribute('visibility', 'hidden');
        if (dotInner) dotInner.setAttribute('visibility', 'hidden');
        if (tooltip) tooltip.hidden = true;
        state.activeIndex = -1;
    }

    function bindChartInteraction(viewW, viewH) {
        const svg = modalEl && modalEl.querySelector('#phChartSvg');
        const overlay = modalEl && modalEl.querySelector('#phHitOverlay');
        if (!svg || !overlay) return;

        function findNearestIndex(clientX) {
            const rect = svg.getBoundingClientRect();
            if (!rect.width || state.activeCoords.length === 0) return -1;
            const svgX = ((clientX - rect.left) / rect.width) * viewW;

            let bestIdx = 0;
            let bestDist = Infinity;
            for (let i = 0; i < state.activeCoords.length; i++) {
                const dist = Math.abs(state.activeCoords[i].x - svgX);
                if (dist < bestDist) {
                    bestDist = dist;
                    bestIdx = i;
                }
            }
            return bestIdx;
        }

        function handlePointer(clientX) {
            const idx = findNearestIndex(clientX);
            if (idx >= 0) {
                showPointAtIndex(idx, viewW, viewH);
            }
        }

        overlay.addEventListener('mousemove', (e) => handlePointer(e.clientX));
        overlay.addEventListener('click', (e) => handlePointer(e.clientX));
        overlay.addEventListener('mouseleave', hideTooltip);

        overlay.addEventListener('touchstart', (e) => {
            if (e.touches && e.touches[0]) {
                handlePointer(e.touches[0].clientX);
            }
        }, { passive: true });

        overlay.addEventListener('touchmove', (e) => {
            if (e.touches && e.touches[0]) {
                handlePointer(e.touches[0].clientX);
            }
        }, { passive: true });
    }

    async function loadHistory(forceRefresh) {
        const componentId = state.componentId;
        const days = state.days;
        if (componentId === null || componentId === undefined) return;

        const cacheKey = `${componentId}:${days}`;
        if (!forceRefresh && state.cache.has(cacheKey)) {
            const cached = state.cache.get(cacheKey);
            applyResponseMeta(cached);
            renderChart(cached);
            return;
        }

        if (state.abortController) {
            state.abortController.abort();
        }
        const controller = new AbortController();
        state.abortController = controller;
        const seq = ++state.requestSeq;

        renderLoading();

        try {
            const url = apiUrl(`/api/components/${encodeURIComponent(componentId)}/price-history?days=${encodeURIComponent(days)}`);
            const response = await fetch(url, { signal: controller.signal });

            if (seq !== state.requestSeq) return;

            if (response.status === 404) {
                renderError('Комплектуючу не знайдено в базі даних.');
                return;
            }
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            const data = await response.json();
            if (seq !== state.requestSeq) return;

            state.cache.set(cacheKey, data);
            applyResponseMeta(data);
            renderChart(data);
        } catch (err) {
            if (err && err.name === 'AbortError') return;
            if (seq !== state.requestSeq) return;
            console.error('Помилка завантаження історії цін:', err);
            renderError('Не вдалося отримати дані від сервера. Перевірте з’єднання.');
        }
    }

    function applyResponseMeta(data) {
        if (!modalEl || !data) return;
        const titleEl = modalEl.querySelector('#phModalTitle');
        if (titleEl && data.componentName) {
            titleEl.textContent = data.componentName;
        }
    }

    function open(options) {
        if (!options || options.componentId === null || options.componentId === undefined) return;

        ensureModal();

        state.isOpen = true;
        state.componentId = options.componentId;
        state.componentName = options.componentName || 'Комплектуюча';
        state.categoryLabel = options.categoryLabel || '';
        state.storeName = options.storeName || '';
        state.days = options.days === 7 ? 7 : 30;

        const titleEl = modalEl.querySelector('#phModalTitle');
        const subtitleEl = modalEl.querySelector('#phModalSubtitle');
        if (titleEl) titleEl.textContent = state.componentName;
        if (subtitleEl) {
            const metaParts = [state.categoryLabel, state.storeName ? `Магазин: ${state.storeName}` : 'Ціна в магазинах'].filter(Boolean);
            subtitleEl.textContent = metaParts.join(' · ');
        }

        updatePeriodControls();
        modalEl.hidden = false;
        lockScroll();
        loadHistory(false);
    }

    function close() {
        if (!modalEl) return;
        if (state.abortController) {
            state.abortController.abort();
            state.abortController = null;
        }
        state.isOpen = false;
        modalEl.hidden = true;
        unlockScroll();
    }

    /* Делегування кліку по кнопці-іконці графіка у картках збірки */
    document.addEventListener('click', (e) => {
        const trigger = e.target.closest('[data-price-history-id]');
        if (!trigger) return;

        e.preventDefault();
        e.stopPropagation();

        open({
            componentId: trigger.getAttribute('data-price-history-id'),
            componentName: trigger.getAttribute('data-price-history-name') || '',
            categoryLabel: trigger.getAttribute('data-price-history-cat') || '',
            storeName: trigger.getAttribute('data-price-history-store') || ''
        });
    });

    window.PriceHistoryModal = {
        open,
        close,
        CHART_ICON_SVG
    };
})();