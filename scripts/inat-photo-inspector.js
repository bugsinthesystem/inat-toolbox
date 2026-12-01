// ==UserScript==
// @name         iNaturalist Photo Inspector (Loupe, Rotate & Fullscreen Viewer)
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  Adds a magnifying loupe, 90° photo rotation, and a fullscreen viewer with zoom and exposure/contrast controls to iNaturalist observations.
// @match        https://*.inaturalist.org/observations/*
// @match        https://*.inaturalist.ca/observations/*
// @match        https://*.inaturalist.nz/observations/*
// @match        https://*.inaturalist.se/observations/*
// @match        https://*.inaturalist.lu/observations/*
// @match        https://inaturalist.ala.org.au/observations/*
// @match        https://inaturalist.laji.fi/observations/*
// @match        https://inaturalist.mma.gob.cl/observations/*
// @match        https://*.argentinat.org/observations/*
// @match        https://*.biodiversity4all.org/observations/*
// @match        https://*.naturalista.uy/observations/*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    if (!/^\/observations\/\d+\/?$/.test(location.pathname)) return;

    // =====================================================================
    // 1. Configuration & Storage
    // =====================================================================
    const LOUPE_ZOOM_PRESETS = [2, 4, 6, 8];
    const DEFAULT_LOUPE_ZOOM = 4;
    const DEFAULT_THEME = 'light'; // 'light' | 'dark'

    const STORE_PREFIX = 'inatHelper.';
    const store = {
        get(key, fallback) {
            try {
                const v = localStorage.getItem(STORE_PREFIX + key);
                return v === null ? fallback : JSON.parse(v);
            } catch {
                return fallback;
            }
        },
        set(key, value) {
            try {
                localStorage.setItem(STORE_PREFIX + key, JSON.stringify(value));
            } catch {}
        }
    };

    const normalizeTheme = (val) => (val === 'dark' ? 'dark' : 'light');

    let loupeDefaultZoom = Number(store.get('loupeZoom', DEFAULT_LOUPE_ZOOM)) || DEFAULT_LOUPE_ZOOM;
    let currentTheme = normalizeTheme(store.get('photoInspectorTheme', DEFAULT_THEME));

    const uiRoots = new Set();

    let midLoupeBtn = null;
    let midLoupeZoomBtn = null;
    let midThemeBtn = null;

    const isInsideOwnUI = (node) => {
        if (!node) return false;
        const el = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
        if (!el) return false;
        for (const root of uiRoots) {
            if (root.contains(el)) return true;
        }
        return false;
    };

    // =====================================================================
    // 2. Styles (Light Default & High-Contrast Dark Theme)
    // =====================================================================
    const style = document.createElement('style');
    style.textContent = `
        :root {
            --dk-green: #74ac00;
            --dk-amber: #d98a00;
            --dk-font: "Avenir Next", Seravek, "Gill Sans Nova", "Segoe UI", system-ui, -apple-system, sans-serif;
            --ui-scale: 1;

            /* Light Theme Defaults */
            --dk-bar-bg: rgba(250, 252, 248, 0.96);
            --dk-bar-border: rgba(22, 34, 25, 0.22);
            --dk-bar-shadow: 0 4px 14px rgba(15, 26, 19, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.9);
            --dk-btn-bg: rgba(22, 34, 25, 0.06);
            --dk-btn-border: rgba(22, 34, 25, 0.16);
            --dk-btn-ink: #162219;
            --dk-btn-active-ink: #ffffff;
            --dk-btn-text-shadow: none;
            --dk-zoom-bg: rgba(116, 172, 0, 0.16);
            --dk-zoom-border: rgba(116, 172, 0, 0.55);
            --dk-zoom-ink: #355400;
            --dk-sep: rgba(22, 34, 25, 0.18);

            --dk-toast-bg: rgba(252, 253, 250, 0.97);
            --dk-toast-border: rgba(22, 34, 25, 0.18);
            --dk-toast-ink: #162219;
            --dk-toast-shadow: 0 14px 36px rgba(15, 26, 19, 0.2), 0 2px 6px rgba(15, 26, 19, 0.12);

            --dk-lb-bar-bg: rgba(246, 248, 244, 0.97);
            --dk-lb-bar-border: rgba(22, 34, 25, 0.16);
            --dk-lb-ink: #162219;
            --dk-lb-btn-bg: rgba(22, 34, 25, 0.06);
            --dk-lb-btn-border: rgba(22, 34, 25, 0.2);
            --dk-lb-badge-bg: rgba(116, 172, 0, 0.16);
            --dk-lb-badge-border: rgba(116, 172, 0, 0.48);
            --dk-lb-badge-ink: #355400;
        }

        :root[data-inat-photo-theme="dark"] {
            --dk-green: #94e222;
            --dk-amber: #f5b027;

            --dk-bar-bg: rgba(26, 28, 30, 0.97);
            --dk-bar-border: rgba(255, 255, 255, 0.3);
            --dk-bar-shadow: 0 4px 16px rgba(0, 0, 0, 0.58), inset 0 1px 0 rgba(255, 255, 255, 0.1);
            --dk-btn-bg: rgba(255, 255, 255, 0.16);
            --dk-btn-border: rgba(255, 255, 255, 0.34);
            --dk-btn-ink: #ffffff;
            --dk-btn-active-ink: #0b1408;
            --dk-btn-text-shadow: 0 1px 2px rgba(0, 0, 0, 0.7);
            --dk-zoom-bg: rgba(148, 226, 34, 0.28);
            --dk-zoom-border: rgba(168, 242, 58, 0.85);
            --dk-zoom-ink: #ecffad;
            --dk-sep: rgba(255, 255, 255, 0.28);

            --dk-toast-bg: rgba(24, 27, 29, 0.97);
            --dk-toast-border: rgba(255, 255, 255, 0.22);
            --dk-toast-ink: #ffffff;
            --dk-toast-shadow: 0 18px 44px rgba(0, 0, 0, 0.64), 0 2px 10px rgba(0, 0, 0, 0.42);

            --dk-lb-bar-bg: rgba(20, 22, 24, 0.98);
            --dk-lb-bar-border: rgba(255, 255, 255, 0.22);
            --dk-lb-ink: #ffffff;
            --dk-lb-btn-bg: rgba(255, 255, 255, 0.16);
            --dk-lb-btn-border: rgba(255, 255, 255, 0.36);
            --dk-lb-badge-bg: rgba(148, 226, 34, 0.26);
            --dk-lb-badge-border: rgba(168, 242, 58, 0.75);
            --dk-lb-badge-ink: #ecffad;
        }

        /* ---------- Optical Macro Loupe ---------- */
        .dk-loupe {
            position: fixed; z-index: 10020; pointer-events: none; display: none;
            width: 300px; height: 300px; border-radius: 50%;
            border: 3px solid var(--dk-green);
            box-shadow: 0 16px 42px rgba(0, 0, 0, 0.72), inset 0 0 0 2px rgba(0, 0, 0, 0.6);
            background-color: #0b0d0c;
            transform: translate(-50%, -50%);
            overflow: hidden;
        }
        .dk-loupe.active { display: block; }
        .dk-loupe-img {
            position: absolute; left: 50%; top: 50%; z-index: 1;
            display: block; max-width: none !important; max-height: none !important;
            object-fit: contain; transform-origin: center center;
            pointer-events: none; will-change: transform;
        }
        .dk-loupe::before, .dk-loupe::after {
            content: ''; position: absolute; left: 50%; top: 50%; z-index: 2;
            background: rgba(132, 204, 22, 0.55); pointer-events: none;
        }
        .dk-loupe::before { width: 16px; height: 1px; transform: translate(-50%, -50%); }
        .dk-loupe::after { width: 1px; height: 16px; transform: translate(-50%, -50%); }
        .dk-loupe-hud {
            position: absolute; bottom: 10px; left: 50%; z-index: 3; transform: translateX(-50%);
            padding: 2px 9px; border-radius: 999px;
            font: 700 12px/1.4 var(--dk-font); color: #ffffff;
            background: rgba(10, 12, 11, 0.86); border: 1px solid rgba(255, 255, 255, 0.28);
            white-space: nowrap;
        }

        /* ---------- Fullscreen Viewer ---------- */
        .dk-lightbox {
            position: fixed; inset: 0; z-index: 10030; display: none; flex-direction: column;
            background: rgba(5, 7, 6, 0.94); backdrop-filter: blur(8px);
            font-family: var(--dk-font); color: var(--dk-lb-ink); user-select: none;
        }
        .dk-lightbox.open { display: flex; }
        .dk-lb-stage {
            flex: 1 1 auto; position: relative; overflow: hidden;
            display: flex; align-items: center; justify-content: center; cursor: grab;
        }
        .dk-lb-stage.dragging { cursor: grabbing; }
        .dk-lb-img {
            max-width: 92vw; max-height: 82vh; object-fit: contain;
            transform-origin: center center; pointer-events: none;
            will-change: transform, filter;
        }
        .dk-lb-bar {
            display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 14px;
            padding: 12px 18px; background: var(--dk-lb-bar-bg);
            border-top: 1px solid var(--dk-lb-bar-border);
            color: var(--dk-lb-ink) !important;
            font: 700 14px/1 var(--dk-font);
        }
        .dk-lb-slider { display: inline-flex; align-items: center; gap: 7px; color: var(--dk-lb-ink) !important; }
        .dk-lb-slider input[type="range"] { width: 100px; accent-color: var(--dk-green); cursor: pointer; }
        .dk-lb-btn {
            padding: 7px 13px; border-radius: 8px; border: 1px solid var(--dk-lb-btn-border);
            background: var(--dk-lb-btn-bg); color: var(--dk-lb-ink) !important;
            text-shadow: var(--dk-btn-text-shadow);
            font: 700 13.5px/1 var(--dk-font); cursor: pointer;
            transition: background 0.14s, border-color 0.14s, color 0.14s;
        }
        .dk-lb-btn:hover {
            background: var(--dk-green); border-color: var(--dk-green);
            color: var(--dk-btn-active-ink) !important; text-shadow: none;
        }
        .dk-lb-badge {
            padding: 5px 10px; border-radius: 999px; font: 800 12.5px/1 var(--dk-font);
            background: var(--dk-lb-badge-bg); color: var(--dk-lb-badge-ink) !important;
            border: 1px solid var(--dk-lb-badge-border);
        }

        /* ---------- Toasts ---------- */
        .dk-toast-host {
            position: fixed; left: 50%; bottom: calc(24px * var(--ui-scale)); z-index: 10010;
            transform-origin: bottom center; transform: translateX(-50%) scale(var(--ui-scale));
            display: flex; flex-direction: column; align-items: center; gap: 8px; pointer-events: none;
            font-family: var(--dk-font);
        }
        @keyframes dk-in { from { opacity: 0; transform: translateY(10px) scale(0.97); } to { opacity: 1; transform: none; } }
        @keyframes dk-bar { from { transform: scaleX(1); } to { transform: scaleX(0); } }
        .dk-toast {
            position: relative; overflow: hidden; display: flex; align-items: center; gap: 16px;
            padding: 14px 22px 18px; font: 600 31px/1.12 var(--dk-font); color: var(--dk-toast-ink);
            background: var(--dk-toast-bg); border: 1px solid var(--dk-toast-border);
            border-radius: 14px; box-shadow: var(--dk-toast-shadow); backdrop-filter: blur(14px);
            animation: dk-in 0.18s ease-out; pointer-events: auto;
        }
        .dk-toast i {
            position: absolute; left: 0; bottom: 0; width: 100%; height: 5px; background: var(--dk-green);
            transform-origin: left; animation: dk-bar linear forwards;
        }
        .dk-toast.dk-warn i { background: var(--dk-amber); }

        /* ---------- Inline Photo Toolbar ---------- */
        .custom-mid-container {
            display: flex; flex-direction: row; flex-wrap: wrap; align-items: center; justify-content: center;
            width: fit-content; margin: -10px auto 8px; gap: 5px; padding: 4px 7px;
            background: var(--dk-bar-bg); border: 1px solid var(--dk-bar-border);
            border-radius: 999px; box-shadow: var(--dk-bar-shadow);
            backdrop-filter: blur(10px);
        }
        .mid-sep {
            width: 1px; height: 18px; background: var(--dk-sep); margin: 0 2px;
        }
        .mid-btn {
            display: inline-flex; align-items: center; justify-content: center; gap: 3px;
            box-sizing: border-box; height: 30px; margin: 0;
            font: 700 14px/1 var(--dk-font); padding: 0 10px;
            color: var(--dk-btn-ink) !important; text-shadow: var(--dk-btn-text-shadow);
            background: var(--dk-btn-bg); border: 1px solid var(--dk-btn-border);
            border-radius: 999px; cursor: pointer;
            transition: background 0.14s, border-color 0.14s, color 0.14s, transform 0.08s;
        }
        .mid-btn:hover {
            background: var(--dk-green); border-color: var(--dk-green);
            color: var(--dk-btn-active-ink) !important; text-shadow: none;
        }
        .mid-btn:active { transform: scale(0.95); }
        .mid-btn.is-active {
            background: var(--dk-green); border-color: var(--dk-green);
            color: var(--dk-btn-active-ink) !important; text-shadow: none;
            box-shadow: 0 0 10px rgba(132, 204, 22, 0.5);
        }
        .mid-btn.mid-icon-btn { padding: 0 9px; font-size: 17px; }
        .mid-btn.mid-zoom-btn {
            font-size: 14px; font-weight: 800; padding: 0 9px; min-width: 38px;
            color: var(--dk-zoom-ink) !important; background: var(--dk-zoom-bg);
            border-color: var(--dk-zoom-border);
        }
        .mid-btn.mid-zoom-btn:hover {
            background: var(--dk-green); color: var(--dk-btn-active-ink) !important;
            border-color: var(--dk-green); text-shadow: none;
        }
        .mid-btn:focus-visible { outline: 2px solid var(--dk-green); outline-offset: 2px; }

        @media (prefers-reduced-motion: reduce) {
            .dk-toast, .dk-toast * {
                animation-duration: 0.01ms !important; transition-duration: 0.01ms !important;
            }
        }
    `;
    document.head.appendChild(style);

    const updateScale = () => {
        const dpr = window.devicePixelRatio || 1;
        document.documentElement.style.setProperty('--ui-scale', String(1 / dpr));
    };
    window.addEventListener('resize', updateScale, { passive: true });
    updateScale();

    const syncThemeUI = () => {
        if (!midThemeBtn) return;
        const isDark = currentTheme === 'dark';
        midThemeBtn.textContent = isDark ? '☀' : '☾';
        midThemeBtn.setAttribute('aria-label', isDark ? 'Switch to Light theme' : 'Switch to Dark theme');
        midThemeBtn.title = isDark ? 'Theme: Dark (click for Light)' : 'Theme: Light (click for Dark)';
    };

    const applyTheme = (theme, persist = true, notify = false) => {
        currentTheme = normalizeTheme(theme);
        document.documentElement.setAttribute('data-inat-photo-theme', currentTheme);
        if (persist) store.set('photoInspectorTheme', currentTheme);
        syncThemeUI();
        if (notify) showToast(`Theme: ${currentTheme === 'dark' ? 'Dark' : 'Light'}`, 1000);
    };

    // =====================================================================
    // 3. Photo & Toast Utilities
    // =====================================================================
    const upgradePhotoUrl = (url) => {
        if (!url) return '';
        return url.replace(/\/(square|thumb|small|medium|large)(\.[a-zA-Z0-9]+)(\?.*)?$/, '/original$2$3');
    };

    const getActiveObservationImg = () => {
        return (
            document.querySelector('.image-gallery-slide.center .image-gallery-image img') ||
            document.querySelector('.image-gallery-slide.center img') ||
            document.querySelector('.image-gallery-image img')
        );
    };

    const getAllObservationImgs = () => {
        const imgs = [...document.querySelectorAll('.image-gallery-slides .image-gallery-slide .image-gallery-image img, .image-gallery-slides .image-gallery-slide img')]
            .filter(img => img.src && !img.closest('.image-gallery-thumbnails'));
        const seen = new Set();
        return imgs.filter(img => {
            if (seen.has(img.src)) return false;
            seen.add(img.src);
            return true;
        });
    };

    const toastHost = document.createElement('div');
    toastHost.className = 'dk-toast-host';
    uiRoots.add(toastHost);
    document.body.append(toastHost);

    const showToast = (text, ms = 1400, extraClass = '') => {
        const toast = document.createElement('div');
        toast.className = `dk-toast ${extraClass}`.trim();
        const msg = document.createElement('span');
        msg.textContent = text;
        const bar = document.createElement('i');
        if (ms > 0) bar.style.animationDuration = `${ms}ms`;
        toast.append(msg, bar);
        toastHost.prepend(toast);

        const live = toastHost.querySelectorAll('.dk-toast');
        if (live.length > 3) live[live.length - 1].remove();
        if (ms > 0) setTimeout(() => toast.remove(), ms);
        return toast;
    };

    // =====================================================================
    // 4. Optical Macro Loupe, Photo Rotation & Fullscreen Viewer
    // =====================================================================
    const origCache = new Map(); // lowSrc -> { origUrl, ready }
    const resolveOriginalUrl = (src, onReady = null) => {
        if (!src) return '';
        const cached = origCache.get(src);
        if (cached) {
            if (cached.ready && onReady) onReady(cached.origUrl);
            return cached.ready ? cached.origUrl : src;
        }
        const origUrl = upgradePhotoUrl(src);
        if (origUrl === src) {
            origCache.set(src, { origUrl: src, ready: true });
            return src;
        }
        const entry = { origUrl: src, ready: false };
        origCache.set(src, entry);
        const probe = new Image();
        probe.onload = () => {
            entry.origUrl = origUrl;
            entry.ready = true;
            onReady?.(origUrl);
        };
        probe.onerror = () => {
            entry.origUrl = src;
            entry.ready = true;
        };
        probe.src = origUrl;
        return src;
    };

    const getPhotoRotation = (img) => {
        if (!img) return 0;
        const rot = Number(img.dataset.dkRot) || 0;
        return ((rot % 360) + 360) % 360;
    };

    const rotateActivePhoto = (delta = 90) => {
        const img = getActiveObservationImg();
        if (!img) return;
        const nextRot = (getPhotoRotation(img) + delta + 360) % 360;
        img.dataset.dkRot = String(nextRot);
        img.style.transition = 'transform 0.18s ease';
        img.style.transform = nextRot ? `rotate(${nextRot}deg)` : '';
        showToast(`Photo rotated ${nextRot}°`, 1000);
    };

    // Floating Macro Loupe (supports rotated photos + /original resolution upgrade)
    let loupeEnabled = false;
    let loupeZoom = loupeDefaultZoom;
    let loupeImg = null;

    const loupeEl = document.createElement('div');
    loupeEl.className = 'dk-loupe';
    const loupeImgEl = document.createElement('img');
    loupeImgEl.className = 'dk-loupe-img';
    loupeImgEl.alt = '';
    const loupeHud = document.createElement('span');
    loupeHud.className = 'dk-loupe-hud';
    loupeEl.append(loupeImgEl, loupeHud);
    uiRoots.add(loupeEl);
    document.body.append(loupeEl);

    const syncLoupeZoomUI = () => {
        if (!midLoupeZoomBtn) return;
        const label = Number.isInteger(loupeZoom) ? `${loupeZoom}x` : `${loupeZoom.toFixed(1)}x`;
        midLoupeZoomBtn.textContent = label;
        midLoupeZoomBtn.title = `Loupe zoom: ${label} (click to cycle ${LOUPE_ZOOM_PRESETS.map(z => `${z}x`).join(' / ')})`;
    };

    const setLoupeZoomPreset = (val, persist = true, notify = false) => {
        const next = Math.max(2, Math.min(12, Number(val) || DEFAULT_LOUPE_ZOOM));
        loupeDefaultZoom = next;
        loupeZoom = next;
        if (persist) store.set('loupeZoom', next);
        syncLoupeZoomUI();
        if (notify) showToast(`Loupe zoom: ${next}x`, 1000);
    };

    const setLoupeImageSrc = (url) => {
        if (loupeImgEl.dataset.src === url) return;
        loupeImgEl.dataset.src = url;
        loupeImgEl.src = url;
    };

    const updateLoupeAt = (e) => {
        if (!loupeEnabled) {
            loupeEl.classList.remove('active');
            return;
        }
        const img = getActiveObservationImg();
        if (!img) {
            loupeEl.classList.remove('active');
            return;
        }
        const rect = img.getBoundingClientRect();
        if (
            e.clientX < rect.left || e.clientX > rect.right ||
            e.clientY < rect.top || e.clientY > rect.bottom
        ) {
            loupeEl.classList.remove('active');
            loupeImg = null;
            return;
        }

        loupeImg = img;
        const rot = getPhotoRotation(img);
        const swapped = rot === 90 || rot === 270;
        const unrotW = img.clientWidth || (swapped ? rect.height : rect.width);
        const unrotH = img.clientHeight || (swapped ? rect.width : rect.height);

        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = e.clientX - cx;
        const dy = e.clientY - cy;

        const srcUrl = resolveOriginalUrl(img.src, (orig) => {
            if (loupeImg === img && loupeEl.classList.contains('active')) {
                setLoupeImageSrc(orig);
                loupeHud.textContent = `${loupeZoom.toFixed(1)}x${rot ? ` · ${rot}°` : ''}`;
            }
        });

        setLoupeImageSrc(srcUrl);
        loupeImgEl.style.width = `${unrotW * loupeZoom}px`;
        loupeImgEl.style.height = `${unrotH * loupeZoom}px`;
        loupeImgEl.style.transform = `translate(calc(-50% + ${-dx * loupeZoom}px), calc(-50% + ${-dy * loupeZoom}px)) rotate(${rot}deg)`;

        loupeEl.style.left = `${e.clientX}px`;
        loupeEl.style.top = `${e.clientY}px`;
        loupeHud.textContent = `${loupeZoom.toFixed(1)}x${rot ? ` · ${rot}°` : ''}`;
        loupeEl.classList.add('active');
    };

    const setLoupeEnabled = (enabled) => {
        loupeEnabled = Boolean(enabled);
        if (!loupeEnabled) {
            loupeEl.classList.remove('active');
            loupeImg = null;
        }
        if (midLoupeBtn) midLoupeBtn.classList.toggle('is-active', loupeEnabled);
        showToast(loupeEnabled ? `🔍 Macro Loupe ON (${loupeZoom}x) — hover photo, scroll to zoom` : 'Macro Loupe OFF', 1400);
    };

    document.addEventListener('mousemove', updateLoupeAt, { passive: true });
    document.addEventListener('wheel', (e) => {
        if (!loupeEnabled || !loupeEl.classList.contains('active')) return;
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.8 : -0.8;
        loupeZoom = Math.max(2, Math.min(12, Math.round((loupeZoom + delta) * 10) / 10));
        syncLoupeZoomUI();
        updateLoupeAt(e);
    }, { passive: false });

    // Fullscreen Viewer
    const lightbox = document.createElement('div');
    lightbox.className = 'dk-lightbox';
    uiRoots.add(lightbox);

    const lbStage = document.createElement('div');
    lbStage.className = 'dk-lb-stage';
    const lbImg = document.createElement('img');
    lbImg.className = 'dk-lb-img';
    lbStage.append(lbImg);

    const lbBar = document.createElement('div');
    lbBar.className = 'dk-lb-bar';

    const lbState = {
        open: false,
        imgs: [],
        idx: 0,
        zoom: 1,
        panX: 0,
        panY: 0,
        rot: 0,
        brightness: 100,
        contrast: 100,
        saturate: 100,
        dragging: false,
        dragStartX: 0,
        dragStartY: 0
    };

    const lbBadge = document.createElement('span');
    lbBadge.className = 'dk-lb-badge';

    const makeLbSlider = (label, min, max, val, onInput) => {
        const wrap = document.createElement('label');
        wrap.className = 'dk-lb-slider';
        const txt = document.createElement('span');
        txt.textContent = label;
        const input = document.createElement('input');
        input.type = 'range';
        input.min = String(min);
        input.max = String(max);
        input.value = String(val);
        input.oninput = () => onInput(Number(input.value));
        wrap.append(txt, input);
        return { wrap, input };
    };

    const applyLbTransform = () => {
        lbImg.style.transform = `translate(${lbState.panX}px, ${lbState.panY}px) scale(${lbState.zoom}) rotate(${lbState.rot}deg)`;
        lbImg.style.filter = `brightness(${lbState.brightness}%) contrast(${lbState.contrast}%) saturate(${lbState.saturate}%)`;
        const photoNum = lbState.imgs.length > 1 ? ` · ${lbState.idx + 1}/${lbState.imgs.length}` : '';
        lbBadge.textContent = `${lbState.zoom.toFixed(1)}x${lbState.rot ? ` · ${lbState.rot}°` : ''}${photoNum}`;
    };

    const zoomLbTo = (targetZoom, clientX = null, clientY = null) => {
        const oldZoom = lbState.zoom;
        const newZoom = Math.max(0.5, Math.min(15, targetZoom));
        if (newZoom === oldZoom) return;

        const ratio = newZoom / oldZoom;
        if (clientX !== null && clientY !== null) {
            const rect = lbStage.getBoundingClientRect();
            const mx = clientX - (rect.left + rect.width / 2);
            const my = clientY - (rect.top + rect.height / 2);
            lbState.panX = mx - (mx - lbState.panX) * ratio;
            lbState.panY = my - (my - lbState.panY) * ratio;
        } else {
            lbState.panX *= ratio;
            lbState.panY *= ratio;
        }

        lbState.zoom = newZoom;
        applyLbTransform();
    };

    const expSlider = makeLbSlider('Exp', 50, 220, 100, (v) => { lbState.brightness = v; applyLbTransform(); });
    const conSlider = makeLbSlider('Con', 50, 220, 100, (v) => { lbState.contrast = v; applyLbTransform(); });
    const satSlider = makeLbSlider('Sat', 0, 200, 100, (v) => { lbState.saturate = v; applyLbTransform(); });

    const resetLbView = () => {
        lbState.zoom = 1;
        lbState.panX = 0;
        lbState.panY = 0;
        lbState.rot = 0;
        lbState.brightness = 100;
        lbState.contrast = 100;
        lbState.saturate = 100;
        expSlider.input.value = '100';
        conSlider.input.value = '100';
        satSlider.input.value = '100';
        applyLbTransform();
    };

    const loadLbPhoto = (idx) => {
        if (!lbState.imgs.length) return;
        lbState.idx = (idx + lbState.imgs.length) % lbState.imgs.length;
        const src = lbState.imgs[lbState.idx].src;
        lbImg.src = src;
        const orig = resolveOriginalUrl(src, (resolved) => {
            if (lbState.open && lbState.imgs[lbState.idx]?.src === src) {
                lbImg.src = resolved;
            }
        });
        if (orig !== src) lbImg.src = orig;
        resetLbView();
        lbState.rot = getPhotoRotation(lbState.imgs[lbState.idx]);
        applyLbTransform();
    };

    const makeLbBtn = (label, onClick) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'dk-lb-btn';
        b.textContent = label;
        b.onclick = onClick;
        return b;
    };

    lbBar.append(
        lbBadge,
        makeLbBtn('◀', () => loadLbPhoto(lbState.idx - 1)),
        makeLbBtn('▶', () => loadLbPhoto(lbState.idx + 1)),
        makeLbBtn('↻ 90°', () => { lbState.rot = (lbState.rot + 90) % 360; applyLbTransform(); }),
        expSlider.wrap,
        conSlider.wrap,
        satSlider.wrap,
        makeLbBtn('Shadow Boost', () => {
            lbState.brightness = 145;
            lbState.contrast = 125;
            expSlider.input.value = '145';
            conSlider.input.value = '125';
            applyLbTransform();
        }),
        makeLbBtn('Reset (0)', resetLbView),
        makeLbBtn('Open Original ↗', () => {
            const cur = lbState.imgs[lbState.idx]?.src;
            if (cur) window.open(upgradePhotoUrl(cur), '_blank', 'noopener');
        }),
        makeLbBtn('Close (Esc)', () => toggleLightbox(false))
    );

    lightbox.append(lbStage, lbBar);
    document.body.append(lightbox);

    lbStage.addEventListener('wheel', (e) => {
        if (!lbState.open) return;
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.22 : 1 / 1.22;
        zoomLbTo(lbState.zoom * factor, e.clientX, e.clientY);
    }, { passive: false });

    lbStage.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        lbState.dragging = true;
        lbState.dragStartX = e.clientX - lbState.panX;
        lbState.dragStartY = e.clientY - lbState.panY;
        lbStage.classList.add('dragging');
    });

    window.addEventListener('mousemove', (e) => {
        if (!lbState.dragging) return;
        lbState.panX = e.clientX - lbState.dragStartX;
        lbState.panY = e.clientY - lbState.dragStartY;
        applyLbTransform();
    }, { passive: true });

    window.addEventListener('mouseup', () => {
        if (!lbState.dragging) return;
        lbState.dragging = false;
        lbStage.classList.remove('dragging');
    }, { passive: true });

    lbStage.addEventListener('dblclick', (e) => {
        if (lbState.zoom > 1.2) resetLbView();
        else zoomLbTo(3, e.clientX, e.clientY);
    });

    const toggleLightbox = (force = null) => {
        const next = force === null ? !lbState.open : Boolean(force);
        if (next) {
            const imgs = getAllObservationImgs();
            if (!imgs.length) {
                showToast('No observation photos found', 1600, 'dk-warn');
                return;
            }
            const active = getActiveObservationImg();
            const startIdx = Math.max(0, imgs.findIndex(i => i.src === active?.src));
            lbState.imgs = imgs;
            lbState.open = true;
            loupeEl.classList.remove('active');
            lightbox.classList.add('open');
            loadLbPhoto(startIdx);
        } else {
            lbState.open = false;
            lightbox.classList.remove('open');
        }
    };

    // =====================================================================
    // 5. Inline Photo Toolbar Construction & Injection
    // =====================================================================
    const midContainer = document.createElement('div');
    midContainer.className = 'custom-mid-container';
    uiRoots.add(midContainer);

    midLoupeBtn = document.createElement('button');
    midLoupeBtn.type = 'button';
    midLoupeBtn.id = 'dk-mid-loupe-btn';
    midLoupeBtn.className = 'mid-btn mid-icon-btn';
    midLoupeBtn.textContent = '🔍';
    midLoupeBtn.setAttribute('aria-label', 'Toggle Macro Loupe');
    midLoupeBtn.title = 'Toggle Optical Macro Loupe (Hotkey: Z) — scroll wheel to zoom 2x–12x';
    midLoupeBtn.onclick = () => setLoupeEnabled(!loupeEnabled);

    midLoupeZoomBtn = document.createElement('button');
    midLoupeZoomBtn.type = 'button';
    midLoupeZoomBtn.id = 'dk-mid-loupe-zoom-btn';
    midLoupeZoomBtn.className = 'mid-btn mid-zoom-btn';
    midLoupeZoomBtn.onclick = () => {
        const curIdx = LOUPE_ZOOM_PRESETS.indexOf(loupeDefaultZoom);
        const nextVal = LOUPE_ZOOM_PRESETS[(curIdx + 1) % LOUPE_ZOOM_PRESETS.length];
        setLoupeZoomPreset(nextVal, true, true);
    };

    const midFullscreenBtn = document.createElement('button');
    midFullscreenBtn.type = 'button';
    midFullscreenBtn.className = 'mid-btn mid-icon-btn';
    midFullscreenBtn.textContent = '⤢';
    midFullscreenBtn.setAttribute('aria-label', 'Fullscreen Viewer');
    midFullscreenBtn.title = 'Open Fullscreen Viewer with pan/zoom, exposure & rotation (Hotkey: F)';
    midFullscreenBtn.onclick = () => toggleLightbox(true);

    const midRotBtn = document.createElement('button');
    midRotBtn.type = 'button';
    midRotBtn.className = 'mid-btn mid-icon-btn';
    midRotBtn.textContent = '↻';
    midRotBtn.setAttribute('aria-label', 'Rotate Photo 90 Degrees');
    midRotBtn.title = 'Rotate active observation photo 90°';
    midRotBtn.onclick = () => rotateActivePhoto(90);

    const midSep = document.createElement('span');
    midSep.className = 'mid-sep';

    midThemeBtn = document.createElement('button');
    midThemeBtn.type = 'button';
    midThemeBtn.id = 'dk-mid-theme-btn';
    midThemeBtn.className = 'mid-btn mid-icon-btn';
    midThemeBtn.onclick = () => applyTheme(currentTheme === 'dark' ? 'light' : 'dark', true, true);

    midContainer.append(midLoupeBtn, midLoupeZoomBtn, midFullscreenBtn, midRotBtn, midSep, midThemeBtn);
    syncLoupeZoomUI();
    applyTheme(currentTheme, false, false);

    const insertMidContainer = () => {
        const target = document.querySelector('.image-gallery-content');
        if (target && target.parentNode) target.parentNode.insertBefore(midContainer, target);
    };

    insertMidContainer();

    let domPassScheduled = false;
    new MutationObserver((mutations) => {
        let externalMutation = false;
        for (const m of mutations) {
            if (!isInsideOwnUI(m.target)) { externalMutation = true; break; }
        }
        if (!externalMutation || domPassScheduled) return;

        domPassScheduled = true;
        requestAnimationFrame(() => {
            domPassScheduled = false;
            if (!midContainer.isConnected) insertMidContainer();
        });
    }).observe(document.body, { childList: true, subtree: true });

    // Cross-tab sync for saved Loupe zoom preset and theme
    window.addEventListener('storage', (e) => {
        if (e.key === `${STORE_PREFIX}loupeZoom`) {
            setLoupeZoomPreset(store.get('loupeZoom', DEFAULT_LOUPE_ZOOM), false, false);
        } else if (e.key === `${STORE_PREFIX}photoInspectorTheme`) {
            applyTheme(store.get('photoInspectorTheme', DEFAULT_THEME), false, false);
        }
    });

    // =====================================================================
    // 6. Keyboard Shortcuts
    // =====================================================================
    const blockEvent = (event) => {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
    };

    window.addEventListener('keydown', (event) => {
        if (lbState.open) {
            if (event.key === 'Escape' || event.key.toLowerCase() === 'f') {
                blockEvent(event);
                toggleLightbox(false);
            } else if (event.key === 'ArrowRight') {
                blockEvent(event);
                loadLbPhoto(lbState.idx + 1);
            } else if (event.key === 'ArrowLeft') {
                blockEvent(event);
                loadLbPhoto(lbState.idx - 1);
            } else if (event.key === '0') {
                blockEvent(event);
                resetLbView();
            } else if (event.key.toLowerCase() === 'r') {
                blockEvent(event);
                lbState.rot = (lbState.rot + 90) % 360;
                applyLbTransform();
            } else if (event.key === '+' || event.key === '=') {
                blockEvent(event);
                zoomLbTo(lbState.zoom * 1.25);
            } else if (event.key === '-') {
                blockEvent(event);
                zoomLbTo(lbState.zoom / 1.25);
            }
            return;
        }

        if (event.ctrlKey || event.altKey || event.metaKey) return;

        const el = document.activeElement;
        const typing = el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
        if (typing) return;

        if (event.key === 'Escape') {
            if (loupeEnabled) {
                blockEvent(event);
                setLoupeEnabled(false);
            }
            return;
        }

        const lowerKey = event.key.toLowerCase();
        if (lowerKey === 'z') {
            blockEvent(event);
            if (!event.repeat) setLoupeEnabled(!loupeEnabled);
        } else if (lowerKey === 'f') {
            blockEvent(event);
            if (!event.repeat) toggleLightbox(true);
        }
    }, true);
})();