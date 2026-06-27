import { supabase } from '../lib/supabase';

function chunkIds(ids: string[], size = 100): string[][] {
  const chunks: string[][] = [];
  for (let i = 0; i < ids.length; i += size) {
    chunks.push(ids.slice(i, i + size));
  }
  return chunks;
}

export async function batchFetchUsersByIds(
  userIds: string[]
): Promise<Map<string, { email: string }>> {
  const map = new Map<string, { email: string }>();
  const unique = [...new Set(userIds.filter(Boolean))];
  for (const chunk of chunkIds(unique)) {
    const { data, error } = await supabase.from('users').select('id, email').in('id', chunk);
    if (error) throw error;
    for (const row of data || []) {
      map.set(row.id, { email: row.email });
    }
  }
  return map;
}

export async function batchFetchAlumniByUserIds(
  userIds: string[]
): Promise<Map<string, { first_name: string; last_name: string; member_id: string }>> {
  const map = new Map<string, { first_name: string; last_name: string; member_id: string }>();
  const unique = [...new Set(userIds.filter(Boolean))];
  for (const chunk of chunkIds(unique)) {
    const { data, error } = await supabase
      .from('alumni')
      .select('user_id, first_name, last_name, member_id')
      .in('user_id', chunk);
    if (error) throw error;
    for (const row of data || []) {
      map.set(row.user_id, {
        first_name: row.first_name,
        last_name: row.last_name,
        member_id: row.member_id,
      });
    }
  }
  return map;
}

export async function batchFetchJobsByIds(
  jobIds: string[]
): Promise<Map<string, { title: string; company?: string }>> {
  const map = new Map<string, { title: string; company?: string }>();
  const unique = [...new Set(jobIds.filter(Boolean))];
  for (const chunk of chunkIds(unique)) {
    const { data, error } = await supabase.from('job_postings').select('id, title, company').in('id', chunk);
    if (error) throw error;
    for (const row of data || []) {
      map.set(row.id, { title: row.title, company: row.company });
    }
  }
  return map;
}
