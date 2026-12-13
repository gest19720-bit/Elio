import { supabase } from './supabase-client.js';

export async function listPayrollRuns(businessId) {
  const { data, error } = await supabase.from('payroll_runs').select('*, payroll_items(*)').eq('business_id', businessId).order('period_start', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function createPayrollRun(record) {
  const { data, error } = await supabase.from('payroll_runs').insert(record).select().single();
  if (error) throw error;
  return data;
}

export async function addPayrollItem(record) {
  const { data, error } = await supabase.from('payroll_items').insert(record).select().single();
  if (error) throw error;
  return data;
}

export async function updatePayrollRun(id, businessId, updates) {
  const { data, error } = await supabase.from('payroll_runs').update(updates).eq('id', id).eq('business_id', businessId).select().single();
  if (error) throw error;
  return data;
}
