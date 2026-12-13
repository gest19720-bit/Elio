import { supabase } from './supabase-client.js';

export async function listAppointments(businessId) {
  const { data, error } = await supabase.from('appointments').select('*, customers(name)').eq('business_id', businessId).order('starts_at', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function createAppointment(record) {
  const { data, error } = await supabase.from('appointments').insert(record).select().single();
  if (error) throw error;
  return data;
}

export async function updateAppointment(id, businessId, updates) {
  const { data, error } = await supabase.from('appointments').update(updates).eq('id', id).eq('business_id', businessId).select().single();
  if (error) throw error;
  return data;
}
