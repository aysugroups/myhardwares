import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Check, Plus, Sparkles, ShoppingBag } from 'lucide-react'
import { toast } from 'sonner'
import { recommendationService } from '@/services/recommendationService'
import { useCartStore } from '@/store/cartStore'
import { effectivePrice, formatINR, stockLabel } from '@/lib/utils'

export function CartRecommendations() {
  const items = useCartStore((s) => s.items)
  const add = useCartStore((s) => s.add)
  const existing = useMemo(() => new Set(items.map((i) => i.product_id)), [items])
  const sourceIds = items.map((i) => i.product_id)
  const { data: products = [] } = useQuery({
    queryKey: ['cart-recommendations', sourceIds.slice().sort().join(',')],
    queryFn: () => recommendationService.forProducts(sourceIds),
    enabled: sourceIds.length > 0,
  })
  const [selected, setSelected] = useState<Record<string, boolean>>({})
  const available = products.filter((p: any) => !existing.has(p.id) && stockLabel(p.stock) !== 'out')
  const cartSubtotal = items.reduce((sum, item) => sum + effectivePrice(item.product) * item.quantity, 0)
  const selectedProducts = available.filter((p: any) => selected[p.id] ?? true)
  const addOnTotal = selectedProducts.reduce((sum: number, p: any) => sum + effectivePrice(p), 0)
  const now = Date.now()
  const offerSavings = selectedProducts.reduce((sum: number, p: any) => {
    const starts = p.offer_starts_at ? new Date(p.offer_starts_at).getTime() : 0
    const ends = p.offer_ends_at ? new Date(p.offer_ends_at).getTime() : Number.POSITIVE_INFINITY
    if (!p.offer_type || p.offer_type === 'none' || now < starts || now > ends) return sum
    const price = effectivePrice(p)
    const value = Number(p.offer_value || 0)
    const saving = p.offer_type === 'percentage' ? price * Math.min(100, value) / 100 : Math.min(price, value)
    return sum + Math.max(0, saving)
  }, 0)
  const bundleTotal = Math.max(0, cartSubtotal + addOnTotal - offerSavings)

  if (!available.length) return null

  const toggle = (id: string) => setSelected((s) => ({ ...s, [id]: !(s[id] ?? true) }))
  const addSelected = () => {
    if (!selectedProducts.length) return
    selectedProducts.forEach((p: any) => add(p, 1))
    toast.success(selectedProducts.length + ' recommended item' + (selectedProducts.length > 1 ? 's' : '') + ' added to cart')
  }

  return (
    <section className="card p-4 sm:p-5 space-y-4" aria-label="Recommended products for your cart">
      <div>
        <p className="text-brand text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5" /> Selected for your cart</p>
        <h3 className="font-heading font-semibold text-lg mt-1">Complete your setup</h3>
        <p className="text-sm text-ink-muted">Relevant add-ons matched to the products already in your cart.</p>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        {available.map((p: any) => {
          const checked = selected[p.id] ?? true
          const offerStarts = p.offer_starts_at ? new Date(p.offer_starts_at).getTime() : 0
          const offerEnds = p.offer_ends_at ? new Date(p.offer_ends_at).getTime() : Number.POSITIVE_INFINITY
          const offerActive = Boolean(p.offer_type && p.offer_type !== 'none' && now >= offerStarts && now <= offerEnds)
          const basePrice = effectivePrice(p)
          const offerValue = Number(p.offer_value || 0)
          const offeredPrice = offerActive ? Math.max(0, basePrice - (p.offer_type === 'percentage' ? basePrice * Math.min(100, offerValue) / 100 : Math.min(basePrice, offerValue))) : basePrice
          return <button type="button" key={p.id} onClick={() => toggle(p.id)} aria-pressed={checked} className={'text-left flex gap-3 p-3 rounded-xl border transition-colors ' + (checked ? 'border-brand bg-brand-light/30' : 'border-line bg-white')}>
            <span className={'w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ' + (checked ? 'bg-brand border-brand text-white' : 'border-gray-300')}>{checked && <Check className="w-3.5 h-3.5" />}</span>
            <img src={p.primary_image || '/logo-icon.png'} alt={p.name} className="w-16 h-16 rounded-lg object-cover bg-warm shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium line-clamp-2">{p.name}</span>
              {p.brand?.name && <span className="block text-xs text-ink-muted mt-0.5">{p.brand.name}</span>}
              <span className="block text-brand font-semibold mt-1">{formatINR(offeredPrice)}</span>
              {offerActive && <span className="block text-xs text-emerald-700 mt-0.5">{p.offer_label || (p.offer_type === 'percentage' ? String(p.offer_value) + '% bundle offer' : '₹' + String(p.offer_value) + ' bundle offer')}</span>}
              {p.recommendation_type && <span className="block text-[11px] text-ink-muted mt-0.5">{({ complete_setup: 'Complete your setup', frequently_bought_together: 'Frequently bought together', compatible_accessory: 'Compatible accessory', similar_product: 'You may also like' } as Record<string, string>)[p.recommendation_type] || 'Recommended for you'}</span>}
              <span className="block text-xs text-emerald-700 mt-1">{p.stock} available</span>
            </span>
          </button>
        })}
      </div>

      <div className="rounded-xl bg-warm/70 p-4 space-y-2">
        <div className="flex items-center gap-2 font-semibold text-sm"><ShoppingBag className="w-4 h-4 text-brand" /> Your bundle summary</div>
        <div className="flex justify-between gap-3 text-sm"><span className="text-ink-muted">Current cart</span><span>{formatINR(cartSubtotal)}</span></div>
        <div className="flex justify-between gap-3 text-sm"><span className="text-ink-muted">Selected add-ons ({selectedProducts.length})</span><span>{formatINR(addOnTotal)}</span></div>
        {offerSavings > 0 && <div className="flex justify-between gap-3 text-sm text-emerald-700"><span>Bundle savings</span><span>−{formatINR(offerSavings)}</span></div>}
        <div className="border-t border-line pt-2 flex justify-between gap-3 font-bold"><span>Cart + selected items</span><span className="text-brand text-lg">{formatINR(bundleTotal)}</span></div>
        <p className="text-xs text-ink-muted">Estimated merchandise total, before delivery charges and taxes if applicable. Final offer eligibility and pricing are revalidated securely at checkout.</p>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-ink-muted">{selectedProducts.length} recommended item{selectedProducts.length === 1 ? '' : 's'} selected</p>
        <button type="button" onClick={addSelected} disabled={!selectedProducts.length} className="btn-primary"><Plus className="w-4 h-4" /> Add selected to cart</button>
      </div>
    </section>
  )
}
