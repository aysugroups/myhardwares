import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Check, Plus, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { recommendationService } from '@/services/recommendationService'
import { useCartStore } from '@/store/cartStore'
import { effectivePrice, formatINR, stockLabel } from '@/lib/utils'

export function CartRecommendations() {
  const items = useCartStore((s) => s.items)
  const add = useCartStore((s) => s.add)
  const existing = new Set(items.map((i) => i.product_id))
  const sourceIds = items.map((i) => i.product_id)
  const { data: products = [] } = useQuery({
    queryKey: ['cart-recommendations', sourceIds.slice().sort().join(',')],
    queryFn: () => recommendationService.forProducts(sourceIds),
    enabled: sourceIds.length > 0,
  })
  const [selected, setSelected] = useState<Record<string, boolean>>({})
  const available = products.filter((p: any) => !existing.has(p.id) && stockLabel(p.stock) !== 'out')
  if (!available.length) return null
  const toggle = (id: string) => setSelected((s) => ({ ...s, [id]: !(s[id] ?? true) }))
  const addSelected = () => {
    const chosen = available.filter((p: any) => selected[p.id] ?? true)
    if (!chosen.length) return
    chosen.forEach((p: any) => add(p, 1))
    toast.success(chosen.length + ' recommended item' + (chosen.length > 1 ? 's' : '') + ' added to cart')
  }
  const selectedCount = available.filter((p: any) => selected[p.id] ?? true).length
  const selectedTotal = available.filter((p: any) => selected[p.id] ?? true).reduce((sum: number, p: any) => sum + effectivePrice(p), 0)
  return (
    <section className="card p-4 sm:p-5 space-y-4" aria-label="Frequently bought together">
      <div>
        <p className="text-brand text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5" /> Completes your setup</p>
        <h3 className="font-heading font-semibold text-lg mt-1">Frequently bought together</h3>
        <p className="text-sm text-ink-muted">Curated add-ons selected for the products in your cart.</p>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        {available.map((p: any) => {
          const checked = selected[p.id] ?? true
          return <button type="button" key={p.id} onClick={() => toggle(p.id)} aria-pressed={checked} className={'text-left flex gap-3 p-3 rounded-xl border transition-colors ' + (checked ? 'border-brand bg-brand-light/30' : 'border-line bg-white')}>
            <span className={'w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ' + (checked ? 'bg-brand border-brand text-white' : 'border-gray-300')}>{checked && <Check className="w-3.5 h-3.5" />}</span>
            <img src={p.primary_image || '/logo-icon.png'} alt={p.name} className="w-16 h-16 rounded-lg object-cover bg-warm shrink-0" />
            <span className="min-w-0 flex-1"><span className="block text-sm font-medium line-clamp-2">{p.name}</span><span className="block text-brand font-semibold mt-1">{formatINR(effectivePrice(p))}</span><span className="block text-xs text-emerald-700 mt-1">In stock · {p.stock} available</span></span>
          </button>
        })}
      </div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-line pt-4">
        <div><p className="text-xs text-ink-muted">{selectedCount} add-on{selectedCount === 1 ? '' : 's'} selected</p><p className="font-heading font-bold text-lg">{formatINR(selectedTotal)}</p></div>
        <button type="button" onClick={addSelected} disabled={!selectedCount} className="btn-primary"><Plus className="w-4 h-4" /> Add selected items</button>
      </div>
    </section>
  )
}
