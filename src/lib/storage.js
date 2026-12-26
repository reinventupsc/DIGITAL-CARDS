import { createClient } from '@supabase/supabase-js';

const STORAGE_KEY = 'little-things-pages-v1';
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const supabase = supabaseUrl && supabaseKey
  ? createClient(supabaseUrl, supabaseKey)
  : null;
export const hostedStorageEnabled = Boolean(supabase);

const readLocal = () => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); }
  catch { return {}; }
};
const writeLocal = (pages) => localStorage.setItem(STORAGE_KEY, JSON.stringify(pages));

export function createId() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function savePage(page) {
  const pages = readLocal();
  pages[page.id] = page;
  writeLocal(pages);
  if (supabase) {
    const { error } = await supabase.from('card_pages').upsert({
      slug: page.id,
      template_id: page.templateId,
      payload: page
    }, { onConflict: 'slug' });
    if (error) console.warn('Hosted save failed; this page remains on this device.', error.message);
  }
  return page;
}

export async function getPage(id) {
  const local = readLocal()[id];
  if (local) return local;
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('get_card_page', { page_slug: id });
  if (error) {
    console.error('Could not load hosted page:', error.message);
    return null;
  }
  const page = Array.isArray(data) ? data[0]?.payload : data?.payload;
  if (page) {
    const pages = readLocal();
    pages[id] = page;
    writeLocal(pages);
  }
  return page || null;
}

export async function getMyPages() {
  return Object.values(readLocal()).sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function deletePage(id) {
  const pages = readLocal();
  delete pages[id];
  writeLocal(pages);
  if (supabase) {
    const { error } = await supabase.from('card_pages').delete().eq('slug', id);
    if (error) console.warn('Hosted delete failed:', error.message);
  }
}

export async function imageToDataUrl(file) {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image file.');
  if (file.size > 12 * 1024 * 1024) throw new Error('Choose an image smaller than 12 MB.');
  const source = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
  const img = await new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = source;
  });
  const max = 1400;
  const ratio = Math.min(1, max / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * ratio);
  canvas.height = Math.round(img.height * ratio);
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.78);
}