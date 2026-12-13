import { supabase } from './supabase-client.js';
import { logActivity } from './activity-service.js';

export async function listTasks(businessId, { from = 0, limit = 100 } = {}) {
  const to = from + limit - 1;
  const { data, error } = await supabase.from('tasks').select('id,title,description,status,priority,due_date,customer_id,created_at,updated_at,customers(name,company)').eq('business_id', businessId).order('created_at', { ascending: false }).order('id', { ascending: true }).range(from, to);
  if (error) throw error; return data || [];
}

export async function getDashboardTaskCounts(businessId) {
  const today = new Date().toISOString().slice(0, 10);
  const tomorrow = new Date(`${today}T00:00:00.000Z`);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  const tomorrowStart = tomorrow.toISOString();
  const [activeTasks, completedToday] = await Promise.all([
    supabase.from('tasks').select('id', { count: 'exact', head: true }).eq('business_id', businessId).neq('status', 'Completed'),
    supabase.from('tasks').select('id', { count: 'exact', head: true }).eq('business_id', businessId).eq('status', 'Completed').gte('updated_at', `${today}T00:00:00.000Z`).lt('updated_at', tomorrowStart)
  ]);
  if (activeTasks.error) throw activeTasks.error;
  if (completedToday.error) throw completedToday.error;
  return { active: activeTasks.count || 0, completedToday: completedToday.count || 0 };
}
export async function createTask(task) {
  const { data, error } = await supabase.from('tasks').insert(task).select().single();
  if (error) throw error;
  await logActivity({ businessId: task.business_id, action: `Created task “${task.title}”`, entityType: 'task', entityId: data.id });
  return data;
}
export async function updateTask(id, businessId, changes) {
  const { data, error } = await supabase.from('tasks').update({ ...changes, updated_at: new Date().toISOString() }).eq('id', id).eq('business_id', businessId).select().single();
  if (error) throw error; return data;
}
export async function deleteTask(id, businessId) {
  const { error } = await supabase.from('tasks').delete().eq('id', id).eq('business_id', businessId);
  if (error) throw error;
  await logActivity({ businessId, action: 'Deleted a task', entityType: 'task', entityId: id });
}
