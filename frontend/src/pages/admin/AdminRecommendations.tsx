import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Plus, Trash2, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { recommendationService } from '@/services/recommendationService'
import { productService } from '@/services/productService'

export default function AdminRecommendations() {
  const [sourceId, setSourceId] = useState('')
  const [recommendedId, setRecommendedId] = useState('')
  const [saving, setSaving] = useState(false)
  const { data: products = [] } = useQuery({ queryKey: ['admin-recommendation-products'], queryFn: async () => (await productService.list({ pageSize: 100 })).items })
  const { data: mappings = [], refetch } = useQuery({ queryKey: ['admin-recommendations'], queryFn: () => recommendationService.adminList() })

  const save = async () => {
    if (!sourceId || !recommendedId || sourceId === recommendedId) return toast.error('Choose two different products')
    setSaving(true)
    try {
      await recommendationService.create(sourceId, recommendedId, mappings.length)
      toast.success('Recommendation added')
      setSourceId('')
      setRecommendedId('')
      await refetch()
    } catch (e: any) { toast.error(e.message || 'Could not add recommendation') }
    finally { setSaving(false) }
  }
  const remove = async (id: string) => {
    try { await recommendationService.remove(id); toast.success('Recommendation removed'); await refetch() }
    catch (e: any) { toast.error(e.message || 'Could not remove recommendation') }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3"><div className="w-11 h-11 rounded-xl bg-brand-light text-brand flex items-center justify-center"><Sparkles className="w-5 h-5" /></div><div><h1 className="font-heading font-bold text-2xl md:text-3xl">Product Recommendations</h1><p className="text-sm text-ink-muted">Choose relevant add-ons to show in customers' carts.</p></div></div>
      <div className="card p-5 grid md:grid-cols-[1fr_1fr_auto] gap-3 items-end">
        <label className="text-sm font-medium">When cart contains<select value={sourceId} onChange={(e) => setSourceId(e.target.value)} className="input-field mt-1"><option value="">Select source product</option>{products.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label className="text-sm font-medium">Recommend this product<select value={recommendedId} onChange={(e) => setRecommendedId(e.target.value)} className="input-field mt-1"><option value="">Select add-on product</option>{products.filter((p: any) => p.id !== sourceId).map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <Button onClick={save} loading={saving}><Plus className="w-4 h-4" /> Add mapping</Button>
      </div>
      {mappings.length === 0 ? <EmptyState icon={Sparkles} title="No recommendations configured" description="Add a source product and its compatible add-on above." /> : <div className="card divide-y divide-line">{mappings.map((m: any) => <div key={m.id} className="p-4 flex items-center gap-3"><div className="min-w-0 flex-1"><p className="font-medium text-sm">{m.source?.name || 'Unknown product'}</p><p className="text-xs text-ink-muted mt-0.5">recommends</p><p className="font-medium text-sm text-brand">{m.recommended?.name || 'Unknown product'}</p></div><button onClick={() => remove(m.id)} className="p-2 rounded-lg text-red-500 hover:bg-red-50" aria-label="Remove recommendation"><Trash2 className="w-4 h-4" /></button></div>)}</div>}
    </div>
  )
}
