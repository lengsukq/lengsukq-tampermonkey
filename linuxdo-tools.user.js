// ==UserScript==
// @name         LINUX DO 小工具箱
// @namespace    https://linux.do
// @version      1.2
// @description  在 LINUX DO 右上角添加小工具按钮，包含 Base64 编解码等
// @author       lengsukq
// @match        https://linux.do/*
// @grant        GM_addStyle
// @run-at       document-idle
// ==/UserScript==

(function () {
    'use strict';

    GM_addStyle(`
        .ld-tools-btn { position: relative; }
        .ld-tools-modal {
            display: none; position: fixed; top: 50%; left: 50%;
            transform: translate(-50%, -50%); z-index: 10000;
            background: var(--secondary, #fff); border-radius: 12px;
            box-shadow: 0 8px 32px rgba(0,0,0,.25); width: 480px;
            max-width: 90vw; max-height: 80vh; overflow: hidden;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        }
        .ld-tools-modal.ld-show { display: flex; flex-direction: column; }
        .ld-tools-overlay {
            display: none; position: fixed; inset: 0;
            background: rgba(0,0,0,.4); z-index: 9999;
        }
        .ld-tools-overlay.ld-show { display: block; }
        .ld-tools-header {
            display: flex; align-items: center; justify-content: space-between;
            padding: 16px 20px; border-bottom: 1px solid var(--primary-low, #e0e0e0);
        }
        .ld-tools-header h3 { margin: 0; font-size: 16px; font-weight: 600; color: var(--primary, #333); }
        .ld-tools-close {
            background: none; border: none; font-size: 20px; cursor: pointer;
            color: var(--primary-medium, #888); padding: 4px 8px; border-radius: 6px;
        }
        .ld-tools-close:hover { background: var(--primary-low, #f0f0f0); }
        .ld-tools-body { padding: 20px; overflow-y: auto; flex: 1; }
        .ld-tool-section { margin-bottom: 20px; }
        .ld-tool-section:last-child { margin-bottom: 0; }
        .ld-tool-title { font-size: 14px; font-weight: 600; color: var(--primary, #333); margin-bottom: 10px; }
        .ld-tool-row { display: flex; gap: 8px; margin-bottom: 8px; }
        .ld-tool-textarea {
            width: 100%; min-height: 80px; padding: 10px 12px;
            border: 1px solid var(--primary-low, #ddd); border-radius: 8px;
            font-size: 13px; font-family: "SF Mono", "Fira Code", monospace;
            resize: vertical; background: var(--secondary, #fff);
            color: var(--primary, #333); box-sizing: border-box;
        }
        .ld-tool-textarea:focus { outline: none; border-color: var(--tertiary, #5b9bd5); }
        .ld-tool-btn {
            padding: 6px 16px; border: none; border-radius: 6px; font-size: 13px;
            cursor: pointer; background: var(--tertiary, #5b9bd5); color: #fff;
            font-weight: 500; white-space: nowrap;
        }
        .ld-tool-btn:hover { opacity: .85; }
        .ld-tool-btn.ld-secondary { background: var(--primary-low, #f0f0f0); color: var(--primary, #333); }
        .ld-tool-result {
            margin-top: 8px; padding: 10px 12px; background: var(--primary-low, #f5f5f5);
            border-radius: 8px; font-size: 13px; font-family: "SF Mono", "Fira Code", monospace;
            word-break: break-all; white-space: pre-wrap; color: var(--primary, #333);
            min-height: 20px; display: none;
        }
        .ld-tool-result.ld-show { display: block; }
        .ld-tool-tabs { display: flex; gap: 4px; margin-bottom: 16px; border-bottom: 1px solid var(--primary-low, #e0e0e0); }
        .ld-tool-tab {
            padding: 8px 16px; font-size: 13px; cursor: pointer; border: none;
            background: none; color: var(--primary-medium, #888);
            border-bottom: 2px solid transparent; font-weight: 500;
        }
        .ld-tool-tab.ld-active { color: var(--tertiary, #5b9bd5); border-bottom-color: var(--tertiary, #5b9bd5); }
        .ld-tool-panel { display: none; }
        .ld-tool-panel.ld-active { display: block; }
        .ld-setting-item {
            display: flex; align-items: center; justify-content: space-between;
            padding: 12px 0; border-bottom: 1px solid var(--primary-low, #eee);
        }
        .ld-setting-item:last-child { border-bottom: none; }
        .ld-setting-label { font-size: 14px; color: var(--primary, #333); }
        .ld-setting-desc { font-size: 12px; color: var(--primary-medium, #999); margin-top: 2px; }
        .ld-toggle {
            position: relative; width: 44px; height: 24px; flex-shrink: 0; cursor: pointer;
        }
        .ld-toggle input { opacity: 0; width: 0; height: 0; }
        .ld-toggle-slider {
            position: absolute; inset: 0; background: var(--primary-low, #ccc);
            border-radius: 24px; transition: .2s;
        }
        .ld-toggle-slider::before {
            content: ""; position: absolute; width: 18px; height: 18px;
            left: 3px; bottom: 3px; background: #fff; border-radius: 50%; transition: .2s;
        }
        .ld-toggle input:checked + .ld-toggle-slider { background: var(--tertiary, #5b9bd5); }
        .ld-toggle input:checked + .ld-toggle-slider::before { transform: translateX(20px); }
    `);

    // --- Build DOM ---
    const overlay = document.createElement('div');
    overlay.className = 'ld-tools-overlay';
    overlay.id = 'ld-tools-overlay';

    const modal = document.createElement('div');
    modal.className = 'ld-tools-modal';
    modal.id = 'ld-tools-modal';
    modal.innerHTML = `
        <div class="ld-tools-header">
            <h3>工具箱</h3>
            <button class="ld-tools-close" id="ld-tools-close">&times;</button>
        </div>
        <div class="ld-tools-body">
            <div class="ld-tool-tabs">
                <button class="ld-tool-tab ld-active" data-tab="base64">Base64</button>
                <button class="ld-tool-tab" data-tab="url">URL 编解码</button>
                <button class="ld-tool-tab" data-tab="timestamp">时间戳</button>
                <button class="ld-tool-tab" data-tab="settings">设置</button>
            </div>
            <div class="ld-tool-panel ld-active" data-panel="base64">
                <div class="ld-tool-section">
                    <div class="ld-tool-title">Base64 编解码</div>
                    <textarea class="ld-tool-textarea" id="ld-b64-input" placeholder="输入要编码或解码的文本..."></textarea>
                    <div class="ld-tool-row" style="margin-top:8px;">
                        <button class="ld-tool-btn" id="ld-b64-encode">编码</button>
                        <button class="ld-tool-btn" id="ld-b64-decode">解码</button>
                        <button class="ld-tool-btn ld-secondary" id="ld-b64-copy">复制结果</button>
                    </div>
                    <div class="ld-tool-result" id="ld-b64-result"></div>
                </div>
            </div>
            <div class="ld-tool-panel" data-panel="url">
                <div class="ld-tool-section">
                    <div class="ld-tool-title">URL 编解码</div>
                    <textarea class="ld-tool-textarea" id="ld-url-input" placeholder="输入要编码或解码的文本..."></textarea>
                    <div class="ld-tool-row" style="margin-top:8px;">
                        <button class="ld-tool-btn" id="ld-url-encode">编码</button>
                        <button class="ld-tool-btn" id="ld-url-decode">解码</button>
                        <button class="ld-tool-btn ld-secondary" id="ld-url-copy">复制结果</button>
                    </div>
                    <div class="ld-tool-result" id="ld-url-result"></div>
                </div>
            </div>
            <div class="ld-tool-panel" data-panel="timestamp">
                <div class="ld-tool-section">
                    <div class="ld-tool-title">时间戳转换</div>
                    <div class="ld-tool-row">
                        <input class="ld-tool-textarea" id="ld-ts-input" style="min-height:auto;flex:1;" placeholder="输入时间戳（秒/毫秒）或日期字符串">
                        <button class="ld-tool-btn" id="ld-ts-convert">转换</button>
                    </div>
                    <div class="ld-tool-result" id="ld-ts-result"></div>
                    <div style="margin-top:8px;font-size:12px;color:var(--primary-medium,#999);">当前时间戳：<span id="ld-ts-now"></span></div>
                </div>
            </div>
            <div class="ld-tool-panel" data-panel="settings">
                <div class="ld-tool-section">
                    <div class="ld-tool-title">浏览设置</div>
                    <div class="ld-setting-item">
                        <div>
                            <div class="ld-setting-label">帖子链接新标签页打开</div>
                            <div class="ld-setting-desc">点击帖子标题时在新标签页中打开，而非当前页面跳转</div>
                        </div>
                        <label class="ld-toggle">
                            <input type="checkbox" id="ld-s-newtab">
                            <span class="ld-toggle-slider"></span>
                        </label>
                    </div>
                </div>
            </div>
        </div>
    `;

    // --- Modal open/close ---
    const openModal = () => { overlay.classList.add('ld-show'); modal.classList.add('ld-show'); };
    const closeModal = () => { overlay.classList.remove('ld-show'); modal.classList.remove('ld-show'); };

    // --- Tab switching ---
    modal.querySelectorAll('.ld-tool-tab').forEach((tab) => {
        tab.addEventListener('click', (e) => {
            e.stopPropagation();
            modal.querySelectorAll('.ld-tool-tab').forEach(t => t.classList.remove('ld-active'));
            modal.querySelectorAll('.ld-tool-panel').forEach(p => p.classList.remove('ld-active'));
            tab.classList.add('ld-active');
            modal.querySelector(`[data-panel="${tab.dataset.tab}"]`).classList.add('ld-active');
        });
    });

    // --- Base64 ---
    const b64Input = modal.querySelector('#ld-b64-input');
    const b64Result = modal.querySelector('#ld-b64-result');
    const showB64 = (text) => { b64Result.textContent = text; b64Result.classList.add('ld-show'); };
    modal.querySelector('#ld-b64-encode').addEventListener('click', () => {
        try { showB64(btoa(unescape(encodeURIComponent(b64Input.value)))); }
        catch { showB64('编码失败'); }
    });
    modal.querySelector('#ld-b64-decode').addEventListener('click', () => {
        try { showB64(decodeURIComponent(escape(atob(b64Input.value.trim())))); }
        catch { showB64('解码失败：输入不是有效的 Base64'); }
    });
    modal.querySelector('#ld-b64-copy').addEventListener('click', () => {
        navigator.clipboard.writeText(b64Result.textContent);
    });

    // --- URL ---
    const urlInput = modal.querySelector('#ld-url-input');
    const urlResult = modal.querySelector('#ld-url-result');
    const showUrl = (text) => { urlResult.textContent = text; urlResult.classList.add('ld-show'); };
    modal.querySelector('#ld-url-encode').addEventListener('click', () => {
        showUrl(encodeURIComponent(urlInput.value));
    });
    modal.querySelector('#ld-url-decode').addEventListener('click', () => {
        try { showUrl(decodeURIComponent(urlInput.value)); }
        catch { showUrl('解码失败'); }
    });
    modal.querySelector('#ld-url-copy').addEventListener('click', () => {
        navigator.clipboard.writeText(urlResult.textContent);
    });

    // --- Timestamp ---
    const tsInput = modal.querySelector('#ld-ts-input');
    const tsResult = modal.querySelector('#ld-ts-result');
    const tsNow = modal.querySelector('#ld-ts-now');
    const updateNow = () => { tsNow.textContent = Math.floor(Date.now() / 1000); };
    updateNow();
    setInterval(updateNow, 1000);
    modal.querySelector('#ld-ts-convert').addEventListener('click', () => {
        const val = tsInput.value.trim();
        if (!val) return;
        let out = '';
        if (/^\d{10,13}$/.test(val)) {
            const ms = val.length === 10 ? Number(val) * 1000 : Number(val);
            const d = new Date(ms);
            out = `${d.toLocaleString('zh-CN')}\n秒级时间戳: ${Math.floor(ms / 1000)}\n毫秒时间戳: ${ms}`;
        } else {
            const d = new Date(val);
            if (isNaN(d.getTime())) { out = '无法识别的日期格式'; }
            else { out = `秒级时间戳: ${Math.floor(d.getTime() / 1000)}\n毫秒时间戳: ${d.getTime()}\n${d.toLocaleString('zh-CN')}`; }
        }
        tsResult.textContent = out;
        tsResult.classList.add('ld-show');
    });

    // --- Settings ---
    const STORAGE_KEY = 'ld-tools-newtab';
    const newtabToggle = modal.querySelector('#ld-s-newtab');

    function getSetting() {
        return localStorage.getItem(STORAGE_KEY) === 'true';
    }
    function setSetting(val) {
        localStorage.setItem(STORAGE_KEY, val);
    }

    newtabToggle.checked = getSetting();
    newtabToggle.addEventListener('change', () => {
        setSetting(newtabToggle.checked);
        applyNewTab();
    });

    function handleTopicClick(e) {
        if (!getSetting()) return;
        const a = e.target.closest('a[data-topic-id], a.title.raw-link, a.raw-topic-link');
        if (!a) return;
        e.preventDefault();
        e.stopPropagation();
        window.open(a.href, '_blank', 'noopener');
    }

    // Attach click listener to catch all topic link clicks (including dynamically loaded)
    document.addEventListener('click', handleTopicClick, true);

    // --- Close handlers ---
    modal.querySelector('#ld-tools-close').addEventListener('click', closeModal);
    overlay.addEventListener('click', closeModal);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

    // --- Insert into page ---
    function addTrigger() {
        if (document.getElementById('ld-tools-trigger')) return true;
        const panel = document.querySelector('.panel .icons.d-header-icons')
            || document.querySelector('.icons.d-header-icons')
            || document.querySelector('.panel ul.icons');
        if (!panel) return false;

        const li = document.createElement('li');
        li.className = 'header-dropdown-toggle';
        li.innerHTML = `
            <button class="btn no-text icon btn-flat ld-tools-btn" id="ld-tools-trigger" title="工具箱" type="button">
                <svg class="fa d-icon d-icon-wrench svg-icon" width="1em" height="1em" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
                    <path fill="currentColor" d="M495.9 166.6c3.2 8.7 .5 18.4-6.4 24.6l-43.3 39.4c1.1 8.3 1.7 16.8 1.7 25.4s-.6 17.1-1.7 25.4l43.3 39.4c6.9 6.2 9.6 15.9 6.4 24.6-4.4 11.9-9.7 23.3-15.8 34.3l-4.7 8.1c-6.6 11-14 21.4-22.1 31.2-5.9 7.2-15.7 9.6-24.5 6.8l-55.7-17.7c-13.4 10.3-28.2 18.9-44 25.4l-12.5 57.1c-2 9.1-9 16.3-18.2 17.8-13.8 2.2-28 3.4-42.5 3.4s-28.7-1.2-42.5-3.4c-9.2-1.5-16.2-8.7-18.2-17.8l-12.5-57.1c-15.8-6.5-30.6-15.1-44-25.4L67.2 425.9c-8.8 2.8-18.6 .4-24.5-6.8-8.1-9.8-15.5-20.2-22.1-31.2l-4.7-8.1c-6.1-11-11.4-22.4-15.8-34.3-3.2-8.7-.5-18.4 6.4-24.6l43.3-39.4C64.6 273.1 64 264.6 64 256s.6-17.1 1.7-25.4L22.4 191.2c-6.9-6.2-9.6-15.9-6.4-24.6 4.4-11.9 9.7-23.3 15.8-34.3l4.7-8.1c6.6-11 14-21.4 22.1-31.2 5.9-7.2 15.7-9.6 24.5-6.8l55.7 17.7c13.4-10.3 28.2-18.9 44-25.4l12.5-57.1c2-9.1 9-16.3 18.2-17.8C227.3 1.2 241.5 0 256 0s28.7 1.2 42.5 3.4c9.2 1.5 16.2 8.7 18.2 17.8l12.5 57.1c15.8 6.5 30.6 15.1 44 25.4l55.7-17.7c8.8-2.8 18.6-.4 24.5 6.8 8.1 9.8 15.5 20.2 22.1 31.2l4.7 8.1c6.1 11 11.4 22.4 15.8 34.3zM256 336a80 80 0 1 0 0-160 80 80 0 1 0 0 160z"/>
                </svg>
            </button>
        `;
        panel.insertBefore(li, panel.firstChild);
        document.getElementById('ld-tools-trigger').addEventListener('click', openModal);
        return true;
    }

    // Append modal DOM first
    document.body.appendChild(overlay);
    document.body.appendChild(modal);

    // Wait for Discourse header to load, then add trigger
    function tryAddTrigger() {
        if (addTrigger()) return;
        const observer = new MutationObserver(() => {
            if (addTrigger()) observer.disconnect();
        });
        observer.observe(document.body, { childList: true, subtree: true });
    }
    tryAddTrigger();
})();
