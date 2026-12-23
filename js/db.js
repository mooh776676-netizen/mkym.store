import {supabase} from './supabaseClient.js';
const localDemo=()=>location.hostname==='127.0.0.1'||location.hostname==='localhost';
export async function getProducts(){if(localDemo())return {data:[],error:null};const {data,error}=await supabase.from('products').select('id,name,product_id,description,price,sale_price,image_path,category,brand_id,is_trending,is_out_of_stock,colors,sizes,brands(name)').eq('is_active',true).order('created_at',{ascending:false});return error?{data:[],error}: {data:data||[],error:null}}
export async function getBrands(){if(localDemo())return [];const {data}=await supabase.from('brands').select('*').order('name');return data||[]}
export async function getReviews(){if(localDemo())return [];const {data}=await supabase.from('reviews').select('*').eq('is_approved',true).order('created_at',{ascending:false});return data||[]}
export async function getSettings(){if(localDemo())return {};const {data}=await supabase.from('store_settings').select('*');return Object.fromEntries((data||[]).map(x=>[x.key,x.value]))}
export async function getCategories(){if(localDemo())return [];const {data}=await supabase.from('categories').select('*').order('name');return data||[]}
export async function logOrder(order){return supabase.from('orders_log').insert(order)}
export async function uploadImage(file,bucket='products'){const ext=file.type.includes('png')?'png':'webp';const path=`${crypto.randomUUID()}.${ext}`;const {error}=await supabase.storage.from(bucket).upload(path,file,{contentType:file.type,upsert:false});if(error)throw error;return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl}
