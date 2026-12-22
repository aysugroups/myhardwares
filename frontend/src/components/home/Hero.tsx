import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, ShieldCheck, Truck, Star, Sparkles, Snowflake } from 'lucide-react'

const HERO_IMG = 'https://images.unsplash.com/photo-1583691028182-e8f01e74bfa2?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200'

export function Hero() {
  return (
    <section className="holiday-hero relative overflow-hidden">
      <div className="holiday-hero__glow holiday-hero__glow--one" />
      <div className="holiday-hero__glow holiday-hero__glow--two" />
      <div className="holiday-hero__ornament holiday-hero__ornament--one" aria-hidden="true">✦</div>
      <div className="holiday-hero__ornament holiday-hero__ornament--two" aria-hidden="true">❄</div>

      <div className="container-x relative z-10 grid lg:grid-cols-2 gap-10 lg:gap-14 items-center py-14 md:py-20">
        <motion.div
          initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="holiday-kicker mb-5"><Snowflake className="w-3.5 h-3.5" /> THE HOLIDAY COLLECTION · 2026–27</span>
          <p className="holiday-eyebrow">A brighter season starts at home</p>
          <h1 className="font-heading font-bold text-4xl sm:text-5xl lg:text-[4.35rem] leading-[1.04] tracking-tight text-white">
            Make Every Corner <span className="holiday-title-accent">Shine.</span>
          </h1>
          <p className="text-white/75 text-base sm:text-lg mt-5 max-w-lg leading-relaxed">
            Thoughtful details. Lasting quality. Discover premium locks, fittings, architectural hardware and tools for every space worth making special.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 mt-7">
            <Link to="/products" className="holiday-button text-center justify-center min-h-[48px]" data-testid="hero-shop-now">Shop the Collection <ArrowRight className="w-4 h-4" /></Link>
            <Link to="/categories" className="holiday-button-secondary text-center justify-center min-h-[48px]" data-testid="hero-explore">Explore Categories</Link>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-3 mt-8 text-xs sm:text-sm">
            <span className="flex items-center gap-2 text-white/75"><Truck className="w-4 h-4 text-orange-300 shrink-0" /> Fast delivery</span>
            <span className="flex items-center gap-2 text-white/75"><ShieldCheck className="w-4 h-4 text-orange-300 shrink-0" /> Genuine products</span>
            <span className="flex items-center gap-2 text-white/75"><Star className="w-4 h-4 text-amber-300 fill-amber-300 shrink-0" /> Trusted quality</span>
          </div>
          <div className="holiday-newyear-note mt-9">
            <span className="holiday-newyear-note__line" />
            <span>GOOD THINGS AHEAD</span>
            <strong>HELLO, 2027</strong>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="relative"
        >
          <div className="holiday-image-frame">
            <img src={HERO_IMG} alt="Premium home hardware collection" className="w-full h-full object-cover" />
            <div className="holiday-image-vignette" />
            <div className="holiday-image-caption">
              <span>THE FINISHING TOUCH</span>
              <strong>Made for the moments that matter.</strong>
            </div>
            <span className="holiday-image-star holiday-image-star--one" aria-hidden="true">✧</span>
            <span className="holiday-image-star holiday-image-star--two" aria-hidden="true">✦</span>
          </div>
          <motion.div
            animate={{ y: [0, -8, 0] }} transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
            className="holiday-floating-card holiday-floating-card--top hidden sm:block"
          >
            <span className="holiday-floating-card__icon">✳</span>
            <span><small>GIFT YOUR HOME</small><strong>Beautiful details</strong></span>
          </motion.div>
          <motion.div
            animate={{ y: [0, 8, 0] }} transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            className="holiday-floating-card holiday-floating-card--bottom hidden sm:flex"
          >
            <span className="holiday-floating-card__rating">★★★★★</span>
            <span><small>QUALITY THAT LASTS</small><strong>Everyday excellence</strong></span>
          </motion.div>
        </motion.div>
      </div>
      <div className="holiday-hero__bottom-rule" />
    </section>
  )
}
