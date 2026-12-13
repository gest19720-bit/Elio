import { supabase } from './supabase-client.js';

export async function listInvoices(businessId) {
  const { data, error } = await supabase.from('invoices').select('*').eq('business_id', businessId).order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function createInvoice(record) {
  const { data, error } = await supabase.from('invoices').insert(record).select().single();
  if (error) throw error;
  return data;
}

export async function updateInvoice(id, businessId, updates) {
  const { data, error } = await supabase.from('invoices').update(updates).eq('id', id).eq('business_id', businessId).select().single();
  if (error) throw error;
  return data;
}
