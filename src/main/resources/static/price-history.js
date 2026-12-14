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

    const CURRENCY_SYMBOLS = {
        UAH: '₴',
        USD: '$',
        EUR: '€'
    };

    const FALLBACK_RATES = {
        UAH: 1,
        USD: 41.5,
        EUR: 45.0
    };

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
        pending: new Map(),
        lastData: null,
        activePoints: [],
        activeCoords: [],
        activeIndex: -1,
        maxDisplayPrice: 0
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

    function getCurrencyContext() {
        if (window.PCPickerCurrency && typeof window.PCPickerCurrency.getContext === 'function') {
            const ctx = window.PCPickerCurrency.getContext();
            if (ctx && ctx.currency) {
                return {
                    currency: ctx.currency,
                    symbol: CURRENCY_SYMBOLS[ctx.currency] || '₴',
                    rates: { ...FALLBACK_RATES, ...(ctx.rates || {}) }
                };
            }
        }
        const activeBtn = document.querySelector('.currency-btn.is-active');
        const currency = (activeBtn && activeBtn.getAttribute('data-currency')) || 'UAH';
        return {
            currency,
            symbol: CURRENCY_SYMBOLS[currency] || '₴',
            rates: { ...FALLBACK_RATES }
        };
    }

    function convertFromUah(amountUah, ctx) {
        const val = Number(amountUah);
        if (!Number.isFinite(val)) return 0;
        const c = ctx || getCurrencyContext();
        if (c.currency === 'UAH') return Math.round(val);
        const rate = Number(c.rates[c.currency]) || FALLBACK_RATES[c.currency] || 41.5;
        return Math.round(val / rate);
    }

    function formatConvertedPrice(amountUah, ctx) {
        const c = ctx || getCurrencyContext();
        const converted = convertFromUah(amountUah, c);
        return `${converted.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0')}\u00A0${c.symbol}`;
    }

    function formatDisplayNumber(val) {
        return Math.round(Number(val) || 0)
            .toString()
            .replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0');
    }

    function formatPercent(val) {
        const num = Number(val);
        if (!Number.isFinite(num) || Math.abs(num) < 0.05) return '0%';
        const fixed = Math.abs(num) >= 10 ? num.toFixed(0) : num.toFixed(1).replace('.', ',');
        return `${num > 0 ? '+' : ''}${fixed}%`;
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

    function extractValidPoints(data) {
        const rawPoints = Array.isArray(data && data.points) ? data.points : [];
        return rawPoints
            .map((p) => ({
                date: String(p.date || ''),
                priceUah: Number(p.priceUah ?? p.price ?? 0)
            }))
            .filter((p) => p.date && Number.isFinite(p.priceUah) && p.priceUah > 0);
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
                    <div class="ph-controls__right">
                        <span class="ph-trend-pill" id="phTrendPill" hidden></span>
                        <span class="ph-period-note" id="phPeriodNote">Дані за останні 30 днів</span>
                    </div>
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
                    loadHistory(false);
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

    function updateModalHeader(data) {
        if (!modalEl) return;
        const ctx = getCurrencyContext();
        const titleEl = modalEl.querySelector('#phModalTitle');
        const subtitleEl = modalEl.querySelector('#phModalSubtitle');

        const displayName = (data && data.componentName) || state.componentName || 'Комплектуюча';
        if (titleEl) titleEl.textContent = displayName;

        if (subtitleEl) {
            const metaParts = [];
            if (state.categoryLabel) metaParts.push(state.categoryLabel);
            if (state.storeName) metaParts.push(`Магазин: ${state.storeName}`);
            const currentUah = Number(data && data.currentPriceUah);
            if (Number.isFinite(currentUah) && currentUah > 0) {
                metaParts.push(`Зараз: ${formatConvertedPrice(currentUah, ctx)}`);
            } else if (metaParts.length === 0) {
                metaParts.push('Ціна в магазинах');
            }
            subtitleEl.textContent = metaParts.join(' · ');
        }
    }

    function clearStatsAndTrend() {
        if (!modalEl) return;
        const statsSlot = modalEl.querySelector('#phStatsSlot');
        const trendPill = modalEl.querySelector('#phTrendPill');
        if (statsSlot) {
            statsSlot.innerHTML = '';
            statsSlot.hidden = true;
        }
        if (trendPill) {
            trendPill.textContent = '';
            trendPill.hidden = true;
        }
    }

    function renderLoading() {
        clearStatsAndTrend();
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

    function renderEmpty(pointsCount) {
        clearStatsAndTrend();
        const contentEl = modalEl && modalEl.querySelector('#phContent');
        if (!contentEl) return;

        const hintText = pointsCount === 1
            ? 'Поки зафіксовано лише одну точку ціни. Щойно з’явиться більше оновлень із магазинів, тут відобразиться графік динаміки.'
            : 'Щойно з’являться перші дані з магазинів, тут відобразиться графік зміни вартості.';

        contentEl.innerHTML = `
            <div class="ph-empty">
                <div class="ph-empty__icon">${CHART_ICON_SVG}</div>
                <div class="ph-empty__title">Історія цін ще формується</div>
                <p class="ph-empty__text">${escapeHtml(hintText)}</p>
                <span class="ph-empty__pill">
                    <span class="ph-empty__pill-dot" aria-hidden="true"></span>
                    <span>Перевірте трохи пізніше</span>
                </span>
            </div>
        `;
    }

    function renderError(message) {
        clearStatsAndTrend();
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

    function renderSummaryStats(data, points, ctx) {
        if (!modalEl) return;
        const statsSlot = modalEl.querySelector('#phStatsSlot');
        const trendPill = modalEl.querySelector('#phTrendPill');
        if (!statsSlot) return;

        const pricesUah = points.map((p) => p.priceUah);
        const minUah = Number(data.minPrice ?? Math.min(...pricesUah));
        const maxUah = Number(data.maxPrice ?? Math.max(...pricesUah));
        const avgUah = Number(data.avgPrice ?? (pricesUah.reduce((a, b) => a + b, 0) / pricesUah.length));
        const currentUah = Number(data.currentPriceUah ?? points[points.length - 1].priceUah);
        const changePct = Number(data.changePercent ?? 0);
        const isNearLowest = Boolean(data.isNearLowest);

        if (trendPill) {
            if (changePct <= -0.05) {
                trendPill.className = 'ph-trend-pill ph-trend-pill--down';
                trendPill.textContent = `↓ ${formatPercent(changePct)}`;
            } else if (changePct >= 0.05) {
                trendPill.className = 'ph-trend-pill ph-trend-pill--up';
                trendPill.textContent = `↑ ${formatPercent(changePct)}`;
            } else {
                trendPill.className = 'ph-trend-pill ph-trend-pill--flat';
                trendPill.textContent = '0% за період';
            }
            trendPill.hidden = false;
        }

        const minDeltaPct = avgUah > 0 ? ((minUah - avgUah) / avgUah) * 100 : 0;
        const maxDeltaPct = avgUah > 0 ? ((maxUah - avgUah) / avgUah) * 100 : 0;

        const minMetaText = isNearLowest
            ? '✓ Вигідна ціна зараз'
            : `${formatPercent(minDeltaPct)} до середньої`;
        const minMetaClass = isNearLowest ? 'is-good' : (minDeltaPct < -0.5 ? 'is-good' : '');

        const maxMetaText = maxUah > 0 && currentUah < maxUah
            ? `${formatPercent(maxDeltaPct)} до середньої`
            : 'Пік за період';

        let changeMetaText = 'Без змін за період';
        let changeMetaClass = '';
        if (changePct <= -0.05) {
            changeMetaText = `↓ ${formatPercent(changePct)} за ${state.days} дн.`;
            changeMetaClass = 'is-good';
        } else if (changePct >= 0.05) {
            changeMetaText = `↑ ${formatPercent(changePct)} за ${state.days} дн.`;
            changeMetaClass = 'is-warn';
        }

        statsSlot.innerHTML = `
            <div class="ph-stats-grid">
                <div class="ph-stat-card ${isNearLowest ? 'ph-stat-card--highlight' : ''}">
                    <span class="ph-stat-card__label">Мінімум</span>
                    <span class="ph-stat-card__value">${escapeHtml(formatConvertedPrice(minUah, ctx))}</span>
                    <span class="ph-stat-card__meta ${minMetaClass}">${escapeHtml(minMetaText)}</span>
                </div>
                <div class="ph-stat-card">
                    <span class="ph-stat-card__label">Максимум</span>
                    <span class="ph-stat-card__value">${escapeHtml(formatConvertedPrice(maxUah, ctx))}</span>
                    <span class="ph-stat-card__meta">${escapeHtml(maxMetaText)}</span>
                </div>
                <div class="ph-stat-card">
                    <span class="ph-stat-card__label">Середня</span>
                    <span class="ph-stat-card__value">${escapeHtml(formatConvertedPrice(avgUah, ctx))}</span>
                    <span class="ph-stat-card__meta ${changeMetaClass}">${escapeHtml(changeMetaText)}</span>
                </div>
            </div>
        `;
        statsSlot.hidden = false;
    }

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
            tangents[i] = (m[i - 1] * m[i] <= 0) ? 0 : (m[i - 1] + m[i]) / 2;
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

    function renderHistoryView(data) {
        if (!modalEl || !data) return;

        const ctx = getCurrencyContext();
        updateModalHeader(data);

        const points = extractValidPoints(data);

        /* Недостатньо даних для побудови графіка (0 або 1 точка) */
        if (points.length < 2) {
            renderEmpty(points.length);
            return;
        }

        renderSummaryStats(data, points, ctx);

        const contentEl = modalEl.querySelector('#phContent');
        if (!contentEl) return;

        const convertedPoints = points.map((p) => ({
            date: p.date,
            priceUah: p.priceUah,
            displayPrice: convertFromUah(p.priceUah, ctx)
        }));

        const W = 600;
        const H = 235;
        const pad = { top: 18, right: 16, bottom: 32, left: 60 };
        const plotW = W - pad.left - pad.right;
        const plotH = H - pad.top - pad.bottom;

        const values = convertedPoints.map((p) => p.displayPrice);
        const rawMin = Math.min(...values);
        const rawMax = Math.max(...values);
        const spread = rawMax - rawMin;

        const minPad = ctx.currency === 'UAH' ? 50 : 2;
        const flatPad = ctx.currency === 'UAH' ? 100 : 5;
        const yPadding = spread > 0 ? Math.max(spread * 0.14, minPad) : Math.max(rawMax * 0.05, flatPad);
        const yMin = Math.max(0, rawMin - yPadding);
        const yMax = rawMax + yPadding;
        const yRange = Math.max(1, yMax - yMin);

        const coords = convertedPoints.map((p, idx) => {
            const x = pad.left + (idx / (convertedPoints.length - 1)) * plotW;
            const y = pad.top + (1 - (p.displayPrice - yMin) / yRange) * plotH;
            return { x, y, date: p.date, priceUah: p.priceUah, displayPrice: p.displayPrice };
        });

        state.activePoints = convertedPoints;
        state.activeCoords = coords;
        state.maxDisplayPrice = rawMax;
        state.activeIndex = -1;

        const yTicksCount = 4;
        const yGridLines = [];
        for (let i = 0; i <= yTicksCount; i++) {
            const ratio = i / yTicksCount;
            const y = pad.top + ratio * plotH;
            const val = yMax - ratio * yRange;
            yGridLines.push(`
                <line class="ph-grid-line" x1="${pad.left}" y1="${y.toFixed(1)}" x2="${W - pad.right}" y2="${y.toFixed(1)}"></line>
                <text class="ph-axis-label" x="${pad.left - 10}" y="${(y + 4).toFixed(1)}" text-anchor="end">${formatDisplayNumber(val)}</text>
            `);
        }

        const xLabelIndexes = [];
        const desiredTicks = Math.min(5, convertedPoints.length);
        for (let i = 0; i < desiredTicks; i++) {
            const idx = Math.round((i / (desiredTicks - 1)) * (convertedPoints.length - 1));
            if (!xLabelIndexes.includes(idx)) xLabelIndexes.push(idx);
        }

        const xLabels = xLabelIndexes.map((idx, pos) => {
            const anchor = pos === 0 ? 'start' : (pos === xLabelIndexes.length - 1 ? 'end' : 'middle');
            return `
                <text class="ph-axis-label" x="${coords[idx].x.toFixed(1)}" y="${H - 8}" text-anchor="${anchor}">
                    ${escapeHtml(formatShortDate(convertedPoints[idx].date))}
                </text>
            `;
        });

        const linePath = buildSmoothPath(coords);
        const baselineY = (pad.top + plotH).toFixed(2);
        const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(2)} ${baselineY} L ${coords[0].x.toFixed(2)} ${baselineY} Z`;
        const gradId = `phAreaGrad_${++state.requestSeq}`;

        contentEl.innerHTML = `
            <div class="ph-chart-card">
                <div class="ph-chart-card__head">
                    <div>
                        <div class="ph-chart-card__title">Зміна вартості</div>
                        <div class="ph-chart-card__unit">Ціна, ${escapeHtml(ctx.symbol)}</div>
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
                        <path d="${areaPath}" fill="url(#${gradId})"></path>
                        <path class="ph-line-path" d="${linePath}"></path>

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

        bindChartInteraction(W, H, ctx);
    }

    function showPointAtIndex(idx, viewW, viewH, ctx) {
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
        if (priceEl) priceEl.textContent = `${formatDisplayNumber(pt.displayPrice)}\u00A0${ctx.symbol}`;

        if (diffEl) {
            if (state.maxDisplayPrice > 0 && pt.displayPrice < state.maxDisplayPrice) {
                const pct = ((pt.displayPrice - state.maxDisplayPrice) / state.maxDisplayPrice) * 100;
                diffEl.textContent = `${pct.toFixed(1).replace('.', ',')}% від максимуму`;
                diffEl.hidden = false;
            } else {
                diffEl.textContent = 'Максимум за період';
                diffEl.hidden = false;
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
        if (!modalEl) return;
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

    function bindChartInteraction(viewW, viewH, ctx) {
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
                showPointAtIndex(idx, viewW, viewH, ctx);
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

    async function fetchHistoryData(componentId, days, options) {
        const forceRefresh = Boolean(options && options.forceRefresh);
        const signal = options && options.signal;
        const cacheKey = `${componentId}:${days}`;

        if (!forceRefresh && state.cache.has(cacheKey)) {
            return state.cache.get(cacheKey);
        }

        if (!forceRefresh && !signal && state.pending.has(cacheKey)) {
            return state.pending.get(cacheKey);
        }

        const url = apiUrl(`/api/components/${encodeURIComponent(componentId)}/price-history?days=${encodeURIComponent(days)}`);
        const reqPromise = fetch(url, signal ? { signal } : undefined)
            .then(async (response) => {
                if (response.status === 404) {
                    const err = new Error('NOT_FOUND');
                    err.status = 404;
                    throw err;
                }
                if (!response.ok) {
                    const err = new Error(`HTTP ${response.status}`);
                    err.status = response.status;
                    throw err;
                }
                const data = await response.json();
                state.cache.set(cacheKey, data);
                return data;
            })
            .finally(() => {
                state.pending.delete(cacheKey);
            });

        if (!signal) {
            state.pending.set(cacheKey, reqPromise);
        }

        return reqPromise;
    }

    async function loadHistory(forceRefresh) {
        const componentId = state.componentId;
        const days = state.days;
        if (componentId === null || componentId === undefined) return;

        const cacheKey = `${componentId}:${days}`;
        if (!forceRefresh && state.cache.has(cacheKey)) {
            const cached = state.cache.get(cacheKey);
            state.lastData = cached;
            renderHistoryView(cached);
            return;
        }

        if (state.abortController) {
            state.abortController.abort();
        }
        const controller = new AbortController();
        state.abortController = controller;
        const seq = ++state.requestSeq;

        state.lastData = null;
        renderLoading();

        try {
            const data = await fetchHistoryData(componentId, days, {
                forceRefresh,
                signal: controller.signal
            });
            if (seq !== state.requestSeq) return;
            state.lastData = data;
            renderHistoryView(data);
        } catch (err) {
            if (err && err.name === 'AbortError') return;
            if (seq !== state.requestSeq) return;
            if (err && err.status === 404) {
                renderError('Комплектуючу не знайдено в базі даних.');
                return;
            }
            console.error('Помилка завантаження історії цін:', err);
            renderError('Не вдалося отримати дані від сервера. Перевірте з’єднання.');
        }
    }

    /* Підтягування компактних бейджів вигідної ціни (isNearLowest) у картки збірок */
    function renderBadgeSlot(slotEl, data) {
        if (!slotEl || !data) return;

        const points = extractValidPoints(data);
        if (points.length < 2 || !data.isNearLowest) {
            slotEl.innerHTML = '';
            slotEl.hidden = true;
            return;
        }

        const changePct = Number(data.changePercent ?? 0);
        const componentId = slotEl.getAttribute('data-price-history-badge-slot') || '';
        const name = slotEl.getAttribute('data-part-name') || data.componentName || '';
        const cat = slotEl.getAttribute('data-part-cat') || '';
        const store = slotEl.getAttribute('data-part-store') || '';

        const commonAttrs = `
            type="button"
            data-price-history-id="${escapeHtml(componentId)}"
            data-price-history-name="${escapeHtml(name)}"
            data-price-history-cat="${escapeHtml(cat)}"
            data-price-history-store="${escapeHtml(store)}"
            title="Вигідна ціна — відкрити графік за 30 днів"
        `;

        const pills = [];
        if (Number.isFinite(changePct) && changePct <= -1) {
            const roundedDrop = Math.round(changePct);
            pills.push(`
                <button ${commonAttrs} class="ph-deal-badge ph-deal-badge--drop">
                    ↓ ${roundedDrop}%
                </button>
            `);
        }

        pills.push(`
            <button ${commonAttrs} class="ph-deal-badge ph-deal-badge--min">
                <span class="ph-deal-badge--min-dot" aria-hidden="true"></span>
                <span>Мін. за 30 днів</span>
            </button>
        `);

        slotEl.innerHTML = pills.join('');
        slotEl.hidden = false;
    }

    function hydrateBuildBadges(rootEl) {
        const container = rootEl || document;
        const slots = Array.from(container.querySelectorAll('[data-price-history-badge-slot]'));
        if (slots.length === 0) return;

        const byComponentId = new Map();
        slots.forEach((slot) => {
            const id = slot.getAttribute('data-price-history-badge-slot');
            if (!id) return;
            if (!byComponentId.has(id)) byComponentId.set(id, []);
            byComponentId.get(id).push(slot);
        });

        byComponentId.forEach((targetSlots, componentId) => {
            fetchHistoryData(componentId, 30, { forceRefresh: false })
                .then((data) => {
                    targetSlots.forEach((slot) => {
                        if (slot.isConnected) {
                            renderBadgeSlot(slot, data);
                        }
                    });
                })
                .catch(() => {});
        });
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
        state.lastData = null;

        updateModalHeader(null);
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

    /* Автоперерахунок графіка та статистики при зміні активної валюти сайту */
    window.addEventListener('pcpicker:currency-changed', () => {
        if (state.isOpen && state.lastData) {
            renderHistoryView(state.lastData);
        }
    });

    /* Делегування кліку по кнопці-іконці або бейджу вигідної ціни */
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
        hydrateBuildBadges,
        CHART_ICON_SVG
    };
})();