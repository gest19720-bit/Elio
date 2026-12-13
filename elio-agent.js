import { supabase } from './supabase-client.js';

const ALERT_LIMIT = 50;

export async function buildDailyBrief(businessId) {
  const today = new Date().toISOString().slice(0, 10);
  const followUpCutoff = new Date(Date.now() - 7 * 86400000).toISOString();
  const [tasks, approvals, customers] = await Promise.all([
    supabase.from('tasks').select('id,title,status,due_date', { count: 'exact' }).eq('business_id', businessId).neq('status', 'Completed').lt('due_date', today).order('due_date', { ascending: true }).limit(ALERT_LIMIT),
    supabase.from('approvals').select('id,title,status', { count: 'exact' }).eq('business_id', businessId).eq('status', 'Pending').order('created_at', { ascending: false }).limit(ALERT_LIMIT),
    supabase.from('customers').select('id,name,last_contact_at,status', { count: 'exact' }).eq('business_id', businessId).or(`status.eq.Needs Follow-Up,last_contact_at.lt.${followUpCutoff}`).order('last_contact_at', { ascending: true }).limit(ALERT_LIMIT)
  ]);
  if (tasks.error) throw tasks.error;
  if (approvals.error) throw approvals.error;
  if (customers.error) throw customers.error;

  const overdue = tasks.data || [];
  const pendingApprovals = approvals.data || [];
  const followUps = customers.data || [];
  const overdueCount = tasks.count || 0;
  const approvalsCount = approvals.count || 0;
  const followUpsCount = customers.count || 0;
  return {
    overdue,
    overdueCount,
    approvals: pendingApprovals,
    approvalsCount,
    followUps,
    followUpsCount,
    totalAttention: overdueCount + approvalsCount + followUpsCount
  };
}

export async function listNotificationRecords(businessId) {
  const followUpCutoff = new Date(Date.now() - 7 * 86400000).toISOString();
  const [products, tasks, approvals, customers] = await Promise.all([
    supabase.from('products').select('id,name,stock,updated_at').eq('business_id', businessId).lt('stock', 5).order('stock', { ascending: true }).limit(ALERT_LIMIT),
    supabase.from('tasks').select('id,title,priority,due_date').eq('business_id', businessId).neq('status', 'Completed').lt('due_date', new Date().toISOString().slice(0, 10)).order('due_date', { ascending: true }).limit(ALERT_LIMIT),
    supabase.from('approvals').select('id,title,description,created_at').eq('business_id', businessId).eq('status', 'Pending').order('created_at', { ascending: false }).limit(ALERT_LIMIT),
    supabase.from('customers').select('id,name,last_contact_at,status').eq('business_id', businessId).or(`status.eq.Needs Follow-Up,last_contact_at.lt.${followUpCutoff}`).order('last_contact_at', { ascending: true }).limit(ALERT_LIMIT)
  ]);
  for (const result of [products, tasks, approvals, customers]) {
    if (result.error) throw result.error;
  }
  return {
    products: products.data || [],
    tasks: tasks.data || [],
    approvals: approvals.data || [],
    customers: customers.data || [],
    limitPerCategory: ALERT_LIMIT
  };
}
