import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Seo } from '@/components/common/Seo'
import { Hero } from '@/components/home/Hero'
import { StoreDiscovery } from '@/components/home/StoreDiscovery'
import { ProductRail } from '@/components/home/ProductRail'
import { WhyUs } from '@/components/home/WhyUs'
import { PromoBanner } from '@/components/home/PromoBanner'
import { TrustedBrands } from '@/components/home/TrustedBrands'
import { Reveal } from '@/components/common/Reveal'

export default function Home() {
  return (
    <>
      <Seo />
      <Hero />
      <StoreDiscovery />
      <ProductRail eyebrow="Handpicked for you" title="Featured products" query={{ featured: true }} queryKey="featured" />
      <ProductRail eyebrow="Customer favourites" title="Best sellers" query={{ bestSeller: true, sort: 'popularity' }} queryKey="bestsellers" />
      <ProductRail eyebrow="Fresh to the collection" title="New arrivals" query={{ newArrival: true, sort: 'newest' }} queryKey="newarrivals" />
      <PromoBanner />
      <ProductRail eyebrow="Worth discovering" title="Special offers" query={{ onSale: true }} viewAllTo="/deals" queryKey="deals" />
      <WhyUs />
      <TrustedBrands />
      <section className="container-x py-16">
        <Reveal>
          <div className="rounded-3xl border border-gray-100 bg-gradient-to-br from-brand-light/60 to-white p-10 md:p-16 text-center">
            <span className="mh-eyebrow">PERSONAL SERVICE. PROJECT-SCALE SUPPORT.</span>
            <h2 className="font-heading font-bold text-3xl md:text-4xl tracking-tight mt-3">Planning a project or a bulk purchase?</h2>
            <p className="text-ink-muted mt-3 max-w-xl mx-auto">Tell us what you need. Our team can help you explore the right hardware for your space and requirements.</p>
            <div className="flex justify-center gap-3 flex-wrap mt-8">
              <Link to="/contact" className="btn-primary">Request assistance <ArrowRight className="w-4 h-4" /></Link>
              <Link to="/products" className="btn-secondary">Explore catalogue</Link>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  )
}
