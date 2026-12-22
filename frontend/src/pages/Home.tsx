import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Seo } from '@/components/common/Seo'
import { Hero } from '@/components/home/Hero'
import { CategoryStrip } from '@/components/home/CategoryStrip'
import { ProductRail } from '@/components/home/ProductRail'
import { WhyUs } from '@/components/home/WhyUs'
import { PromoBanner } from '@/components/home/PromoBanner'
import { TrustedBrands } from '@/components/home/TrustedBrands'
import { Reveal } from '@/components/common/Reveal'

function FestiveShowcase() {
  return (
    <section className="festive-showcase" aria-label="Christmas celebration">
      <div className="festive-showcase__garland" aria-hidden="true"><span /><span /><span /><span /><span /><span /><span /><span /><span /></div>
      <div className="container-x festive-showcase__inner">
        <div className="festive-showcase__scene" aria-hidden="true">
          <span className="festive-showcase__moon">✦</span>
          <span className="festive-showcase__tree-star">★</span>
          <div className="festive-showcase__tree">
            <i className="festive-showcase__tree-layer festive-showcase__tree-layer--one" />
            <i className="festive-showcase__tree-layer festive-showcase__tree-layer--two" />
            <i className="festive-showcase__tree-layer festive-showcase__tree-layer--three" />
            <i className="festive-showcase__tree-trunk" />
            <b className="festive-showcase__ornament festive-showcase__ornament--a" />
            <b className="festive-showcase__ornament festive-showcase__ornament--b" />
            <b className="festive-showcase__ornament festive-showcase__ornament--c" />
            <b className="festive-showcase__ornament festive-showcase__ornament--d" />
            <b className="festive-showcase__tree-light festive-showcase__tree-light--a" />
            <b className="festive-showcase__tree-light festive-showcase__tree-light--b" />
            <b className="festive-showcase__tree-light festive-showcase__tree-light--c" />
          </div>
          <span className="festive-showcase__santa">🎅</span>
          <span className="festive-showcase__gift festive-showcase__gift--one">🎁</span>
          <span className="festive-showcase__gift festive-showcase__gift--two">🎁</span>
          <span className="festive-showcase__lamp festive-showcase__lamp--one">🪔</span>
          <span className="festive-showcase__lamp festive-showcase__lamp--two">🪔</span>
          <span className="festive-showcase__bell">🔔</span>
          <span className="festive-showcase__snowflake festive-showcase__snowflake--one">❄</span>
          <span className="festive-showcase__snowflake festive-showcase__snowflake--two">✧</span>
        </div>
        <div className="festive-showcase__copy">
          <span className="festive-showcase__eyebrow"><span>✦</span> SEASON OF JOY · 2026 / 27 <span>✦</span></span>
          <h2>Make your home<br /><em>merry & bright.</em></h2>
          <p>From little finishing touches to the details that make a house feel like home, celebrate the season with a fresh touch of joy.</p>
          <div className="festive-showcase__chips"><span>🎄 Christmas magic</span><span>✨ New year sparkle</span><span>🪔 Warm wishes</span></div>
          <Link to="/products" className="festive-showcase__cta">Explore the festive edit <ArrowRight className="w-4 h-4" /></Link>
        </div>
      </div>
      <div className="festive-showcase__floor" aria-hidden="true" />
    </section>
  )
}

function FestiveEdit() {
  return (
    <section className="festive-edit" aria-label="Christmas and New Year collection">
      <div className="festive-edit__glow" />
      <div className="container-x festive-edit__inner">
        <div className="festive-edit__copy">
          <span className="festive-edit__eyebrow">✦ THE FESTIVE EDIT · 2026 / 27 ✦</span>
          <h2>A little sparkle.<br /><em>A lot of togetherness.</em></h2>
          <p>Make room for fresh beginnings. Explore thoughtful finishing touches, trusted hardware and everyday essentials for a home ready to welcome the new year.</p>
          <Link to="/products" className="festive-edit__link">Find your finishing touch <ArrowRight className="w-4 h-4" /></Link>
        </div>
        <div className="festive-edit__decor" aria-hidden="true">
          <span className="festive-edit__orbit festive-edit__orbit--one" /><span className="festive-edit__orbit festive-edit__orbit--two" />
          <span className="festive-edit__bauble festive-edit__bauble--red" /><span className="festive-edit__bauble festive-edit__bauble--gold" /><span className="festive-edit__bauble festive-edit__bauble--green" />
          <span className="festive-edit__star festive-edit__star--one">✦</span><span className="festive-edit__star festive-edit__star--two">✧</span>
          <span className="festive-edit__year">2027</span><span className="festive-edit__year-caption">A FRESH START</span>
        </div>
      </div>
    </section>
  )
}

export default function Home() {
  return (
    <>
      <Seo /><Hero /><FestiveShowcase /><FestiveEdit /><CategoryStrip />
      <ProductRail eyebrow="Handpicked" title="Featured Products" query={{ featured: true }} queryKey="featured" />
      <ProductRail eyebrow="Most loved" title="Best Sellers" query={{ bestSeller: true, sort: 'popularity' }} queryKey="bestsellers" />
      <ProductRail eyebrow="Just landed" title="New Arrivals" query={{ newArrival: true, sort: 'newest' }} queryKey="newarrivals" />
      <PromoBanner />
      <ProductRail eyebrow="Save more" title="Premium Deals" query={{ onSale: true }} viewAllTo="/deals" queryKey="deals" />
      <WhyUs /><TrustedBrands />
      <section className="container-x py-16"><Reveal>
        <div className="rounded-3xl border border-gray-100 bg-gradient-to-br from-brand-light/60 to-white p-10 md:p-16 text-center">
          <h2 className="font-heading font-bold text-3xl md:text-4xl tracking-tight">Ready to build something great?</h2>
          <p className="text-ink-muted mt-3 max-w-xl mx-auto">Browse the full MY HARDWARES catalog and get premium hardware delivered to your door.</p>
          <Link to="/products" className="btn-primary mt-8 inline-flex" data-testid="cta-shop-btn">Start Shopping <ArrowRight className="w-4 h-4" /></Link>
        </div>
      </Reveal></section>
    </>
  )
}
