import { useQuery } from '@tanstack/react-query'
import { brandService } from '@/services/brandService'
import { Reveal } from '@/components/common/Reveal'

export function TrustedBrands() {
  const { data: brands = [] } = useQuery({ queryKey: ['brands'], queryFn: () => brandService.list() })
  const verifiedBrands = brands.filter((b: any) => b.is_active && typeof b.logo_url === 'string' && b.logo_url.trim().length > 0)
  if (!verifiedBrands.length) return null
  return (
    <section className="container-x py-14">
      <Reveal className="text-center mb-10">
        <p className="text-brand font-semibold uppercase tracking-wide text-sm">Trusted brands</p>
        <h2 className="font-heading font-bold text-3xl md:text-4xl tracking-tight mt-1">Only the names you can rely on</h2>
      </Reveal>
      <div className="flex flex-wrap items-center justify-center gap-4 md:gap-6">
        {verifiedBrands.map((b: any) => (
          <div key={b.id} className="card px-6 py-4 flex items-center justify-center min-w-[140px] h-20 grayscale hover:grayscale-0 transition-all">
            <img src={b.logo_url} alt={b.name} className="max-h-10 object-contain" />
          </div>
        ))}
      </div>
    </section>
  )
}
