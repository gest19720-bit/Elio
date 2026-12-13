// ELIO — In-page guide: banner nudge, help panel, and the spotlight tour.
//
// Tour engine, the way professional apps do it:
//   · One dimmed stage — a transparent rounded "cutout" whose giant
//     box-shadow dims the rest of the page, with a breathing ring.
//   · A coachmark card that flips and clamps around its target with a
//     caret pointing at it, and glides between steps.
//   · Repositioning is cheap: scroll/resize only recompute geometry in a
//     rAF — content re-renders only when the step changes.
//   · The page stays scrollable during the tour (the spotlight follows);
//     only the welcome/completion modals lock scrolling.
//   · Keyboard: ← → to move between steps, Esc to exit, focus trapped in
//     the card. Honors prefers-reduced-motion for scroll and animation.
//
// Persistence keeps the `elio-guide:` localStorage schema so returning
// users keep their progress.

const STORAGE_PREFIX = 'elio-guide:';
const GAP = 14;             // card distance from its target
const EDGE = 16;            // minimum card distance to the viewport edge
const SPOT_PAD = 10;        // spotlight padding around the target
const MOBILE_BREAKPOINT = 900;

const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[char]));

const GUIDE_PAGES = {
  dashboard: {
    title: 'Dashboard',
    what: 'A calm daily picture of what needs you — and what can wait.',
    how: 'Start with the Daily Brief, open anything that needs a decision, then use the rail to move into the work.',
    tip: 'Check the dashboard first each day. Elio will not send or change anything important without an approval.',
    steps: [
      { target: '.sidebar .nav', title: 'Your workspace rail', body: 'Every part of Elio lives here: metrics, customers, tasks, approvals, and Ask Elio. You can always come back to the dashboard.' },
      { target: '.brief-card', title: 'Elio Daily Brief', body: 'This is the first place to look. It is built from your real workspace — not a generic checklist.' },
      { target: '.metric-grid', title: 'A quick pulse', body: 'These numbers show attention, active work, and what you finished today. Use them to decide where to spend time.' },
      { target: '[data-guide="attention"]', title: 'Needs your attention', body: 'Follow-ups, overdue tasks, and waiting approvals appear here. Open the item, decide, then move on.' },
      { target: '.page-header', title: 'Replay this guide anytime', body: 'Open Guide in the rail — or Menu on a phone — on any page for a short tour and a few efficient habits.' }
    ]
  },
  metrics: {
    title: 'Metrics',
    what: 'A bounded read of what is actually in your workspace — not estimated finances.',
    how: 'Pick a date range, scan the KPIs, then follow Elio’s take into tasks, products, or customers.',
    tip: 'If revenue looks unavailable, that is honest: connect an approved financial source rather than guessing.',
    steps: [
      { target: '.page-header', title: 'Business metrics', body: 'This screen explains what moved in a period you choose. Totals stay tied to records Elio can see.' },
      { target: '[data-metrics-range]', title: 'Choose a period', body: 'Today, 30 days, or a custom range. Refresh after you add customers, products, or tasks.' },
      { target: '.metrics-kpis, .metric-grid', title: 'What is moving', body: 'Sales, customers, tasks, and stock come from your catalog and CRM — not invented charts.' }
    ]
  },
  marketing: {
    title: 'Marketing',
    what: 'Decision support from customers, catalog sales, and last-contact dates you already keep.',
    how: 'Read the insights, pick one opportunity, then prepare a follow-up or campaign step for approval.',
    tip: 'Promote what the catalog already proves, then re-engage quiet customers — do not invent a new audience first.',
    steps: [
      { target: '.page-header', title: 'Marketing without guesswork', body: 'Elio only suggests moves that your workspace can support. Gaps are labeled, not filled in.' },
      { target: '[data-marketing-range]', title: 'Customer period', body: 'Acquisition follows this range. Product performance uses lifetime catalog totals until dated orders exist.' },
      { target: '.marketing-insights, .insight-card', title: 'Insights with reasons', body: 'Each note includes the signal behind it. Use that to choose one test, not ten campaigns.' }
    ]
  },
  tasks: {
    title: 'Tasks',
    what: 'A simple list for the small, important work that should not live in your head.',
    how: 'Create a task with a due date and priority, then update status as you go. Search and filter when the list grows.',
    tip: 'Keep titles as next actions (“Call Maya about the quote”), not vague topics.',
    steps: [
      { target: '.page-header', title: 'Keep work moving', body: 'Tasks are for follow-through. Approvals are for decisions. Activity is the record of what happened.' },
      { target: '[data-add-task]', title: 'New task', body: 'Give it a clear next step, a priority, and a due date if it has one. You can change status from the table.' },
      { target: '.toolbar', title: 'Find the right row', body: 'Search by wording or filter by status when you only want what is waiting or overdue.' }
    ]
  },
  approvals: {
    title: 'Approvals',
    what: 'Elio prepares. You decide. Nothing important is sent without this step.',
    how: 'Read the draft, edit the related work if needed, then approve or reject. The outcome is logged in Activity.',
    tip: 'Treat pending items as your inbox. Clearing them is how Elio stays trustworthy.',
    steps: [
      { target: '.page-header', title: 'Your decision desk', body: 'Follow-up drafts and proposed actions wait here until you say yes or no.' },
      { target: '#app-content .card', title: 'Review, then decide', body: 'Approve & send completes the request. Reject stops it. Either way, Elio will not act behind you.' }
    ]
  },
  activity: {
    title: 'Activity',
    what: 'A clear timeline of what you, Elio, and the system have done.',
    how: 'Scan recent actions when you need to remember who changed what. Open the related page if you need to continue the work.',
    tip: 'If something looks unexpected, the actor badge tells you whether it was you, Elio, or the system.',
    steps: [
      { target: '.page-header', title: 'A quiet audit trail', body: 'Every meaningful change can land here so you do not have to reconstruct the week from memory.' },
      { target: '#app-content .card', title: 'What happened', body: 'Each row is an action, a time, and who did it. Use it to confirm that approvals and updates actually landed.' }
    ]
  },
  customers: {
    title: 'Customers',
    what: 'Relationships in one place — people, status, last contact, and the next note.',
    how: 'Add a customer or lead, keep notes current, then use Prepare follow-up. Elio drafts; you still approve before anything is sent.',
    tip: 'When someone goes quiet, mark Needs Follow-Up so the dashboard can surface them.',
    steps: [
      { target: '.page-header', title: 'People, not a pile of threads', body: 'Customers and leads share this list so the next useful note is never trapped in another tool.' },
      { target: '[data-add-customer]', title: 'Add someone', body: 'Start with a name. Email, company, and notes make follow-ups more precise later.' },
      { target: '[data-add-lead]', title: 'Capture a lead', body: 'Leads sit in the same table with a distinct status so you can promote them when they become customers.' },
      { target: '.toolbar', title: 'Search and status', body: 'Filter to Needs Follow-Up when you have a short window and want the next conversation, not the whole list.' }
    ]
  },
  products: {
    title: 'Products',
    what: 'Catalog, stock, cost, and recorded sales in one calm place.',
    how: 'Add products with stock and prices, then keep sales counts current so Metrics and Marketing have something true to read.',
    tip: 'Update stock when you sell. Low-stock badges are how Elio asks you to reorder before you run out.',
    steps: [
      { target: '.page-header', title: 'Your catalog', body: 'Each product holds stock, cost, selling price, and recorded units sold.' },
      { target: '[data-add-product]', title: 'Add a product', body: 'Name it, set cost and price, and record current stock. Margins are calculated for you.' },
      { target: '.product-summary, .metric-grid', title: 'Stock and sales at a glance', body: 'These tiles summarize the catalog so you do not have to add it up yourself.' }
    ]
  },
  workflows: {
    title: 'Workflows',
    what: 'Simple routines for work you repeat — still bounded by approval before anything changes outside Elio.',
    how: 'Connect Google Workspace when you are ready, then activate a template to record that you want it. Automatic sending is not on in this MVP.',
    tip: 'Start with a read-only recipe (inbox or calendar review) before asking Elio to write anything external.',
    steps: [
      { target: '.page-header', title: 'Routines, not surprises', body: 'Templates remember how you like work to run. They do not silently email customers.' },
      { target: '#app-content .card', title: 'Activation is a preference', body: 'Turning a template on records that you want it. External changes still wait for a connection and an approval.' }
    ]
  },
  connections: {
    title: 'Connections',
    what: 'Google Workspace apps through Composio, starting with read-only access.',
    how: 'Connect Gmail, Calendar, or Sheets, approve access, return here, then discover tools. Writes stay off until an approved workflow exists.',
    tip: 'Allow pop-ups for the authorization tab, then refresh statuses when you come back.',
    steps: [
      { target: '.page-header', title: 'Connect the tools you already use', body: 'Credentials stay server-side. Elio starts by reading, not sending.' },
      { target: '[data-workspace-app]', title: 'One app at a time', body: 'Connect, then discover read-only tools. Destructive or write tool names are rejected server-side.' }
    ]
  },
  mcp: {
    title: 'MCP',
    what: 'A controlled way for trusted clients to use Elio’s tools without getting a free pass to your business.',
    how: 'Copy the endpoint, create a client token, and keep write capabilities off until you explicitly allow them.',
    tip: 'Save a new token immediately — Elio stores only a hash and cannot show it again.',
    steps: [
      { target: '.page-header', title: 'MCP dashboard', body: 'This is infrastructure for assistants and clients you trust, not a second copy of your workspace.' },
      { target: '[data-new-mcp-client], [data-copy-endpoint]', title: 'Tokens and the endpoint', body: 'Create a read-only token for a named app. Revoke it from here if that client should stop.' }
    ]
  },
  assistant: {
    title: 'Ask Elio',
    what: 'A calm place to ask what is happening in your workspace and what to do next.',
    how: 'Use a suggested prompt or type a specific question. Answers are grounded in live data and will not send messages for you.',
    tip: 'Ask one concrete question (“Which customers need a follow-up?”) rather than a vague “help me grow.”',
    steps: [
      { target: '.assistant-hero, .brief-card', title: 'Quiet intelligence', body: 'Elio reads customers, tasks, approvals, and activity, then explains the next useful step.' },
      { target: '.assistant-chips', title: 'Try a prompt', body: 'These questions are a good starting shape. You can edit them before you ask.' },
      { target: '.assistant-composer', title: 'Your question', body: 'Nothing is sent or changed from this box. If a draft is needed, it still goes through Approvals.' }
    ]
  },
  settings: {
    title: 'Settings',
    what: 'How Elio should speak and how much help it should offer your business.',
    how: 'Keep the profile current — name, industry, size, tone, and automation level — then save. Suggestions follow these preferences.',
    tip: 'Assisted is the calm default: Elio prepares, you approve. Fully automated sending is not how Elio works today.',
    steps: [
      { target: '.page-header', title: 'Shape the fit', body: 'These details help drafts and suggestions sound like your business instead of a generic template.' },
      { target: '[data-settings]', title: 'Business profile', body: 'Save after you change tone or automation level so follow-ups pick up the new preference.' }
    ]
  }
};

let userId = '';
let page = '';
let tour = null;
let observer = null;

/* =========================================================
   Persistence — same schema as before, so state survives
   ========================================================= */

function storageKey() {
  return STORAGE_PREFIX + (userId || 'anon');
}

function loadState() {
  try {
    const raw = localStorage.getItem(storageKey());
    const parsed = raw ? JSON.parse(raw) : {};
    return { introDone: Boolean(parsed.introDone), pages: parsed.pages && typeof parsed.pages === 'object' ? parsed.pages : {} };
  } catch {
    return { introDone: false, pages: {} };
  }
}

function saveState(next) {
  localStorage.setItem(storageKey(), JSON.stringify(next));
}

function pageState() {
  const state = loadState();
  return state.pages[page] || { bannerDismissed: false, tourDone: false };
}

function patchPage(partial) {
  const state = loadState();
  state.pages[page] = { ...pageState(), ...partial };
  saveState(state);
}

function content() {
  return GUIDE_PAGES[page] || null;
}

/* =========================================================
   Element helpers
   ========================================================= */

function visible(el) {
  if (!el || !el.isConnected) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 2 && rect.height > 2;
}

function queryTarget(selector) {
  if (!selector) return null;
  const nodes = [...document.querySelectorAll(selector)];
  return nodes.find(visible) || null;
}

function resolveSteps(entry) {
  return (entry?.steps || []).map(step => ({ ...step, el: queryTarget(step.target) })).filter(step => step.el || step.optional);
}

function modalOpen() {
  return Boolean(document.querySelector('.modal-backdrop'));
}

function reduceMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function focusables(root) {
  return [...root.querySelectorAll('a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])')]
    .filter(el => !el.hidden && el.getClientRects().length);
}

function bindTrap(root, onEscape) {
  const handler = event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onEscape();
      return;
    }
    if (event.key !== 'Tab') return;
    const controls = focusables(root);
    if (!controls.length) return;
    const first = controls[0];
    const last = controls[controls.length - 1];
    const active = document.activeElement;
    if (!root.contains(active)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    } else if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  };
  document.addEventListener('keydown', handler);
  return () => document.removeEventListener('keydown', handler);
}

function lockScroll() {
  document.body.style.overflow = 'hidden';
}

function unlockScroll() {
  if (document.querySelector('.guide-layer, .guide-panel-layer, .modal-backdrop, .menu-sheet.open')) return;
  document.body.style.overflow = '';
}

/* =========================================================
   Rail entry — the "Guide" control in the sidebar and menu
   ========================================================= */

function navMarkup() {
  return `<span class="nav-icon" aria-hidden="true">?</span>Guide`;
}

function ensureNavControls() {
  const sidebar = document.querySelector('.sidebar');
  const settings = sidebar?.querySelector('[data-nav="settings"]');
  if (sidebar && settings && !sidebar.querySelector('[data-guide-open]')) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'nav';
    button.dataset.guideOpen = 'true';
    button.setAttribute('aria-haspopup', 'dialog');
    button.innerHTML = navMarkup();
    settings.before(button);
  }
  const grid = document.querySelector('.menu-grid');
  if (grid && !grid.querySelector('[data-guide-open]')) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'nav';
    button.dataset.guideOpen = 'true';
    button.setAttribute('aria-haspopup', 'dialog');
    button.innerHTML = navMarkup();
    const settingsLink = grid.querySelector('[data-nav="settings"]');
    if (settingsLink) settingsLink.before(button);
    else grid.append(button);
  }
  document.querySelectorAll('[data-guide-open]').forEach(el => {
    if (el.dataset.guideBound) return;
    el.dataset.guideBound = 'true';
    el.addEventListener('click', event => {
      event.preventDefault();
      openPanel();
    });
  });
}

/* =========================================================
   Banner — the in-flow nudge under the page header
   ========================================================= */

function shouldShowBanner() {
  const entry = content();
  if (!entry) return false;
  if (tour) return false;
  if (document.querySelector('.guide-layer, .guide-panel-layer')) return false;
  const local = pageState();
  if (local.bannerDismissed || local.tourDone) return false;
  if (page === 'dashboard' && !loadState().introDone) return false;
  return true;
}

function removeBanner() {
  document.querySelector('[data-guide-banner]')?.remove();
}

function placeBanner() {
  removeBanner();
  if (!shouldShowBanner()) return;
  const entry = content();
  const header = document.querySelector('#app-content .page-header');
  if (!header || !entry) return;
  const banner = document.createElement('aside');
  banner.className = 'guide-banner';
  banner.dataset.guideBanner = 'true';
  banner.innerHTML = `<div class="mascot" aria-hidden="true">e</div>
    <div class="guide-banner-copy">
      <span class="eyebrow">Guide</span>
      <h3>New to ${esc(entry.title)}?</h3>
      <p>${esc(entry.what)}</p>
      <span class="guide-meta-chip" style="margin-top:8px">${entry.steps.length} quick steps</span>
    </div>
    <div class="guide-banner-actions">
      <button type="button" class="btn btn-primary" data-guide-start-tour>Show me around</button>
      <button type="button" class="btn btn-quiet" data-guide-dismiss-banner>Dismiss</button>
    </div>`;
  header.after(banner);
  banner.querySelector('[data-guide-start-tour]').onclick = () => startTour();
  banner.querySelector('[data-guide-dismiss-banner]').onclick = () => {
    patchPage({ bannerDismissed: true });
    removeBanner();
  };
}

/* =========================================================
   Help panel — opened from Guide in the rail
   ========================================================= */

function closePanel() {
  document.querySelector('.guide-panel-layer')?._release?.();
  document.querySelector('.guide-panel-layer')?.remove();
  unlockScroll();
}

function closeMobileMenu() {
  const toggle = document.querySelector('[data-menu-toggle]');
  if (toggle?.getAttribute('aria-expanded') === 'true') document.querySelector('.menu-sheet [data-menu-close]')?.click();
}

function openPanel() {
  if (tour) stopTour({ skipped: true });
  closePanel();
  closeMobileMenu();
  const entry = content();
  const layer = document.createElement('div');
  layer.className = 'guide-panel-layer';
  layer.innerHTML = `<div class="guide-panel-backdrop" data-guide-panel-close></div>
    <aside class="guide-panel" role="dialog" aria-modal="true" aria-labelledby="guide-panel-title">
      <div class="guide-panel-head">
        <div class="mascot" aria-hidden="true">e</div>
        <div class="guide-panel-heading">
          <span class="eyebrow">Guide</span>
          <h2 id="guide-panel-title">${entry ? esc(entry.title) : 'Elio'}</h2>
          <p>A short orientation so this screen stays easy to use.</p>
        </div>
        <button type="button" class="guide-panel-close" data-guide-panel-close aria-label="Close">×</button>
      </div>
      ${entry ? `<div class="guide-panel-body">
        <section><h3>What this is</h3><p>${esc(entry.what)}</p></section>
        <section><h3>How to use it</h3><p>${esc(entry.how)}</p></section>
        <section><h3>Work efficiently</h3><p>${esc(entry.tip)}</p></section>
      </div>
      <div class="guide-panel-meta">
        <span class="guide-meta-chip">${entry.steps.length} steps</span>
        <span class="guide-meta-chip">Under a minute</span>
      </div>
      <div class="guide-panel-actions">
        <button type="button" class="btn btn-secondary" data-guide-panel-close>Close</button>
        <button type="button" class="btn btn-primary" data-guide-start-tour>Start tour</button>
      </div>` : `<p>This page does not have a guided tour yet.</p>`}
    </aside>`;
  document.body.append(layer);
  lockScroll();
  const panel = layer.querySelector('.guide-panel');
  const release = bindTrap(panel, closePanel);
  layer._release = release;
  layer.querySelectorAll('[data-guide-panel-close]').forEach(el => el.addEventListener('click', () => {
    release();
    closePanel();
  }));
  layer.querySelector('[data-guide-start-tour]')?.addEventListener('click', () => {
    release();
    closePanel();
    startTour();
  });
  focusables(panel)[0]?.focus();
}

/* =========================================================
   Tour engine — stage, spotlight cutout, coachmark card
   ========================================================= */

function schedulePosition() {
  if (!tour || tour.raf) return;
  tour.raf = requestAnimationFrame(() => {
    if (!tour) return;
    tour.raf = 0;
    positionTour();
  });
}

function onTourKey(event) {
  if (!tour || tour.done) return;
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.key === 'ArrowRight') {
    event.preventDefault();
    advanceStep(1);
  } else if (event.key === 'ArrowLeft') {
    event.preventDefault();
    advanceStep(-1);
  }
}

function startTour() {
  const entry = content();
  if (!entry || tour || modalOpen()) return;
  closePanel();
  removeBanner();
  const steps = resolveSteps(entry);
  if (!steps.length) {
    patchPage({ bannerDismissed: true, tourDone: true });
    if (page === 'dashboard') saveState({ ...loadState(), introDone: true });
    openPanel();
    return;
  }
  const root = document.createElement('div');
  root.className = 'guide-layer';
  root.innerHTML = `<div class="guide-blocker" aria-hidden="true"></div>
    <div class="guide-spotlight guide-spotlight--instant" aria-hidden="true"></div>
    <div class="guide-card" role="dialog" aria-modal="true" aria-live="polite"></div>`;
  document.body.append(root);
  const card = root.querySelector('.guide-card');
  tour = {
    root,
    card,
    spot: root.querySelector('.guide-spotlight'),
    steps,
    index: 0,
    raf: 0,
    done: false,
    release: bindTrap(card, () => stopTour(tour?.done ? { completed: true } : { skipped: true }))
  };
  card.addEventListener('click', onCardClick);
  window.addEventListener('resize', schedulePosition);
  window.addEventListener('scroll', schedulePosition, true);
  document.addEventListener('keydown', onTourKey);
  renderStep();
}

function onCardClick(event) {
  if (!tour) return;
  const button = event.target.closest('[data-guide-skip],[data-guide-back],[data-guide-next],[data-guide-finish]');
  if (!button) return;
  if ('guideSkip' in button.dataset) stopTour({ skipped: true });
  else if ('guideBack' in button.dataset) advanceStep(-1);
  else if ('guideFinish' in button.dataset) stopTour({ completed: true });
  else advanceStep(1);
}

function advanceStep(direction) {
  if (!tour || tour.done) return;
  if (direction > 0 && tour.index === tour.steps.length - 1) {
    renderDone();
    return;
  }
  const next = tour.index + direction;
  if (next < 0 || next >= tour.steps.length) return;
  tour.index = next;
  renderStep();
}

function renderStep() {
  if (!tour || tour.done) return;
  const usable = tour.steps.filter(step => visible(step.el) || visible(queryTarget(step.target)));
  if (!usable.length) {
    stopTour({ completed: true });
    return;
  }
  if (tour.index >= usable.length) tour.index = usable.length - 1;
  const step = (tour.steps = usable)[tour.index];
  step.el = queryTarget(step.target) || step.el;
  if (!visible(step.el)) {
    tour.index += 1;
    if (tour.index >= usable.length) {
      stopTour({ completed: true });
      return;
    }
    renderStep();
    return;
  }

  // Bring the target into view only when it is off-screen, then let the
  // scroll-driven repositioning keep spotlight and card glued to it.
  const rect = step.el.getBoundingClientRect();
  if (rect.top < 0 || rect.bottom > window.innerHeight) {
    step.el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: reduceMotion() ? 'auto' : 'smooth' });
  }

  const total = usable.length;
  const last = tour.index === total - 1;
  const card = tour.card;
  card.className = 'guide-card';
  delete card.dataset.caret;
  delete card.dataset.single;
  if (total === 1) card.dataset.single = 'true';
  card.innerHTML = `
    <button type="button" class="guide-card-skip" data-guide-skip aria-label="Skip tour">×</button>
    <span class="eyebrow">Step ${tour.index + 1} of ${total}</span>
    <h2>${esc(step.title)}</h2>
    <p>${esc(step.body)}</p>
    <div class="guide-card-foot">
      <span class="stepper" aria-hidden="true">${Array.from({ length: total }, (_, i) => `<i class="step-dot${i === tour.index ? ' active' : ''}"></i>`).join('')}</span>
      <span class="guide-card-nav">
        <button type="button" class="btn btn-secondary" data-guide-back ${tour.index === 0 ? 'disabled' : ''}>Back</button>
        <button type="button" class="btn btn-primary" data-guide-next>${last ? 'Done' : 'Next'}</button>
      </span>
    </div>`;
  card.classList.add('guide-card--enter');
  card.querySelector('[data-guide-next]').focus();
  requestAnimationFrame(() => {
    if (!tour) return;
    positionTour();
    // First placement snaps; later ones glide.
    if (tour.spot.classList.contains('guide-spotlight--instant')) {
      requestAnimationFrame(() => tour?.spot.classList.remove('guide-spotlight--instant'));
    }
  });
}

function positionTour() {
  if (!tour || tour.done) return;
  const step = tour.steps[tour.index];
  if (!step) return;
  step.el = queryTarget(step.target) || step.el;
  if (!visible(step.el)) {
    renderStep();
    return;
  }
  const { card, spot } = tour;
  const rect = step.el.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const mobile = vw <= MOBILE_BREAKPOINT;

  // Spotlight cutout around the target, clamped inside the viewport.
  const spotTop = clamp(rect.top - SPOT_PAD, 8, vh - 8);
  const spotLeft = clamp(rect.left - SPOT_PAD, 8, vw - 8);
  const spotWidth = clamp(rect.width + SPOT_PAD * 2, 24, vw - spotLeft - 8);
  const spotHeight = clamp(rect.height + SPOT_PAD * 2, 24, vh - spotTop - 8);
  spot.style.top = `${spotTop}px`;
  spot.style.left = `${spotLeft}px`;
  spot.style.width = `${spotWidth}px`;
  spot.style.height = `${spotHeight}px`;

  if (mobile) {
    // Bottom sheet: full width, above the tab bar, no caret.
    const nav = document.querySelector('.bottom-nav');
    const navHeight = nav ? nav.offsetHeight : 0;
    card.style.top = 'auto';
    card.style.left = '14px';
    card.style.right = '14px';
    card.style.bottom = `${navHeight + 14}px`;
    card.dataset.caret = 'none';
    return;
  }

  card.style.right = 'auto';
  card.style.bottom = 'auto';
  const cardWidth = card.offsetWidth;
  const cardHeight = card.offsetHeight;
  const targetCenterX = rect.left + rect.width / 2;
  const targetCenterY = rect.top + rect.height / 2;

  // Prefer below, then above, then the wider side; fall back to centered
  // when the target fills the viewport and nothing fits around it.
  let placement;
  if (vh - rect.bottom >= cardHeight + GAP + EDGE) placement = 'bottom';
  else if (rect.top >= cardHeight + GAP + EDGE) placement = 'top';
  else if (vw - rect.right >= cardWidth + GAP + EDGE) placement = 'right';
  else if (rect.left >= cardWidth + GAP + EDGE) placement = 'left';
  else placement = 'center';

  let cardTop = 0;
  let cardLeft = 0;
  let caretX = cardWidth / 2;
  let caretY = cardHeight / 2;

  if (placement === 'bottom' || placement === 'top') {
    cardLeft = clamp(targetCenterX - cardWidth / 2, EDGE, vw - cardWidth - EDGE);
    caretX = clamp(targetCenterX - cardLeft, 22, cardWidth - 22);
    cardTop = placement === 'bottom' ? rect.bottom + GAP : rect.top - GAP - cardHeight;
    cardTop = clamp(cardTop, 8, vh - cardHeight - 8);
  } else if (placement === 'right' || placement === 'left') {
    cardTop = clamp(targetCenterY - cardHeight / 2, EDGE, vh - cardHeight - EDGE);
    caretY = clamp(targetCenterY - cardTop, 22, cardHeight - 22);
    cardLeft = placement === 'right' ? rect.right + GAP : rect.left - GAP - cardWidth;
    cardLeft = clamp(cardLeft, EDGE, vw - cardWidth - EDGE);
  } else {
    cardTop = (vh - cardHeight) / 2;
    cardLeft = (vw - cardWidth) / 2;
  }

  card.style.top = `${Math.round(cardTop)}px`;
  card.style.left = `${Math.round(cardLeft)}px`;
  card.style.setProperty('--caret-x', `${Math.round(caretX)}px`);
  card.style.setProperty('--caret-y', `${Math.round(caretY)}px`);
  card.dataset.caret = placement;
}

function renderDone() {
  if (!tour) return;
  tour.done = true;
  tour.spot.classList.add('guide-spotlight--hide');
  const card = tour.card;
  card.className = 'guide-card guide-card--modal guide-card--enter';
  card.removeAttribute('data-caret');
  card.removeAttribute('data-single');
  card.style.top = '';
  card.style.left = '';
  card.style.right = '';
  card.style.bottom = '';
  card.style.removeProperty('--caret-x');
  card.style.removeProperty('--caret-y');
  card.innerHTML = `
    <span class="guide-done-check" aria-hidden="true">✓</span>
    <span class="eyebrow">Tour complete</span>
    <h2>You’re all set</h2>
    <p>That’s the quick tour of ${esc(content()?.title || 'Elio')}. Replay it anytime — Guide lives in the rail.</p>
    <div class="guide-card-foot--center">
      <button type="button" class="btn btn-primary" data-guide-finish>Got it</button>
    </div>`;
  tour.root.classList.add('guide-layer--plain');
  card.querySelector('[data-guide-finish]').focus();
}

function stopTour({ completed = false, skipped = false } = {}) {
  if (!tour) return;
  const done = tour.done || completed;
  tour.release?.();
  tour.card.removeEventListener('click', onCardClick);
  window.removeEventListener('resize', schedulePosition);
  window.removeEventListener('scroll', schedulePosition, true);
  document.removeEventListener('keydown', onTourKey);
  tour.root.remove();
  tour = null;
  unlockScroll();
  const state = loadState();
  if (page === 'dashboard') state.introDone = true;
  state.pages[page] = { ...pageState(), bannerDismissed: true, tourDone: done || pageState().tourDone };
  saveState(state);
}

/* =========================================================
   Welcome — first-visit modal on the dashboard
   ========================================================= */

function showWelcome() {
  if (tour || modalOpen() || loadState().introDone) return;
  closePanel();
  removeBanner();
  const entry = content();
  const root = document.createElement('div');
  root.className = 'guide-layer guide-layer--plain';
  root.innerHTML = `<div class="guide-blocker" aria-hidden="true"></div>
    <div class="guide-card guide-card--modal guide-card--enter" role="dialog" aria-modal="true" aria-labelledby="guide-welcome-title">
      <div class="guide-modal-mascot" aria-hidden="true">e</div>
      <span class="eyebrow">Welcome to Elio</span>
      <h2 id="guide-welcome-title">Let’s walk through your dashboard.</h2>
      <p>A short tour of this screen — then you can replay a guide on any page whenever you need it.</p>
      <div class="guide-meta">
        <span class="guide-meta-chip">${entry ? entry.steps.length : 5} steps</span>
        <span class="guide-meta-chip">Under a minute</span>
      </div>
      <div class="guide-welcome-actions">
        <button type="button" class="btn btn-quiet" data-guide-skip>Skip for now</button>
        <button type="button" class="btn btn-primary" data-guide-begin>Start the tour</button>
      </div>
      <small class="guide-hint">← → to move between steps · Esc to exit</small>
    </div>`;
  document.body.append(root);
  lockScroll();
  const card = root.querySelector('.guide-card');
  const finish = () => {
    release();
    root.remove();
    unlockScroll();
    const state = loadState();
    state.introDone = true;
    saveState(state);
    placeBanner();
  };
  const begin = () => {
    release();
    root.remove();
    unlockScroll();
    startTour();
  };
  const release = bindTrap(card, finish);
  card.addEventListener('click', event => {
    const button = event.target.closest('[data-guide-skip],[data-guide-begin]');
    if (!button) return;
    if ('guideBegin' in button.dataset) begin();
    else finish();
  });
  card.querySelector('[data-guide-begin]').focus();
}

/* =========================================================
   Mount points
   ========================================================= */

export function refreshGuide() {
  if (!userId) return;
  ensureNavControls();
  if (tour) {
    schedulePosition();
    return;
  }
  placeBanner();
}

export function mountGuide({ page: currentPage, userId: id }) {
  userId = id || 'anon';
  page = currentPage || document.body.dataset.page || '';
  ensureNavControls();
  observer?.disconnect();
  const host = document.querySelector('#app-content');
  if (host) {
    observer = new MutationObserver(() => {
      if (tour) return;
      placeBanner();
    });
    observer.observe(host, { childList: true });
  }
  if (page === 'dashboard' && !loadState().introDone) showWelcome();
  else placeBanner();
}
