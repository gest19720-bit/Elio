(function () {
  const startedAt = new Date().toISOString();
  const events = [];
  const maxEvents = 300;
  const slowRequestMs = 500;

  function safeEndpoint(value) {
    try {
      const url = new URL(value, window.location.href);
      const path = url.pathname
        .replace(/[0-9a-f]{8}-[0-9a-f-]{27,}/gi, ':id')
        .replace(/\b\d{6,}\b/g, ':id');
      return `${url.origin}${path}`;
    } catch {
      return 'unknown';
    }
  }

  function record(type, details = {}) {
    events.push({ at: new Date().toISOString(), type, ...details });
    if (events.length > maxEvents) events.shift();
  }

  function safeMessage(value, maxLength = 240) {
    return String(value || 'Unknown error')
      .replace(/Bearer\s+\S+/gi, 'Bearer [redacted]')
      .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[email]')
      .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, '[token]')
      .slice(0, maxLength);
  }

  function render(message) {
    if (document.body.classList.contains('elio-ready')) return;
    document.body.classList.add('elio-ready');
    document.body.innerHTML = `<main class="main-content"><section class="card"><div class="empty"><div class="mascot">e</div><h3>Elio could not start.</h3><p>${message}</p><button class="btn btn-secondary" onclick="location.reload()" style="margin-top:18px">Try again</button></div></section></main>`;
  }

  function downloadReport() {
    const report = {
      app: 'Elio',
      version: 1,
      page: document.body.dataset.page || 'unknown',
      url: safeEndpoint(window.location.href),
      userAgent: navigator.userAgent,
      startedAt,
      downloadedAt: new Date().toISOString(),
      notes: 'Collected in this tab only. Request URLs omit query strings and fragments. No request or page content is recorded.',
      events
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = `elio-diagnostics-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
    link.click();
    URL.revokeObjectURL(objectUrl);
  }

  function addDownloadButton() {
    if (document.querySelector('[data-elio-diagnostics]')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.elioDiagnostics = 'true';
    button.textContent = 'Download diagnostics';
    button.setAttribute('aria-label', 'Download this tab’s Elio performance diagnostic report');
    button.title = 'Collect page timings and request failures locally, then download a report';
    button.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:10000;padding:9px 12px;border:1px solid #cbd5e1;border-radius:999px;background:#fff;color:#172033;font:600 12px/1.2 system-ui,sans-serif;box-shadow:0 3px 14px #17203322;cursor:pointer';
    button.addEventListener('click', downloadReport);
    document.body.append(button);
  }

  record('diagnostics_started', { page: document.body.dataset.page || 'unknown' });
  window.addEventListener('DOMContentLoaded', () => record('dom_content_loaded', { elapsedMs: Math.round(performance.now()) }), { once: true });
  window.addEventListener('load', () => {
    record('window_loaded', { elapsedMs: Math.round(performance.now()) });
    const navigation = performance.getEntriesByType('navigation')[0];
    if (navigation) {
      record('navigation_timing', {
        dnsMs: Math.round(navigation.domainLookupEnd - navigation.domainLookupStart),
        connectMs: Math.round(navigation.connectEnd - navigation.connectStart),
        responseMs: Math.round(navigation.responseStart - navigation.requestStart),
        domReadyMs: Math.round(navigation.domContentLoadedEventEnd),
        loadMs: Math.round(navigation.loadEventEnd)
      });
    }
  }, { once: true });

  window.addEventListener('error', event => {
    if (event.target && (event.target.src || event.target.href)) {
      record('resource_load_error', { endpoint: safeEndpoint(event.target.src || event.target.href) });
      return;
    }
    const filename = event.filename ? safeEndpoint(event.filename) : 'inline';
    record('javascript_error', { filename, line: event.lineno || null, message: safeMessage(event.message) });
    if (event.filename && /app\.js|supabase\.js|vendor\/supabase/i.test(event.filename)) {
      window.elioBootFailed(event.error || new Error(event.message || 'The application module failed to execute.'));
    }
  });

  window.addEventListener('unhandledrejection', event => {
    const reason = event.reason;
    record('unhandled_rejection', { message: safeMessage(reason?.message || reason) });
    window.elioBootFailed(reason || new Error('The application module rejected during startup.'));
  });

  if (typeof PerformanceObserver !== 'undefined') {
    try {
      const longTaskObserver = new PerformanceObserver(list => {
        for (const entry of list.getEntries()) record('long_task', { durationMs: Math.round(entry.duration), startMs: Math.round(entry.startTime) });
      });
      longTaskObserver.observe({ type: 'longtask', buffered: true });
    } catch { record('long_task_observer_unavailable'); }

    try {
      const eventObserver = new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          if (entry.duration >= 80) record('slow_interaction', { event: entry.name, durationMs: Math.round(entry.duration), startMs: Math.round(entry.startTime) });
        }
      });
      eventObserver.observe({ type: 'event', buffered: true, durationThreshold: 80 });
    } catch { record('interaction_observer_unavailable'); }
  }

  if (typeof window.fetch === 'function') {
    const originalFetch = window.fetch.bind(window);
    window.fetch = async function (...args) {
      const request = args[0];
      const requestUrl = typeof request === 'string' || request instanceof URL ? request : request?.url;
      const endpoint = safeEndpoint(requestUrl || 'unknown');
      const started = performance.now();
      try {
        const response = await originalFetch(...args);
        const durationMs = Math.round(performance.now() - started);
        if (!response.ok || durationMs >= slowRequestMs) {
          record('fetch_response', { endpoint, status: response.status, durationMs });
        }
        return response;
      } catch (error) {
        record('fetch_failure', { endpoint, durationMs: Math.round(performance.now() - started), message: safeMessage(error?.message || 'Request failed', 180) });
        throw error;
      }
    };
  }

  window.elioBootFailed = error => {
    const detail = error?.message ? ` Startup error: ${safeMessage(error.message)}` : '';
    record('app_startup_failed', { message: safeMessage(error?.message) });
    render(`The app module could not load (startup check v5).${detail} Download diagnostics to capture timing and request details.`);
    addDownloadButton();
  };

  const readyObserver = new MutationObserver(() => {
    if (!document.body.classList.contains('elio-ready')) return;
    record('app_shell_ready', { elapsedMs: Math.round(performance.now()) });
    readyObserver.disconnect();
    addDownloadButton();
  });
  readyObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });

  try {
    const importStarted = performance.now();
    import(new URL('./app.js', window.location.href).href).then(
      () => record('app_module_loaded', { durationMs: Math.round(performance.now() - importStarted) }),
      window.elioBootFailed
    );
  } catch (error) {
    window.elioBootFailed(error);
  }

  window.setTimeout(() => {
    if (!document.body.classList.contains('elio-ready')) {
      record('startup_watchdog_fired', { elapsedMs: Math.round(performance.now()) });
      render('Elio is still waiting for its startup code. Download diagnostics to capture the first slow or failed request.');
      addDownloadButton();
    }
  }, 16000);
}());
