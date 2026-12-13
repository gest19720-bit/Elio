import { supabase } from './supabase-client.js';

const root = document.querySelector('#admin-root');
const isAdmin = user => {
  const metadata = user?.app_metadata || {};
  return metadata.role === 'admin' || Array.isArray(metadata.roles) && metadata.roles.includes('admin');
};
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#039;' }[character]));
const formatDate = value => value ? new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value)) : '—';
const formatDelta = value => `${Number(value || 0).toLocaleString()} in the last 7 days`;

function redirectAway(destination) {
  window.location.replace(destination);
}

function renderError(title, message) {
  root.className = 'admin-error';
  root.innerHTML = `<h1>${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p>`;
}

function renderDashboard(data, user) {
  const waitlist = data.waitlist || {};
  const users = data.users || {};
  const businesses = data.businesses || {};
  const waitlistRows = (data.recent_waitlist || []).map(row => `<li><div><strong>${escapeHtml(row.full_name)}</strong><span>${escapeHtml(row.business_name)} · ${escapeHtml(row.email)}</span></div><time datetime="${escapeHtml(row.created_at)}">${formatDate(row.created_at)}</time></li>`).join('');
  const businessRows = (data.recent_businesses || []).map(row => `<li><div><strong>${escapeHtml(row.name)}</strong><span>${escapeHtml(row.industry || 'Industry not set')} · ${escapeHtml(row.owner_email || 'Owner email unavailable')}</span></div><time datetime="${escapeHtml(row.created_at)}">${formatDate(row.created_at)}</time></li>`).join('');
  root.className = 'admin-shell';
  root.innerHTML = `<header class="admin-topbar"><div><p class="admin-kicker">Private operations</p><h1 class="admin-title">Elio control room</h1><p class="admin-subtitle">A quiet view of platform health and onboarding activity. This surface is available to authorized Elio operators only.</p></div><div class="admin-actions"><button class="admin-button" data-refresh type="button">Refresh data</button><button class="admin-button" data-logout type="button">Sign out</button></div></header><section class="admin-grid" aria-label="Platform overview"><article class="admin-card admin-metric"><span class="admin-metric-label">Waitlist members</span><strong>${Number(waitlist.total || 0).toLocaleString()}</strong><small>${formatDelta(waitlist.last_7_days)}</small></article><article class="admin-card admin-metric"><span class="admin-metric-label">Registered users</span><strong>${Number(users.total || 0).toLocaleString()}</strong><small>${formatDelta(users.last_7_days)}</small></article><article class="admin-card admin-metric"><span class="admin-metric-label">Businesses onboarded</span><strong>${Number(businesses.total || 0).toLocaleString()}</strong><small>${formatDelta(businesses.last_7_days)}</small></article></section><section class="admin-columns"><article class="admin-card admin-section"><h2>Recent waitlist activity</h2>${waitlistRows ? `<ul class="admin-list">${waitlistRows}</ul>` : '<p>No waitlist activity yet.</p>'}</article><article class="admin-card admin-section"><h2>Recent businesses</h2>${businessRows ? `<ul class="admin-list">${businessRows}</ul>` : '<p>No businesses onboarded yet.</p>'}</article></section>`;
  root.querySelector('[data-refresh]').addEventListener('click', load);
  root.querySelector('[data-logout]').addEventListener('click', async () => { await supabase.auth.signOut(); redirectAway('login.html'); });
  document.title = `Operations · ${user.email || 'Elio'}`;
}

async function load() {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return redirectAway('login.html');
    if (!isAdmin(session.user)) return redirectAway('dashboard.html');
    root.className = 'admin-loading';
    root.innerHTML = '<p>Loading private operations data…</p>';
    const { data, error } = await supabase.rpc('get_elio_admin_dashboard');
    if (error) throw error;
    renderDashboard(data, session.user);
  } catch (error) {
    console.error('[elio-admin] dashboard request failed', error);
    renderError('Operations data unavailable', 'The private dashboard could not load. Check the migration and your admin access, then try again.');
  }
}

load();
