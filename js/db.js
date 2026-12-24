import { supabase } from './supabaseClient.js';
import { DEFAULT_EXCHANGE_RATE } from './config.js';

const report = (table, error) => {
  console.error(`[MKYM/Supabase] تعذر تحميل ${table}.`, error);
  return { data: [], error };
};

const first = (row, ...keys) =>
  keys.map(key => row?.[key]).find(value => value !== undefined && value !== null && value !== '');

const sortNewest = rows =>
  [...rows].sort((a, b) =>
    new Date(b.created_at || b.updated_at || 0).getTime() - new Date(a.created_at || a.updated_at || 0).getTime()
    || Number(b.id || 0) - Number(a.id || 0)
  );

export function isVideoUrl(url = '') {
  const s = String(url || '').toLowerCase();
  return /\.(mp4|webm|mov|m4v)(\?|#|$)/.test(s) || s.startsWith('data:video/');
}

export function normalizeImages(row = {}) {
  const arr = Array.isArray(row.images) ? row.images.filter(Boolean).map(String) : [];
  const cover = first(row, 'image_url', 'image_path', 'image', 'photo_url') || '';
  const merged = [cover, ...arr].filter(Boolean);
  const unique = [...new Set(merged)].slice(0, 6);
  return { cover: unique[0] || '', gallery: unique };
}

export function mapProduct(row = {}) {
  const relation = Array.isArray(row.brands) ? row.brands[0] : row.brands;
  const { cover, gallery } = normalizeImages(row);
  const price = Number(first(row, 'price', 'selling_price', 'regular_price') || 0);
  const rawSale = Number(first(row, 'sale_price', 'discount_price', 'offer_price') || 0);
  const sale_price = rawSale > 0 && rawSale < price ? rawSale : 0;
  return {
    ...row,
    id: first(row, 'id', 'product_id'),
    product_id: first(row, 'product_id', 'sku', 'id'),
    name: String(first(row, 'name', 'product_name', 'title') || '').trim(),
    description: String(first(row, 'description', 'details', 'body') || ''),
    price,
    sale_price,
    image_url: cover,
    image_path: cover,
    images: gallery,
    category: String(first(row, 'category', 'category_name', 'type') || '').trim(),
    category_id: first(row, 'category_id', 'categoryId') ?? null,
    subcategory: String(first(row, 'subcategory', 'subcategory_name') || '').trim(),
    brand_id: first(row, 'brand_id', 'brandId') ?? relation?.id ?? null,
    brand: String(first(row, 'brand', 'brand_name') || relation?.name || '').trim(),
    store_id: first(row, 'store_id', 'storeId') ?? 1,
    created_at: first(row, 'created_at', 'updated_at') || null,
    is_trending: Boolean(row.is_trending || row.trending),
    is_out_of_stock: Boolean(row.is_out_of_stock || row.out_of_stock),
    is_active: row.is_active === undefined ? true : Boolean(row.is_active),
    colors: Array.isArray(row.colors) ? row.colors : [],
    sizes: Array.isArray(row.sizes) ? row.sizes : [],
    attributes: Array.isArray(row.attributes) ? row.attributes : []
  };
}

export async function getProducts() {
  const result = await supabase.from('products').select('id,product_id,sku,name,description,category,category_id,subcategory,brand,brand_id,store_id,price,sale_price,old_price,image_url,image_path,image,images,colors,sizes,attributes,is_trending,trending,is_out_of_stock,out_of_stock,is_active,sort_order,rating,created_at');
  if (result.error) return report('products', result.error);
  return {
    data: sortNewest((result.data || []).filter(row => row.is_active !== false).map(mapProduct)),
    error: null
  };
}

export async function getBrands() {
  const { data, error } = await supabase.from('brands').select('*');
  if (error) return report('brands', error);
  return {
    data: (data || [])
      .map(row => ({
        ...row,
        name: String(row.name || '').trim(),
        logo_url: first(row, 'logo_url', 'logo_path', 'image_url', 'image') || '',
        logo_path: first(row, 'logo_url', 'logo_path', 'image_url', 'image') || ''
      }))
      .sort((a, b) => a.name.localeCompare(b.name, 'ar')),
    error: null
  };
}

export async function getReviews() {
  const { data, error } = await supabase.from('reviews').select('*');
  if (error) return report('reviews', error);
  return { data: sortNewest(data || []), error: null };
}

export async function submitReview({ customer_name, body, rating }) {
  const payload = {
    customer_name: String(customer_name || 'عميل MKYM').trim(),
    body: String(body || '').trim(),
    rating: Number(rating || 5),
    is_approved: false
  };
  const res = await supabase.from('reviews').insert(payload);
  if (res.error) {
    // Fallback if schema uses comment/source instead of body/is_approved
    return supabase.from('reviews').insert({
      customer_name: payload.customer_name,
      comment: payload.body,
      rating: payload.rating,
      source: 'site'
    });
  }
  return res;
}

export async function getSettings() {
  const [settingsRes, rateRes] = await Promise.all([
    supabase.from('store_settings').select('*'),
    supabase.from('exchange_rates').select('*')
  ]);
  const settings = {};
  if (!settingsRes.error && Array.isArray(settingsRes.data) && settingsRes.data.length) {
    const firstRow = settingsRes.data[0];
    if ('key' in firstRow && 'value' in firstRow) {
      settingsRes.data.forEach(x => { settings[x.key] = x.value; });
    } else {
      Object.assign(settings, firstRow);
    }
  }
  if (!rateRes.error && Array.isArray(rateRes.data)) {
    const sar = rateRes.data.find(r => String(r.id).toLowerCase() === 'sar');
    if (sar && Number(sar.sar_to_yer) > 0) {
      settings.exchange_rate = Number(sar.sar_to_yer);
    }
  }
  if (!Number(settings.exchange_rate) || Number(settings.exchange_rate) <= 0) {
    settings.exchange_rate = DEFAULT_EXCHANGE_RATE;
  }
  settings.orders_whatsapp = '967776676326';
  return { data: settings, error: settingsRes.error || null };
}

export async function getCategories() {
  const { data, error } = await supabase.from('categories').select('*');
  if (error) return report('categories', error);
  return {
    data: (data || [])
      .map(row => ({
        ...row,
        name: String(row.name || '').trim(),
        parent_id: first(row, 'parent_id', 'parentId') ?? null
      }))
      .sort((a, b) => (Number(a.sort_order || 0) - Number(b.sort_order || 0)) || a.name.localeCompare(b.name, 'ar')),
    error: null
  };
}

export async function getPromoCards() {
  const { data, error } = await supabase.from('promo_cards').select('*');
  if (error) return { data: [], error };
  return {
    data: (data || [])
      .filter(p => p.is_active !== false)
      .sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0)),
    error: null
  };
}

export async function logOrder(order) {
  return supabase.from('orders_log').insert(order);
}

export async function compressImage(file, maxSize = 1200, quality = 0.82) {
  if (!file || !file.type?.startsWith('image/')) return file;
  return new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(blob => resolve(blob || file), 'image/webp', quality);
      };
      img.onerror = () => resolve(file);
      img.src = reader.result;
    };
    reader.onerror = () => resolve(file);
    reader.readAsDataURL(file);
  });
}

async function tryUpload(bucket, path, payload, contentType) {
  const { error } = await supabase.storage.from(bucket).upload(path, payload, { contentType, upsert: false });
  if (error) return { url: null, error };
  return { url: supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl, error: null };
}

export async function uploadImage(file, bucket = 'products') {
  const isVideo = Boolean(file?.type?.startsWith('video/') || isVideoUrl(file?.name || ''));
  const payload = isVideo ? file : await compressImage(file);
  const rawName = String(file?.name || '').toLowerCase();
  let contentType = payload?.type || file?.type || (isVideo ? 'video/mp4' : 'image/webp');
  let ext = 'webp';
  if (isVideo) {
    if (contentType.includes('webm') || rawName.endsWith('.webm')) { ext = 'webm'; contentType = 'video/webm'; }
    else if (contentType.includes('quicktime') || rawName.endsWith('.mov')) { ext = 'mov'; contentType = 'video/quicktime'; }
    else { ext = 'mp4'; contentType = 'video/mp4'; }
  } else {
    ext = contentType.includes('png') ? 'png' : contentType.includes('jpeg') ? 'jpg' : 'webp';
  }

  const path = `${crypto.randomUUID()}.${ext}`;
  const candidates = [...new Set([bucket, 'banners', 'promo_cards', 'products', 'images'])];
  let lastError = null;
  for (const target of candidates) {
    const res = await tryUpload(target, path, payload, contentType);
    if (res.url) return res.url;
    lastError = res.error;
  }
  throw lastError || new Error('تعذر رفع الملف إلى Supabase Storage.');
}

export async function uploadMedia(file, bucket = 'banners') {
  return uploadImage(file, bucket);
}

export const normalizeArabic = value =>
  String(value ?? '')
    .trim()
    .normalize('NFKC')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[إأآا]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ـ/g, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();

export const normalizeArabicDb = normalizeArabic;
