import { listInvoices, createInvoice, updateInvoice } from './invoice-service.js';
import { listAppointments, createAppointment, updateAppointment } from './schedule-service.js';
import { listPayrollRuns, createPayrollRun, addPayrollItem, updatePayrollRun } from './payroll-service.js';
import { listCustomers } from './customer-service.js';
import { listTasks } from './task-service.js';
import { listApprovals } from './approval-service.js';
import { listActivities, logActivity } from './activity-service.js';
import { askAssistant } from './assistant-service.js';
import { openModal } from './modal.js';
import { supabase, friendlyError } from './supabase-client.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[char]));
const today = () => { const date = new Date(); date.setMinutes(date.getMinutes() - date.getTimezoneOffset()); return date.toISOString().slice(0, 10); };
const shortDate = value => value ? new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(`${value.slice(0, 10)}T12:00:00`)) : '—';
const localTime = value => value ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : '—';
const localInputDate = value => { const date = new Date(value); date.setMinutes(date.getMinutes() - date.getTimezoneOffset()); return date.toISOString().slice(0, 16); };
const money = (value, currency) => {
  try { return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 2 }).format(Number(value || 0)); }
  catch { return `${currency} ${Number(value || 0).toFixed(2)}`; }
};
const currencyInput = (name = 'currency_code') => `<div class="field"><label for="${name}">Currency code</label><input id="${name}" name="${name}" maxlength="3" minlength="3" pattern="[A-Za-z]{3}" placeholder="e.g. USD" autocapitalize="characters" autocomplete="off" required><small class="muted">Enter the three-letter currency used for this record.</small></div>`;
const pageHeader = (section, title, description, action = '') => `<header class="page-header"><div><span class="eyebrow">${section}</span><h1>${title}</h1><p>${description}</p></div>${action ? `<div class="header-actions">${action}</div>` : ''}</header>`;
const empty = (title, description, action = '') => `<div class="owner-empty"><span class="empty-mark" aria-hidden="true">e</span><h2>${title}</h2><p>${description}</p>${action}</div>`;
const errorText = error => friendlyError(error, 'Elio could not save this record. Please check the details and try again.');
const statusClass = status => ({ Draft: 'neutral', Issued: 'blue', Paid: 'green', Void: 'red', Scheduled: 'blue', Completed: 'green', Cancelled: 'neutral', 'Ready for review': 'amber', Reviewed: 'green', Archived: 'neutral' }[status] || 'neutral');
async function logAfterSave(entry) {
  try { await logActivity(entry); return true; }
  catch { return false; }
}
function notify(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'status');
  toast.textContent = message;
  document.body.append(toast);
  window.setTimeout(() => toast.remove(), 3200);
}
function openOwnerModal(wrap) {
  const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  openModal(wrap);
  const focusable = () => [...wrap.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[href], [tabindex]:not([tabindex="-1"])')].filter(item => !item.hidden && item.getClientRects().length);
  wrap.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const items = focusable();
    if (!items.length) { event.preventDefault(); return; }
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  const observer = new MutationObserver(() => {
    if (!wrap.isConnected) {
      observer.disconnect();
      if (opener?.isConnected) opener.focus();
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
  requestAnimationFrame(() => focusable()[0]?.focus());
}

export async function renderOwnerDashboard(business, user) {
  const results = await Promise.allSettled([
    listInvoices(business.id), listAppointments(business.id), listPayrollRuns(business.id),
    listTasks(business.id), listApprovals(business.id), listActivities(business.id, 6)
  ]);
  const required = result => { if (result.status === 'rejected') throw result.reason; return result.value; };
  const schemaError = result => result.status === 'rejected' && ['42P01', 'PGRST200', 'PGRST205'].includes(result.reason?.code);
  const unavailableSchema = results.slice(0, 3).some(schemaError);
  const unexpectedModuleError = results.slice(0, 3).find(result => result.status === 'rejected' && !schemaError(result));
  if (unexpectedModuleError) throw unexpectedModuleError.reason;
  const invoices = results[0].status === 'fulfilled' ? results[0].value : [];
  const appointments = results[1].status === 'fulfilled' ? results[1].value : [];
  const payrollRuns = results[2].status === 'fulfilled' ? results[2].value : [];
  const modulesReady = !unavailableSchema;
  const tasks = required(results[3]);
  const approvals = required(results[4]);
  const activity = required(results[5]);
  const now = Date.now();
  const upcoming = appointments.filter(item => item.status === 'Scheduled' && new Date(item.starts_at).getTime() >= now).slice(0, 3);
  const due = invoices.filter(item => item.status === 'Issued').sort((a, b) => (a.due_date || '').localeCompare(b.due_date || '')).slice(0, 3);
  const openTasks = tasks.filter(item => item.status !== 'Completed').slice(0, 4);
  const pending = approvals.filter(item => item.status === 'Pending').length;
  const openPayroll = payrollRuns.filter(item => !['Reviewed', 'Archived'].includes(item.status)).length;
  const firstName = user.user_metadata?.full_name?.split(' ')[0] || user.email?.split('@')[0] || 'there';
  document.querySelector('#app-content').innerHTML = `${pageHeader('Your workspace', `Good to see you, ${esc(firstName)}.`, 'Your business work, brought into one clear view.', '<a class="btn btn-primary" href="invoices.html">Create an invoice</a>')}
    ${modulesReady ? '' : '<section class="owner-notice owner-notice-sensitive"><strong>Workspace update needed</strong><span>Invoicing, scheduling, and payroll need migration <code>012_owner_workspace.sql</code> in Supabase before they can load. Existing workspace records are still available.</span></section>'}
    <section class="owner-intro"><div><span class="eyebrow">Elio · owner’s desk</span><h2>Keep the next decision close.</h2><p>Track the work in motion, then review important changes yourself.</p></div><a class="owner-intro-link" href="assistant.html">Ask your AI Agent <span aria-hidden="true">↗</span></a></section>
    <section class="owner-work-grid" aria-label="Current business work">
      <article class="owner-work-panel owner-work-wide"><div class="owner-section-head"><div><span class="eyebrow">Money in</span><h2>Invoices</h2></div><a href="invoices.html">View all</a></div>${!modulesReady ? empty('Invoicing needs the workspace update.', 'Apply 012_owner_workspace.sql to enable invoice records.') : due.length ? `<div class="owner-list">${due.map(item => `<div class="owner-row"><div><strong>${esc(item.invoice_number)}</strong><small>${esc(item.customer_name)} · due ${shortDate(item.due_date)}</small></div><span class="owner-value">${money(item.total_amount, item.currency_code)}</span></div>`).join('')}</div>` : empty('No issued invoices need a look.', 'Draft, issue, and manually track customer payment status.', '<a class="text-link" href="invoices.html">Open invoicing</a>')}</article>
      <article class="owner-work-panel"><div class="owner-section-head"><div><span class="eyebrow">Time arranged</span><h2>Coming up</h2></div><a href="schedule.html">Schedule</a></div>${!modulesReady ? empty('Scheduling needs the workspace update.', 'Apply 012_owner_workspace.sql to enable appointment records.') : upcoming.length ? `<div class="owner-list">${upcoming.map(item => `<div class="owner-row"><div><strong>${esc(item.title)}</strong><small>${localTime(item.starts_at)}${item.customers?.name ? ` · ${esc(item.customers.name)}` : ''}</small></div><span class="status-tag ${statusClass(item.status)}">${item.status}</span></div>`).join('')}</div>` : empty('Nothing scheduled yet.', 'Add an appointment to keep the next commitment visible.', '<a class="text-link" href="schedule.html">Add to schedule</a>')}</article>
      <article class="owner-work-panel"><div class="owner-section-head"><div><span class="eyebrow">Your review</span><h2>Decision queue</h2></div><a href="approvals.html">Open queue</a></div><div class="owner-review-count"><strong>${pending}</strong><span>${pending === 1 ? 'action waiting' : 'actions waiting'}</span></div><p class="owner-note">Elio prepares. You decide what happens next.</p><a class="owner-line-link" href="approvals.html">Review proposed actions <span aria-hidden="true">→</span></a></article>
      <article class="owner-work-panel"><div class="owner-section-head"><div><span class="eyebrow">People &amp; payroll</span><h2>Pay runs</h2></div><a href="payroll.html">Payroll</a></div>${!modulesReady ? empty('Payroll needs the workspace update.', 'Apply 012_owner_workspace.sql to enable manual payroll drafts.') : `<p class="owner-number-line"><strong>${openPayroll}</strong><span>${openPayroll === 1 ? 'manual draft' : 'manual drafts'}</span></p><p class="owner-note">Amounts are entered by you. Elio does not calculate deductions or transfer money.</p><a class="owner-line-link" href="payroll.html">Review payroll drafts <span aria-hidden="true">→</span></a>`}</article>
      <article class="owner-work-panel"><div class="owner-section-head"><div><span class="eyebrow">Work in progress</span><h2>Tasks</h2></div><a href="tasks.html">View tasks</a></div>${openTasks.length ? `<div class="owner-list">${openTasks.map(item => `<div class="owner-row"><div><strong>${esc(item.title)}</strong><small>${esc(item.priority)} priority · due ${shortDate(item.due_date)}</small></div><span class="status-tag ${statusClass(item.status)}">${esc(item.status)}</span></div>`).join('')}</div>` : empty('No open tasks.', 'Add a task when a next step needs a place to live.')}</article>
      <article class="owner-work-panel"><div class="owner-section-head"><div><span class="eyebrow">Recent record</span><h2>Activity</h2></div><a href="activity.html">Full history</a></div>${activity.length ? `<div class="owner-list">${activity.slice(0, 4).map(item => `<div class="owner-row"><div><strong>${esc(item.action)}</strong><small>${localTime(item.created_at)} · ${esc(item.actor)}</small></div></div>`).join('')}</div>` : empty('Your history starts here.', 'Saved actions will appear here as you work.')}</article>
    </section>
    <section class="owner-capabilities" aria-label="Owner workflow"><div><span class="eyebrow">The connected flow</span><p>Invoicing <i>→</i> Scheduling <i>→</i> Payroll <i>→</i> MCP <i>→</i> Your AI Agent <i>→</i> You review</p></div><a href="mcp.html">Manage connected tools</a></section>`;
}

export async function renderInvoices(business) {
  const invoices = await listInvoices(business.id);
  const issuedCount = invoices.filter(item => item.status === 'Issued').length;
  const issuedByCurrency = Object.entries(invoices.filter(item => item.status === 'Issued').reduce((totals, item) => {
    totals[item.currency_code] = (totals[item.currency_code] || 0) + Number(item.total_amount || 0);
    return totals;
  }, {}));
  document.querySelector('#app-content').innerHTML = `${pageHeader('Money in', 'Invoicing', 'Create drafts, issue them when ready, and track payment status yourself.', '<button class="btn btn-primary" data-add-invoice>Create invoice draft</button>')}
    <section class="owner-notice"><strong>Payment tracking only</strong><span>Elio does not send invoices, collect payments, or verify payments. Mark a status only after you confirm it.</span></section>
    <section class="owner-summary-strip"><div><span>All invoices</span><strong>${invoices.length}</strong></div><div><span>Issued</span><strong>${issuedCount}</strong></div><div><span>Issued totals by currency</span><strong class="owner-multi-total">${issuedByCurrency.length ? issuedByCurrency.map(([currency, amount]) => money(amount, currency)).join(' · ') : '—'}</strong><small>Statuses are recorded manually.</small></div></section>
    <section class="owner-table-panel"><div class="owner-toolbar"><label class="sr-only" for="invoice-search">Search invoices</label><input id="invoice-search" data-invoice-search type="search" placeholder="Search by invoice or customer"><label class="sr-only" for="invoice-status">Filter by status</label><select id="invoice-status" data-invoice-status><option value="">All statuses</option><option>Draft</option><option>Issued</option><option>Paid</option><option>Void</option></select></div><div class="table-wrap"><table class="data-table owner-table"><thead><tr><th>Invoice</th><th>Customer</th><th>Due date</th><th>Status</th><th>Total</th><th>Next step</th></tr></thead><tbody data-invoice-list></tbody></table></div></section>`;
  const tbody = document.querySelector('[data-invoice-list]');
  const draw = () => {
    const query = document.querySelector('[data-invoice-search]').value.trim().toLowerCase();
    const status = document.querySelector('[data-invoice-status]').value;
    const rows = invoices.filter(item => (!query || `${item.invoice_number} ${item.customer_name}`.toLowerCase().includes(query)) && (!status || item.status === status));
    tbody.innerHTML = rows.length ? rows.map(item => `<tr><td><strong>${esc(item.invoice_number)}</strong><small>${shortDate(item.issue_date)}</small></td><td>${esc(item.customer_name)}</td><td>${shortDate(item.due_date)}</td><td><span class="status-tag ${statusClass(item.status)}">${esc(item.status)}</span></td><td><strong>${money(item.total_amount, item.currency_code)}</strong></td><td>${item.status === 'Draft' ? `<button class="text-button" data-invoice-status-change="Issued" data-invoice-id="${item.id}">Mark issued</button><button class="text-button text-button-subtle" data-invoice-status-change="Void" data-invoice-id="${item.id}">Void draft</button>` : item.status === 'Issued' ? `<button class="text-button" data-invoice-status-change="Paid" data-invoice-id="${item.id}">Mark paid manually</button><button class="text-button text-button-subtle" data-invoice-status-change="Void" data-invoice-id="${item.id}">Void invoice</button>` : '—'}</td></tr>`).join('') : `<tr><td colspan="6">${empty(query ? 'No matching invoices.' : 'No invoices yet.', query ? 'Try a different search or status.' : 'Create a draft, then issue it when you are ready.', query ? '' : '<button class="btn btn-primary" data-add-invoice>Create invoice draft</button>')}</td></tr>`;
    tbody.querySelectorAll('[data-add-invoice]').forEach(button => button.addEventListener('click', () => invoiceEditor(business, () => renderInvoices(business))));
    tbody.querySelectorAll('[data-invoice-status-change]').forEach(button => button.addEventListener('click', async () => {
      const invoice = invoices.find(item => item.id === button.dataset.invoiceId);
      if (!invoice) return;
      const status = button.dataset.invoiceStatusChange;
      const confirmation = status === 'Paid' ? `Mark ${invoice.invoice_number} as paid? This only records the status; Elio does not verify or collect payment.` : status === 'Void' ? `Void ${invoice.invoice_number}? This will keep the record and stop it from appearing as issued.` : `Mark ${invoice.invoice_number} as issued? Elio will not send it.`;
      if (!window.confirm(confirmation)) return;
      try {
        await updateInvoice(invoice.id, business.id, { status, ...(status === 'Paid' ? { paid_at: new Date().toISOString() } : {}) });
      } catch (error) { window.alert(errorText(error)); return; }
      if (button.isConnected) {
        const activitySaved = await logAfterSave({ businessId: business.id, action: `Marked invoice ${invoice.invoice_number} as ${status.toLowerCase()}`, entityType: 'invoice', entityId: invoice.id });
        try { await renderInvoices(business); } catch { notify('The invoice status was saved, but the list could not refresh.'); }
        if (!activitySaved) notify('The invoice status was saved, but Activity could not be updated.');
      }
    }));
  };
  document.querySelector('[data-invoice-search]').addEventListener('input', draw);
  document.querySelector('[data-invoice-status]').addEventListener('change', draw);
  document.querySelector('[data-add-invoice]').addEventListener('click', () => invoiceEditor(business, () => renderInvoices(business)));
  draw();
}

async function invoiceEditor(business, done) {
  const customers = await listCustomers(business.id).catch(() => []);
  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop owner-modal-backdrop';
  wrap.innerHTML = `<section class="modal owner-modal" role="dialog" aria-modal="true" aria-labelledby="invoice-modal-title"><div class="modal-header"><div><span class="eyebrow">New draft</span><h2 id="invoice-modal-title">Prepare an invoice.</h2><p>Save it as a draft. Issuing and payment status remain in your hands.</p></div><button class="btn btn-quiet" type="button" data-close aria-label="Close">×</button></div><form data-invoice-form><div class="field"><label for="invoice-customer">Customer name</label><input id="invoice-customer" name="customer_name" list="invoice-customer-options" maxlength="180" autocomplete="organization" required><datalist id="invoice-customer-options">${customers.map(customer => `<option value="${esc(customer.name)}"></option>`).join('')}</datalist></div><div class="owner-form-grid"><div class="field"><label for="invoice-issue-date">Issue date</label><input id="invoice-issue-date" name="issue_date" type="date" value="${today()}" required></div><div class="field"><label for="invoice-due-date">Due date</label><input id="invoice-due-date" name="due_date" type="date"></div></div>${currencyInput('invoice-currency')}<div class="field"><label for="invoice-description">Line item</label><input id="invoice-description" name="description" maxlength="180" placeholder="e.g. Design services" required></div><div class="owner-form-grid"><div class="field"><label for="invoice-subtotal">Amount before tax</label><input id="invoice-subtotal" name="subtotal" type="number" min="0" step="0.01" value="0" required></div><div class="field"><label for="invoice-tax">Tax amount (manual)</label><input id="invoice-tax" name="tax_amount" type="number" min="0" step="0.01" value="0" required></div></div><div class="field"><label for="invoice-notes">Notes</label><textarea id="invoice-notes" name="notes" rows="3" maxlength="1000"></textarea></div><p class="owner-notice owner-notice-compact">This creates a record only. It will not be emailed or charged.</p><p class="owner-form-message" data-form-message aria-live="polite"></p><button class="btn btn-primary" type="submit">Save draft</button></form></section>`;
  openOwnerModal(wrap);
  wrap.querySelector('[data-invoice-form]').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = form.querySelector('[type=submit]');
    const message = form.querySelector('[data-form-message]');
    const description = form.description.value.trim();
    const subtotal = Number(form.subtotal.value);
    const taxAmount = Number(form.tax_amount.value);
    const currency = form.currency_code.value.trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(currency)) { message.textContent = 'Enter a three-letter currency code.'; form.currency_code.focus(); return; }
    if (form.due_date.value && form.due_date.value < form.issue_date.value) { message.textContent = 'The due date must be on or after the issue date.'; form.due_date.focus(); return; }
    submit.disabled = true;
    let created;
    try {
      created = await createInvoice({ business_id: business.id, customer_name: form.customer_name.value.trim(), issue_date: form.issue_date.value, due_date: form.due_date.value || null, currency_code: currency, line_items: [{ description, amount: subtotal }], subtotal, tax_amount: taxAmount, total_amount: subtotal + taxAmount, notes: form.notes.value.trim() });
    } catch (error) { message.textContent = errorText(error); submit.disabled = false; return; }
    wrap.remove();
    try { await done(); } catch { notify('The invoice draft was saved, but the list could not refresh.'); }
    if (!await logAfterSave({ businessId: business.id, action: `Created invoice draft ${created.invoice_number}`, entityType: 'invoice', entityId: created.id })) notify('The invoice draft was saved, but Activity could not be updated.');
  });
}

export async function renderSchedule(business) {
  const appointments = await listAppointments(business.id);
  document.querySelector('#app-content').innerHTML = `${pageHeader('Time arranged', 'Scheduling', 'Keep appointments and work commitments visible in one place.', '<button class="btn btn-primary" data-add-appointment>Add appointment</button>')}
    <section class="owner-notice"><strong>Your calendar, your call</strong><span>Appointments are saved in Elio and shown in your browser’s local time. This view does not sync with an external calendar unless you connect one separately.</span></section>
    <section class="owner-table-panel"><div class="owner-toolbar"><label class="sr-only" for="schedule-search">Search appointments</label><input id="schedule-search" data-schedule-search type="search" placeholder="Search appointments"><label class="sr-only" for="schedule-status">Filter by status</label><select id="schedule-status" data-schedule-status><option value="">All statuses</option><option>Scheduled</option><option>Completed</option><option>Cancelled</option></select></div><div class="table-wrap"><table class="data-table owner-table"><thead><tr><th>Appointment</th><th>Customer</th><th>When</th><th>Location</th><th>Status</th><th>Update</th></tr></thead><tbody data-schedule-list></tbody></table></div></section>`;
  const tbody = document.querySelector('[data-schedule-list]');
  const draw = () => {
    const query = document.querySelector('[data-schedule-search]').value.trim().toLowerCase();
    const status = document.querySelector('[data-schedule-status]').value;
    const rows = appointments.filter(item => (!query || `${item.title} ${item.location} ${item.customers?.name || ''}`.toLowerCase().includes(query)) && (!status || item.status === status)).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
    tbody.innerHTML = rows.length ? rows.map(item => `<tr><td><strong>${esc(item.title)}</strong><small>${esc(item.notes || '')}</small></td><td>${esc(item.customers?.name || '—')}</td><td>${localTime(item.starts_at)}<small>to ${new Intl.DateTimeFormat(undefined, { timeStyle: 'short' }).format(new Date(item.ends_at))}</small></td><td>${esc(item.location || '—')}</td><td><span class="status-tag ${statusClass(item.status)}">${item.status}</span></td><td>${item.status === 'Scheduled' ? `<button class="text-button" data-appointment-status="Completed" data-appointment-id="${item.id}">Mark complete</button><button class="text-button text-button-subtle" data-appointment-status="Cancelled" data-appointment-id="${item.id}">Cancel</button>` : '—'}</td></tr>`).join('') : `<tr><td colspan="6">${empty(query ? 'No matching appointments.' : 'No appointments yet.', query ? 'Try a different search or status.' : 'Add the next customer meeting or work commitment.', query ? '' : '<button class="btn btn-primary" data-add-appointment>Add appointment</button>')}</td></tr>`;
    tbody.querySelectorAll('[data-add-appointment]').forEach(button => button.addEventListener('click', () => appointmentEditor(business, appointments, () => renderSchedule(business))));
    tbody.querySelectorAll('[data-appointment-status]').forEach(button => button.addEventListener('click', async () => {
      const item = appointments.find(row => row.id === button.dataset.appointmentId);
      if (!item) return;
      if (button.dataset.appointmentStatus === 'Cancelled' && !window.confirm(`Cancel “${item.title}”?`)) return;
      try {
        await updateAppointment(item.id, business.id, { status: button.dataset.appointmentStatus });
      } catch (error) { window.alert(errorText(error)); return; }
      const activitySaved = await logAfterSave({ businessId: business.id, action: `${button.dataset.appointmentStatus} appointment “${item.title}”`, entityType: 'appointment', entityId: item.id });
      try { await renderSchedule(business); } catch { notify('The appointment status was saved, but the list could not refresh.'); }
      if (!activitySaved) notify('The appointment status was saved, but Activity could not be updated.');
    }));
  };
  document.querySelector('[data-schedule-search]').addEventListener('input', draw);
  document.querySelector('[data-schedule-status]').addEventListener('change', draw);
  document.querySelector('[data-add-appointment]').addEventListener('click', () => appointmentEditor(business, appointments, () => renderSchedule(business)));
  draw();
}

async function appointmentEditor(business, existing, done) {
  const customers = await listCustomers(business.id);
  const start = new Date(Date.now() + 60 * 60 * 1000);
  start.setMinutes(Math.ceil(start.getMinutes() / 15) * 15, 0, 0);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop owner-modal-backdrop';
  wrap.innerHTML = `<section class="modal owner-modal" role="dialog" aria-modal="true" aria-labelledby="appointment-modal-title"><div class="modal-header"><div><span class="eyebrow">Scheduling</span><h2 id="appointment-modal-title">Add an appointment.</h2><p>Save a commitment for your workspace.</p></div><button class="btn btn-quiet" type="button" data-close aria-label="Close">×</button></div><form data-appointment-form><div class="field"><label for="appointment-title">Title</label><input id="appointment-title" name="title" maxlength="180" required></div><div class="field"><label for="appointment-customer">Customer (optional)</label><select id="appointment-customer" name="customer_id"><option value="">No customer selected</option>${customers.map(customer => `<option value="${customer.id}">${esc(customer.name)}</option>`).join('')}</select></div><div class="owner-form-grid"><div class="field"><label for="appointment-start">Starts</label><input id="appointment-start" name="starts_at" type="datetime-local" value="${localInputDate(start)}" required></div><div class="field"><label for="appointment-end">Ends</label><input id="appointment-end" name="ends_at" type="datetime-local" value="${localInputDate(end)}" required></div></div><div class="field"><label for="appointment-location">Location or link</label><input id="appointment-location" name="location" maxlength="300"></div><div class="field"><label for="appointment-notes">Notes</label><textarea id="appointment-notes" name="notes" rows="3" maxlength="1000"></textarea></div><p class="owner-form-message" data-form-message aria-live="polite"></p><button class="btn btn-primary" type="submit">Save appointment</button></form></section>`;
  openOwnerModal(wrap);
  wrap.querySelector('[data-appointment-form]').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = form.querySelector('[type=submit]');
    const message = form.querySelector('[data-form-message]');
    const startsAt = new Date(form.starts_at.value);
    const endsAt = new Date(form.ends_at.value);
    if (!(endsAt > startsAt)) { message.textContent = 'The end time must be after the start time.'; form.ends_at.focus(); return; }
    const overlap = existing.some(item => item.status === 'Scheduled' && startsAt < new Date(item.ends_at) && endsAt > new Date(item.starts_at));
    if (overlap && !window.confirm('This overlaps another scheduled appointment. Save it anyway?')) return;
    submit.disabled = true;
    const record = { business_id: business.id, title: form.title.value.trim(), customer_id: form.customer_id.value || null, starts_at: startsAt.toISOString(), ends_at: endsAt.toISOString(), time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', location: form.location.value.trim(), notes: form.notes.value.trim() };
    let created;
    try { created = await createAppointment(record); }
    catch (error) { message.textContent = errorText(error); submit.disabled = false; return; }
    wrap.remove();
    try { await done(); } catch { notify('The appointment was saved, but the list could not refresh.'); }
    if (!await logAfterSave({ businessId: business.id, action: `Scheduled “${record.title}”`, entityType: 'appointment', entityId: created.id })) notify('The appointment was saved, but Activity could not be updated.');
  });
}

export async function renderPayroll(business) {
  const runs = await listPayrollRuns(business.id);
  document.querySelector('#app-content').innerHTML = `${pageHeader('People & payroll', 'Payroll drafts', 'Keep manually entered pay details together for your review.', '<button class="btn btn-primary" data-add-payroll-run>New payroll draft</button>')}
    <section class="owner-notice owner-notice-sensitive"><strong>Manual records only</strong><span>Elio does not calculate tax, deductions, or net pay, file payroll, or move money. Enter amounts yourself and review them before using them elsewhere.</span></section>
    <section class="payroll-list" data-payroll-list></section>`;
  const target = document.querySelector('[data-payroll-list]');
  const draw = () => {
    target.innerHTML = runs.length ? runs.map(run => {
      const items = run.payroll_items || [];
      const netTotal = items.reduce((sum, item) => sum + Number(item.net_amount || 0), 0);
      const reviewAction = run.status === 'Draft' ? (items.length ? `<button class="text-button" data-payroll-status="Ready for review" data-payroll-id="${run.id}">Ready for review</button>` : '<span class="owner-note">Add a person before review.</span>') : run.status === 'Ready for review' ? `<button class="text-button" data-payroll-status="Reviewed" data-payroll-id="${run.id}">Mark reviewed</button>` : '';
      const canEdit = !['Reviewed', 'Archived'].includes(run.status);
      return `<article class="payroll-run"><header class="payroll-run-head"><div><span class="eyebrow">Pay period</span><h2>${shortDate(run.period_start)} – ${shortDate(run.period_end)}</h2><p>${esc(run.currency_code)} · ${items.length} ${items.length === 1 ? 'person' : 'people'} · Sum of manually entered net amounts: ${money(netTotal, run.currency_code)}</p></div><div class="payroll-run-actions"><span class="status-tag ${statusClass(run.status)}">${esc(run.status)}</span>${reviewAction}${canEdit ? `<button class="btn btn-secondary" data-add-payroll-item="${run.id}">Add person</button>` : ''}</div></header>${items.length ? `<div class="table-wrap"><table class="data-table owner-table payroll-table"><thead><tr><th>Person</th><th>Gross amount</th><th>Deductions (entered)</th><th>Net amount (entered)</th></tr></thead><tbody>${items.map(item => `<tr><td><strong>${esc(item.worker_name)}</strong>${item.notes ? `<small>${esc(item.notes)}</small>` : ''}</td><td>${money(item.gross_amount, run.currency_code)}</td><td>${money(item.deductions_amount, run.currency_code)}</td><td><strong>${money(item.net_amount, run.currency_code)}</strong></td></tr>`).join('')}</tbody></table></div>` : empty('No people listed in this draft.', 'Add manually entered pay details for this period.')}</article>`;
    }).join('') : empty('No payroll drafts yet.', 'Create a pay period, then add manually entered amounts for owner review.', '<button class="btn btn-primary" data-add-payroll-run>New payroll draft</button>');
    target.querySelectorAll('[data-add-payroll-run]').forEach(button => button.addEventListener('click', () => payrollRunEditor(business, async run => { runs.unshift(run); await renderPayroll(business); })));
    target.querySelectorAll('[data-add-payroll-item]').forEach(button => button.addEventListener('click', () => payrollItemEditor(business, button.dataset.addPayrollItem, async () => renderPayroll(business))));
    target.querySelectorAll('[data-payroll-status]').forEach(button => button.addEventListener('click', async () => {
      const run = runs.find(item => item.id === button.dataset.payrollId);
      if (!run) return;
      if (button.dataset.payrollStatus === 'Ready for review' && !(run.payroll_items || []).length) { window.alert('Add at least one person before sending this draft for review.'); return; }
      if (button.dataset.payrollStatus === 'Reviewed' && !window.confirm('Mark this manual payroll draft as reviewed? This does not submit or pay it.')) return;
      try {
        await updatePayrollRun(run.id, business.id, { status: button.dataset.payrollStatus });
      } catch (error) { window.alert(errorText(error)); return; }
      const activitySaved = await logAfterSave({ businessId: business.id, action: `Marked payroll draft ${button.dataset.payrollStatus.toLowerCase()}`, entityType: 'payroll_run', entityId: run.id });
      try { await renderPayroll(business); } catch { notify('The payroll draft status was saved, but the list could not refresh.'); }
      if (!activitySaved) notify('The payroll draft status was saved, but Activity could not be updated.');
    }));
  };
  document.querySelector('[data-add-payroll-run]').addEventListener('click', () => payrollRunEditor(business, async run => { runs.unshift({ ...run, payroll_items: [] }); await renderPayroll(business); }));
  draw();
}

function payrollRunEditor(business, done) {
  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop owner-modal-backdrop';
  wrap.innerHTML = `<section class="modal owner-modal" role="dialog" aria-modal="true" aria-labelledby="payroll-modal-title"><div class="modal-header"><div><span class="eyebrow">Manual draft</span><h2 id="payroll-modal-title">Start a pay period.</h2><p>Add dates and currency. Elio will not calculate payroll.</p></div><button class="btn btn-quiet" type="button" data-close aria-label="Close">×</button></div><form data-payroll-form><div class="owner-form-grid"><div class="field"><label for="pay-period-start">Period starts</label><input id="pay-period-start" name="period_start" type="date" required></div><div class="field"><label for="pay-period-end">Period ends</label><input id="pay-period-end" name="period_end" type="date" required></div></div>${currencyInput('payroll-currency')}<div class="field"><label for="payroll-notes">Notes</label><textarea id="payroll-notes" name="notes" rows="3" maxlength="1000"></textarea></div><p class="owner-form-message" data-form-message aria-live="polite"></p><button class="btn btn-primary" type="submit">Create draft</button></form></section>`;
  openOwnerModal(wrap);
  wrap.querySelector('[data-payroll-form]').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = form.querySelector('[type=submit]');
    const message = form.querySelector('[data-form-message]');
    const currency = form.currency_code.value.trim().toUpperCase();
    if (form.period_end.value < form.period_start.value) { message.textContent = 'The period end must be on or after the start date.'; form.period_end.focus(); return; }
    if (!/^[A-Z]{3}$/.test(currency)) { message.textContent = 'Enter a three-letter currency code.'; form.currency_code.focus(); return; }
    submit.disabled = true;
    const record = { business_id: business.id, period_start: form.period_start.value, period_end: form.period_end.value, currency_code: currency, notes: form.notes.value.trim() };
    let created;
    try { created = await createPayrollRun(record); }
    catch (error) { message.textContent = errorText(error); submit.disabled = false; return; }
    wrap.remove();
    try { await done(created); } catch { notify('The payroll draft was saved, but the list could not refresh.'); }
    if (!await logAfterSave({ businessId: business.id, action: 'Created a manual payroll draft', entityType: 'payroll_run', entityId: created.id })) notify('The payroll draft was saved, but Activity could not be updated.');
  });
}

function payrollItemEditor(business, runId, done) {
  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop owner-modal-backdrop';
  wrap.innerHTML = `<section class="modal owner-modal" role="dialog" aria-modal="true" aria-labelledby="pay-item-title"><div class="modal-header"><div><span class="eyebrow">Manual entry</span><h2 id="pay-item-title">Add a person.</h2><p>Enter each amount as supplied. Elio does not calculate a result.</p></div><button class="btn btn-quiet" type="button" data-close aria-label="Close">×</button></div><form data-pay-item-form><div class="field"><label for="worker-name">Name</label><input id="worker-name" name="worker_name" maxlength="180" required autocomplete="off"></div><div class="owner-form-grid"><div class="field"><label for="gross-amount">Gross amount</label><input id="gross-amount" name="gross_amount" type="number" min="0" step="0.01" value="0" required></div><div class="field"><label for="deductions-amount">Deductions (entered)</label><input id="deductions-amount" name="deductions_amount" type="number" min="0" step="0.01" value="0" required></div></div><div class="field"><label for="net-amount">Net amount (entered)</label><input id="net-amount" name="net_amount" type="number" min="0" step="0.01" value="0" required></div><div class="field"><label for="pay-item-notes">Notes</label><textarea id="pay-item-notes" name="notes" rows="3" maxlength="1000"></textarea></div><p class="owner-form-message" data-form-message aria-live="polite"></p><button class="btn btn-primary" type="submit">Save manual entry</button></form></section>`;
  openOwnerModal(wrap);
  wrap.querySelector('[data-pay-item-form]').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = form.querySelector('[type=submit]');
    const message = form.querySelector('[data-form-message]');
    submit.disabled = true;
    const record = { payroll_run_id: runId, worker_name: form.worker_name.value.trim(), gross_amount: Number(form.gross_amount.value), deductions_amount: Number(form.deductions_amount.value), net_amount: Number(form.net_amount.value), notes: form.notes.value.trim() };
    let created;
    try { created = await addPayrollItem(record); }
    catch (error) { message.textContent = errorText(error); submit.disabled = false; return; }
    wrap.remove();
    try { await done(); } catch { notify('The payroll entry was saved, but the list could not refresh.'); }
    if (!await logAfterSave({ businessId: business.id, action: `Added a manual payroll entry for ${record.worker_name}`, entityType: 'payroll_item', entityId: created.id })) notify('The payroll entry was saved, but Activity could not be updated.');
  });
}

export async function renderPersonalAgent(business) {
  document.querySelector('#app-content').innerHTML = `${pageHeader('Owner’s assistant', 'Your AI Agent', 'Ask a question about the records in this workspace. Elio can summarize and suggest next steps; chat replies do not change records.')}
    <section class="agent-layout"><div class="agent-main"><div class="agent-intro"><span class="agent-mark" aria-hidden="true">e</span><div><span class="eyebrow">Elio · grounded in your saved records</span><h2>What would help you move forward?</h2><p>Answers are based on records available to Elio. If the workspace doesn’t contain the information, Elio will say so.</p></div></div><div class="agent-prompts"><button type="button" data-agent-prompt="What needs my attention today?">What needs my attention today?</button><button type="button" data-agent-prompt="Summarize my upcoming appointments and open tasks.">Summarize what’s coming up</button><button type="button" data-agent-prompt="Which invoices are still issued and unpaid?">Which invoices need follow-up?</button></div><form class="agent-form" data-agent-form><label class="sr-only" for="agent-question">Ask Elio about your workspace</label><textarea id="agent-question" name="question" maxlength="1200" rows="3" placeholder="Ask about the work in your workspace…" required></textarea><div class="agent-form-footer"><span>Chat replies don’t change records. Review a suggested task before you save it.</span><button class="btn btn-primary" type="submit">Ask Elio</button></div></form><div class="agent-response" data-agent-response aria-live="polite"></div></div><aside class="agent-boundary"><span class="eyebrow">You remain in control</span><h2>Suggestions stay suggestions.</h2><p>Elio can answer from available workspace records and prepare next steps. You can review a suggested task before adding it to your workspace.</p><a href="approvals.html">Open review queue <span aria-hidden="true">→</span></a></aside></section>`;
  const form = document.querySelector('[data-agent-form]');
  const input = form.question;
  document.querySelectorAll('[data-agent-prompt]').forEach(button => button.addEventListener('click', () => { input.value = button.dataset.agentPrompt; input.focus(); }));
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const question = input.value.trim();
    const submit = form.querySelector('[type=submit]');
    const response = document.querySelector('[data-agent-response]');
    if (!question) return;
    submit.disabled = true;
    submit.textContent = 'Thinking…';
    response.innerHTML = '<p role="status">Elio is checking the workspace context…</p>';
    try {
      const answer = await askAssistant({ question });
      response.innerHTML = `<article class="agent-answer"><span class="eyebrow">Elio’s answer</span><p>${esc(answer.answer)}</p>${answer.sources.length ? `<p class="agent-sources">Based on: ${answer.sources.map(esc).join(' · ')}</p>` : ''}${answer.next_steps.length ? `<h3>Possible next steps</h3><ul class="agent-next-steps">${answer.next_steps.map((step, index) => `<li><span>${esc(step)}</span><button class="text-button" type="button" data-agent-task="${index}">Review as task</button></li>`).join('')}</ul>` : ''}</article>`;
      response.querySelectorAll('[data-agent-task]').forEach(button => button.addEventListener('click', () => {
        const suggestion = answer.next_steps[Number(button.dataset.agentTask)];
        if (suggestion) agentTaskEditor(business, suggestion, question);
      }));
    } catch (error) { response.innerHTML = `<p class="owner-form-message" role="alert">${esc(errorText(error))}</p>`; }
    finally { submit.disabled = false; submit.textContent = 'Ask Elio'; }
  });
}

function agentTaskEditor(business, suggestion, question) {
  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop owner-modal-backdrop';
  wrap.innerHTML = `<section class="modal owner-modal" role="dialog" aria-modal="true" aria-labelledby="agent-task-title"><div class="modal-header"><div><span class="eyebrow">Review Elio’s suggestion</span><h2 id="agent-task-title">Save as a task?</h2><p>Check the title and details before adding anything to your workspace.</p></div><button class="btn btn-quiet" type="button" data-close aria-label="Close">×</button></div><form data-agent-task-form><div class="field"><label for="agent-task-name">Task title</label><input id="agent-task-name" name="title" maxlength="180" value="${esc(suggestion.slice(0, 180))}" required></div><div class="field"><label for="agent-task-description">Details</label><textarea id="agent-task-description" name="description" rows="4" maxlength="1200">Suggested by Elio after: ${esc(question)}</textarea></div><div class="field"><label for="agent-task-priority">Priority</label><select id="agent-task-priority" name="priority"><option>Low</option><option selected>Medium</option><option>High</option></select></div><div class="field"><label for="agent-task-due">Due date (optional)</label><input id="agent-task-due" name="due_date" type="date"></div><p class="owner-form-message" data-form-message aria-live="polite"></p><button class="btn btn-primary" type="submit">Save task</button></form></section>`;
  openOwnerModal(wrap);
  wrap.querySelector('[data-agent-task-form]').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = form.querySelector('[type=submit]');
    const message = form.querySelector('[data-form-message]');
    submit.disabled = true;
    let created;
    try {
      const { data, error } = await supabase.from('tasks').insert({ business_id: business.id, title: form.querySelector('[name="title"]').value.trim(), description: form.description.value.trim(), priority: form.priority.value, due_date: form.due_date.value || null, source: 'Elio' }).select().single();
      if (error) throw error;
      created = data;
    } catch (error) { message.textContent = errorText(error); submit.disabled = false; return; }
    wrap.remove();
    if (!await logAfterSave({ businessId: business.id, action: `Saved Elio’s suggestion as a task: ${created.title}`, entityType: 'task', entityId: created.id })) notify('The task was saved, but Activity could not be updated.');
  });
}
