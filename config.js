/* ============================================================
   Shared settings + helpers for every page of the portal.
   Load order in each HTML file:  server-url.js  ->  config.js
   server-url.js is written automatically by the .bat file and
   contains the public ngrok address of your laptop server.
   ============================================================ */
(function () {
    // 1) Opened as a file (double-click)          -> local server  http://localhost:8080
    // 2) Opened from the server itself (ngrok link or localhost) -> same address, no setup needed
    // 3) Opened from GitHub Pages / another website -> the ngrok address saved in server-url.js
    var configured = String(window.SERVER_URL || '').replace(/\/+$/, '');
    var configuredHost = '';
    try { configuredHost = configured ? new URL(configured).host : ''; } catch (e) {}
    var servedByBackend = location.host === configuredHost ||
                          location.hostname === 'localhost' ||
                          location.hostname === '127.0.0.1';
    if (location.protocol === 'file:') {
        window.API_BASE = 'http://localhost:8080';
    } else if (servedByBackend) {
        window.API_BASE = location.origin;
    } else {
        window.API_BASE = configured;
    }

    if (!window.API_BASE) {
        console.error('Server address is not set. Run the .bat file once and upload server-url.js to GitHub.');
    }

    // Every request to our server automatically gets:
    //  1) ngrok-skip-browser-warning  -> removes the ngrok "Visit Site" warning page for API calls
    //  2) Authorization: Bearer <token> -> proves the user is logged in
    var originalFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
        var url = (typeof input === 'string') ? input : '';
        var isApi = !!window.API_BASE && url.indexOf(window.API_BASE) === 0;

        if (isApi) {
            init = Object.assign({}, init || {});
            var headers = new Headers(init.headers || {});
            headers.set('ngrok-skip-browser-warning', 'true');
            var token = localStorage.getItem('token');
            if (token) headers.set('Authorization', 'Bearer ' + token);
            init.headers = headers;
        }

        return originalFetch(input, init).then(function (res) {
            if (isApi && res.status === 401 && url.indexOf('/api/auth/login') === -1) {
                if (!window.__sessionExpired) {
                    window.__sessionExpired = true;
                    localStorage.clear();
                    alert('Your session has expired (or the server was restarted). Please login again.');
                    window.location.href = 'index.html';
                }
            }
            return res;
        });
    };
})();

// Escapes text before it is put inside innerHTML (stops a student typing <script> into a title).
function esc(value) {
    if (value === null || value === undefined) return '';
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// Opens an uploaded proof file. Uploads need the login token, so the file is fetched
// with the token and shown from a temporary browser address.
async function openProof(fileName) {
    var win = window.open('', '_blank');
    try {
        var res = await fetch(API_BASE + '/uploads/' + encodeURIComponent(fileName));
        if (!res.ok) throw new Error('HTTP ' + res.status);
        var blob = await res.blob();
        var blobUrl = URL.createObjectURL(blob);
        if (win) { win.location.href = blobUrl; } else { window.open(blobUrl, '_blank'); }
    } catch (e) {
        if (win) win.close();
        alert('Could not open the file: ' + e.message);
    }
}
