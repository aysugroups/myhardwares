import { supabase, isSupabaseConfigured } from '@/lib/supabase'

export const recommendationService = {
  async forProducts(productIds: string[], limit = 6) {
    if (!isSupabaseConfigured || !productIds.length) return []
    const { data, error } = await supabase
      .from('product_recommendations')
      .select('source_product_id, recommended_product:products!product_recommendations_recommended_product_id_fkey(id,name,slug,price,sale_price,stock,status,images:product_images(url,is_primary),brand:brands(name))')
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
      return [{ ...p, primary_image: images.find((i: any) => i.is_primary)?.url || images[0]?.url || null, source_product_id: row.source_product_id }]
    }).slice(0, limit)
  },
  async adminList() {
    if (!isSupabaseConfigured) return []
    const { data, error } = await supabase
      .from('product_recommendations')
      .select('id,source_product_id,recommended_product_id,sort_order,is_active,source:products!product_recommendations_source_product_id_fkey(id,name,sku),recommended:products!product_recommendations_recommended_product_id_fkey(id,name,sku)')
      .order('sort_order')
    if (error) throw error
    return data || []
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
