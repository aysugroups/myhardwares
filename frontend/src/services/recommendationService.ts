import { supabase, isSupabaseConfigured } from '@/lib/supabase'

export const recommendationService = {
  async forProducts(productIds: string[], limit = 6) {
    if (!isSupabaseConfigured || !productIds.length) return []
    const { data, error } = await supabase
      .from('product_recommendations')
      .select('source_product_id,recommendation_type,offer_type,offer_value,offer_label,offer_starts_at,offer_ends_at,recommended_product:products!product_recommendations_recommended_product_id_fkey(id,name,slug,price,sale_price,stock,status,images:product_images(url,is_primary),brand:brands(name))')
      .in('source_product_id', productIds)
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .limit(limit * productIds.length)
    if (error) {
      if (error.code === '42P01' || error.code === 'PGRST205') return []
      throw error
    }
    const seen = new Set(productIds)
    return (data || []).flatMap((row: any) => {
      const p = row.recommended_product
      if (!p || p.status !== 'published' || p.stock <= 0 || seen.has(p.id)) return []
      seen.add(p.id)
      const images = p.images || []
      return [{ ...p, primary_image: images.find((i: any) => i.is_primary)?.url || images[0]?.url || null, source_product_id: row.source_product_id, recommendation_type: row.recommendation_type, offer_type: row.offer_type, offer_value: row.offer_value, offer_label: row.offer_label, offer_starts_at: row.offer_starts_at, offer_ends_at: row.offer_ends_at }]
    }).slice(0, limit)
  },
  async adminList() {
    if (!isSupabaseConfigured) return []
    const { data, error } = await supabase
      .from('product_recommendations')
      .select('id,source_product_id,recommended_product_id,sort_order,is_active,recommendation_type,offer_type,offer_value,offer_label,offer_starts_at,offer_ends_at,source:products!product_recommendations_source_product_id_fkey(id,name,sku),recommended:products!product_recommendations_recommended_product_id_fkey(id,name,sku,price,sale_price)')
      .order('sort_order')
    if (error) throw error
    return data || []
  },

  async forAdminSource(sourceProductId: string) {
    if (!isSupabaseConfigured) return []
    const { data, error } = await supabase.from('product_recommendations')
      .select('id,source_product_id,recommended_product_id,sort_order,is_active,recommendation_type,offer_type,offer_value,offer_label,offer_starts_at,offer_ends_at,recommended:products!product_recommendations_recommended_product_id_fkey(id,name,sku,price,sale_price)')
      .eq('source_product_id', sourceProductId).order('sort_order')
    if (error) throw error
    return data || []
  },
  async saveForSource(sourceProductId: string, rows: any[]) {
    if (!isSupabaseConfigured) throw new Error('Connect the Supabase project before saving recommendations.')
    const cleaned = rows.map((r, index) => {
      const offerType = r.offer_type || 'none'
      const offerValue = offerType === 'none' ? null : Number(r.offer_value)
      if (offerType !== 'none' && (!Number.isFinite(offerValue) || offerValue <= 0 || (offerType === 'percentage' && offerValue > 100))) {
        throw new Error('Enter a valid discount for every active offer.')
      }
      return {
        source_product_id: sourceProductId,
        recommended_product_id: r.recommended_product_id,
        sort_order: index,
        is_active: Boolean(r.is_active),
        recommendation_type: r.recommendation_type || 'complete_setup',
        offer_type: offerType,
        offer_value: offerValue,
        offer_label: r.offer_label || null,
        offer_starts_at: r.offer_starts_at ? new Date(r.offer_starts_at).toISOString() : null,
        offer_ends_at: r.offer_ends_at ? new Date(r.offer_ends_at).toISOString() : null,
      }
    })
    if (cleaned.length) {
      const { error } = await supabase.from('product_recommendations').upsert(cleaned, { onConflict: 'source_product_id,recommended_product_id' })
      if (error) throw error
    }
    const keepIds = cleaned.map((r) => r.recommended_product_id)
    let del = supabase.from('product_recommendations').delete().eq('source_product_id', sourceProductId)
    if (keepIds.length) del = del.not('recommended_product_id', 'in', `(${keepIds.join(',')})`)
    const { error: deleteError } = await del
    if (deleteError) throw deleteError
  },
  async create(sourceProductId: string, recommendedProductId: string, sortOrder = 0) {
    if (!isSupabaseConfigured) throw new Error('Connect the Supabase project before configuring recommendations.')
    const { error } = await supabase.from('product_recommendations').insert({
      source_product_id: sourceProductId, recommended_product_id: recommendedProductId, sort_order: sortOrder, is_active: true,
    })
    if (error) throw error
  },
  async remove(id: string) {
    if (!isSupabaseConfigured) throw new Error('Connect the Supabase project before editing recommendations.')
    const { error } = await supabase.from('product_recommendations').delete().eq('id', id)
    if (error) throw error
  },
}
