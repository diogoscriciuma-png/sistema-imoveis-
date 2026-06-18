import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  process.env.REACT_APP_SUPABASE_URL,
  process.env.REACT_APP_SUPABASE_ANON_KEY
);

// ── Imóveis ────────────────────────────────────────────────

export async function loadProperties() {
  const { data, error } = await supabase
    .from('imoveis')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) { console.error(error); return []; }
  return data || [];
}

export async function saveProperty(prop) {
  const { id, photos, created_at, ...fields } = prop;
  if (id) {
    const { error } = await supabase.from('imoveis').update(fields).eq('id', id);
    if (error) throw error;
    return id;
  } else {
    const { data, error } = await supabase.from('imoveis').insert(fields).select().single();
    if (error) throw error;
    return data.id;
  }
}

export async function deleteProperty(id) {
  // Remove photos from storage
  const { data: files } = await supabase.storage.from('fotos').list(String(id));
  if (files?.length) {
    await supabase.storage.from('fotos').remove(files.map(f => `${id}/${f.name}`));
  }
  const { error } = await supabase.from('imoveis').delete().eq('id', id);
  if (error) throw error;
}

// ── Fotos ──────────────────────────────────────────────────

export async function uploadPhoto(propertyId, file) {
  const ext = file.name.split('.').pop();
  const path = `${propertyId}/${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from('fotos').upload(path, file, { upsert: true });
  if (error) throw error;
  const { data } = supabase.storage.from('fotos').getPublicUrl(path);
  return data.publicUrl;
}

export async function deletePhoto(url) {
  const path = url.split('/fotos/')[1];
  if (path) await supabase.storage.from('fotos').remove([path]);
}
