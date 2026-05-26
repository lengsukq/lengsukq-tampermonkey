// ==UserScript==
// @name         坚果云 WebDAV 应用密码显示
// @namespace    https://www.jianguoyun.com
// @version      1.1
// @description  在坚果云安全页面读取 WebDAV 应用密码并嵌入显示
// @author       lengsukq
// @match        https://www.jianguoyun.com/d/home*
// @grant        GM_xmlhttpRequest
// @connect      jianguoyun.com
// @run-at       document-idle
// ==/UserScript==

(function () {
    'use strict';

    const SCRIPT_TAG = '[坚果云WebDAV]';

    function fetchAsps() {
        return new Promise((resolve, reject) => {
            GM_xmlhttpRequest({
                method: 'GET',
                url: 'https://www.jianguoyun.com/d/ajax/userop/getAsps',
                headers: { 'Accept': 'application/json' },
                onload: function (res) {
                    try {
                        resolve(JSON.parse(res.responseText));
                    } catch (e) {
                        reject(new Error('JSON parse failed: ' + res.responseText.substring(0, 200)));
                    }
                },
                onerror: reject
            });
        });
    }

    function renderAsps(data) {
        const list = data && data.userAsps;
        if (!Array.isArray(list) || list.length === 0) {
            return '<p style="color:#999;margin-top:8px;">暂无已关联的第三方应用。</p>';
        }

        let html = '<div style="margin-top:12px;">';
        list.forEach((item) => {
            const name = item.name || '未命名应用';
            const credential = item.credential || '';
            const date = item.creationTime || '';
            html += `
                <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:#f8f8f8;border-radius:4px;margin-bottom:6px;">
                    <span style="font-size:14px;color:#333;">${name}</span>
                    <div style="display:flex;align-items:center;gap:16px;">
                        <span style="font-size:13px;color:#999;">${date}</span>
                        <span class="asp-credential" style="font-size:13px;color:#666;font-family:monospace;user-select:all;cursor:pointer;padding:2px 8px;background:#fff;border:1px solid #ddd;border-radius:3px;" data-credential="${credential}">${credential}</span>
                    </div>
                </div>`;
        });
        html += '</div>';
        return html;
    }

    function buildHtml(aspListHtml) {
        return `
            <div data-v-217d1629="" class="third-content-b">
                <div data-v-217d1629="" class="content-wrap">
                    <div data-v-217d1629="" class="left">
                        <p data-v-217d1629="" class="tip">
                            用于授权第三方 WebDAV 应用访问您的云空间。请按照此步骤关联：① 下载并安装坚果客户端；② 登录后前往 "设置" → "第三方应用管理" 进行关联。
                        </p>
                        <div data-v-217d1629="" class="warning">
                            <i data-v-217d1629="" class="ivu-icon ivu-icon-md-information-circle" style="font-size:14px;color:red;"></i>
                            坚果云官方人员不会向您索取应用密码。为了您的数据安全，请勿将应用密码告知任何人。
                        </div>
                        ${aspListHtml}
                    </div>
                    <div data-v-217d1629="" class="right">
                        <a data-v-217d1629="" href="/s/downloads" class="download-link">下载客户端</a>
                    </div>
                </div>
            </div>`;
    }

    function bindCopyEvents(container) {
        container.querySelectorAll('.asp-credential').forEach((el) => {
            el.addEventListener('click', function () {
                const val = this.getAttribute('data-credential');
                navigator.clipboard.writeText(val).then(() => {
                    this.textContent = '已复制';
                    setTimeout(() => { this.textContent = val; }, 1500);
                });
            });
        });
    }

    async function inject() {
        // Fetch ASP data
        let aspListHtml;
        try {
            const data = await fetchAsps();
            console.log(SCRIPT_TAG, 'ASP data:', data);
            aspListHtml = renderAsps(data);
        } catch (err) {
            console.error(SCRIPT_TAG, 'Fetch failed:', err);
            aspListHtml = '<p style="color:red;margin-top:8px;">获取应用密码失败，请刷新重试。</p>';
        }

        const html = buildHtml(aspListHtml);

        // Replace existing or append
        const existing = document.querySelector('.third-content-b');
        if (existing) {
            existing.outerHTML = html;
        } else {
            // Try to find the safety page container
            const target = document.querySelector('.safety-page, .safety-content, .ivu-tabs-tabpane, [class*="safety"]')
                || document.querySelector('.main-content, .page-content');
            if (target) {
                target.insertAdjacentHTML('beforeend', html);
            } else {
                console.warn(SCRIPT_TAG, 'No suitable container found');
                return;
            }
        }

        // Bind click-to-copy
        const newContainer = document.querySelector('.third-content-b');
        if (newContainer) bindCopyEvents(newContainer);
    }

    function isOnSafetyPage() {
        return location.hash.includes('safety');
    }

    // SPA hash routing: observe and re-inject when navigating to safety page
    let lastHash = '';
    function check() {
        const hash = location.hash;
        if (hash !== lastHash) {
            lastHash = hash;
            if (hash.includes('safety')) {
                // Wait for Vue to render the page
                setTimeout(inject, 2000);
            }
        }
    }

    // Poll for hash changes (more reliable than hashchange event in some SPAs)
    setInterval(check, 500);
    check();
})();
