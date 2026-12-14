import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Check, Plus, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { recommendationService } from '@/services/recommendationService'
import { useCartStore } from '@/store/cartStore'
import { effectivePrice, formatINR, stockLabel } from '@/lib/utils'

export function ProductRecommendations({ productId }: { productId: string }) {
  const add = useCartStore((s) => s.add)
  const cartItems = useCartStore((s) => s.items)
  const [addedIds, setAddedIds] = useState<string[]>([])
  const { data: products = [], isLoading, isError } = useQuery({
    queryKey: ['product-page-recommendations', productId],
    queryFn: () => recommendationService.forProducts([productId], 8),
    enabled: Boolean(productId),
  })

  const cartIds = useMemo(() => new Set(cartItems.map((item) => item.product_id)), [cartItems])
  const available = products.filter((p: any) => p.id !== productId && !cartIds.has(p.id) && stockLabel(p.stock) !== 'out')

  if (isLoading || (!available.length && !isError)) return null
  if (isError || !available.length) return null

  const addOne = (product: any) => {
    add(product, 1)
    setAddedIds((ids) => ids.includes(product.id) ? ids : [...ids, product.id])
    toast.success(product.name + ' added to cart')
  }

  return (
    <section className="mt-10 card p-5 sm:p-6 space-y-4" aria-label="Recommended products">
      <div>
        <p className="text-brand text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5" /> Selected for this product</p>
        <h2 className="font-heading font-bold text-xl mt-1">Complete your setup</h2>
        <p className="text-sm text-ink-muted">Compatible add-ons and products selected for this item.</p>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        {available.map((p: any) => {
          const price = effectivePrice(p)
          const now = Date.now()
          const starts = p.offer_starts_at ? new Date(p.offer_starts_at).getTime() : 0
          const ends = p.offer_ends_at ? new Date(p.offer_ends_at).getTime() : Number.POSITIVE_INFINITY
          const active = p.offer_type && p.offer_type !== 'none' && now >= starts && now <= ends
          const value = Number(p.offer_value || 0)
          const saving = active ? (p.offer_type === 'percentage' ? price * Math.min(100, value) / 100 : Math.min(price, value)) : 0
          const finalPrice = Math.max(0, price - saving)
          const added = addedIds.includes(p.id) || cartIds.has(p.id)
          const label = ({ complete_setup: 'Complete your setup', frequently_bought_together: 'Frequently bought together', compatible_accessory: 'Compatible accessory', similar_product: 'You may also like' } as Record<string, string>)[p.recommendation_type] || 'Recommended for you'
          return (
            <div key={p.id} className="flex gap-3 border border-line rounded-xl p-3">
              <img src={p.primary_image || '/logo-icon.png'} alt={p.name} className="w-20 h-20 rounded-lg object-cover bg-warm shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-brand font-semibold">{label}</p>
                <p className="text-sm font-medium line-clamp-2 mt-0.5">{p.name}</p>
                <p className="font-semibold text-ink mt-1">{formatINR(finalPrice)}</p>
                {saving > 0 && <p className="text-xs text-emerald-700">{p.offer_label || 'Bundle offer'} · Save {formatINR(saving)}</p>}
                <button type="button" onClick={() => addOne(p)} disabled={added} className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-brand disabled:text-emerald-700">
                  {added ? <><Check className="w-3.5 h-3.5" /> Added</> : <><Plus className="w-3.5 h-3.5" /> Add to cart</>}
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
