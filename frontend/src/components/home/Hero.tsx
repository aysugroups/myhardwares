import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { ArrowRight, ArrowUpRight, ShieldCheck, Truck, Headphones, Sparkles, ChevronLeft, ChevronRight } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { categoryService } from '@/services/categoryService'

const CATEGORY_VISUALS = [
  { match: /door/i, image: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1800&q=90', kicker: 'A STRONG FIRST IMPRESSION', title: 'Doors, made to stand out.' },
  { match: /lock|security/i, image: 'https://images.unsplash.com/photo-1558008258-3256797b43f3?auto=format&fit=crop&w=1800&q=90', kicker: 'SECURITY MEETS DESIGN', title: 'Every detail. Locked in.' },
  { match: /plywood|board|timber/i, image: 'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1800&q=90', kicker: 'THE FOUNDATION OF GREAT SPACES', title: 'Build beautifully. Build better.' },
  { match: /kitchen|chimney|hob|appliance/i, image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1800&q=90', kicker: 'MADE FOR MODERN LIVING', title: 'A better kitchen starts here.' },
  { match: /hardware|handle|hinge|fitting|cabinet|wardrobe/i, image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1800&q=90', kicker: 'THE FINISH IS IN THE DETAILS', title: 'Small details. Big difference.' },
]
const FALLBACK_VISUAL = { image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1800&q=90', kicker: 'THE MY HARDWARES EDIT', title: 'Designed for everyday living.' }

export function Hero() {
  const { data: categories = [] } = useQuery({ queryKey: ['categories'], queryFn: () => categoryService.list() })
  const [active, setActive] = useState(0)
  const reduceMotion = useReducedMotion()
  const slides = useMemo(() => categories.map((category: any) => {
    const match = CATEGORY_VISUALS.find((visual) => visual.match.test(`${category.name || ''} ${category.slug || ''}`))
    return {
      id: category.id,
      name: category.name || 'Explore category',
      slug: category.slug,
      image: category.image_url || match?.image || FALLBACK_VISUAL.image,
      kicker: match?.kicker || 'CURATED FOR YOUR SPACE',
      title: match?.title || `Explore ${category.name || 'our collection'}.`,
    }
  }), [categories])
  const current = slides.length ? slides[active % slides.length] : { id: 'all', name: 'All products', slug: '', ...FALLBACK_VISUAL }

  useEffect(() => {
    if (reduceMotion || slides.length < 2) return
    const timer = window.setInterval(() => setActive((index) => (index + 1) % slides.length), 5200)
    return () => window.clearInterval(timer)
  }, [slides.length, reduceMotion])

  const changeSlide = (direction: number) => setActive((index) => (index + direction + Math.max(slides.length, 1)) % Math.max(slides.length, 1))

  return (
    <section className="mh-hero">
      <div className="container-x mh-hero__grid">
        <motion.div className="mh-hero__copy" initial={reduceMotion ? false : { opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .65 }}>
          <span className="mh-eyebrow"><Sparkles className="h-3.5 w-3.5" /> THE DETAILS MAKE THE DIFFERENCE</span>
          <h1>Hardware that<br /><em>finishes the space.</em></h1>
          <p>Discover trusted locks, architectural hardware, furniture fittings and kitchen essentials — thoughtfully selected for better spaces.</p>
          <div className="mh-hero__actions">
            <Link to="/products" className="mh-button">Explore products <ArrowRight className="h-4 w-4" /></Link>
            <Link to="/categories" className="mh-text-link">Browse categories <ArrowRight className="h-4 w-4" /></Link>
          </div>
          <div className="mh-hero__proof">
            <span><ShieldCheck /> Genuine products</span>
            <span><Truck /> Delivery across India</span>
            <span><Headphones /> Expert assistance</span>
          </div>
        </motion.div>
        <div className="mh-hero__visual" aria-label="Featured product categories">
          <AnimatePresence mode="wait">
            <motion.div key={current.id} className="mh-hero__slide" initial={reduceMotion ? false : { opacity: 0, scale: 1.025, x: 18 }} animate={{ opacity: 1, scale: 1, x: 0 }} exit={reduceMotion ? undefined : { opacity: 0, scale: .985, x: -14 }} transition={{ duration: .65, ease: [0.22, 1, 0.36, 1] }}>
              <img src={current.image} alt={`${current.name} premium product category`} />
              <div className="mh-hero__image-shade" />
              <div className="mh-hero__image-note"><small>{current.kicker}</small><strong>{current.title}</strong><Link to={current.slug ? `/category/${current.slug}` : '/categories'}>Discover collection <ArrowUpRight className="h-4 w-4" /></Link></div>
            </motion.div>
          </AnimatePresence>
          <div className="mh-hero__slider-controls">
            <span className="mh-hero__slide-count">{String(active + 1).padStart(2, '0')} <i /> {String(Math.max(slides.length, 1)).padStart(2, '0')}</span>
            <div className="mh-hero__dots" aria-label="Choose category slide">
              {slides.map((slide: any, index: number) => <button key={slide.id} type="button" aria-label={`Show ${slide.name}`} aria-current={index === active ? 'true' : undefined} className={index === active ? 'is-active' : ''} onClick={() => setActive(index)} />)}
            </div>
            <div className="mh-hero__arrows"><button type="button" aria-label="Previous category" onClick={() => changeSlide(-1)}><ChevronLeft /></button><button type="button" aria-label="Next category" onClick={() => changeSlide(1)}><ChevronRight /></button></div>
          </div>
          <div className="mh-hero__floating"><span className="mh-hero__floating-mark">MH</span><span><small>QUALITY IN EVERY DETAIL</small><strong>Make it yours.</strong></span></div>
        </div>
      </div>
      <div className="mh-hero__bottom"><span>CURATED HARDWARE</span><i /><span>THOUGHTFUL DESIGN</span><i /><span>BUILT TO LAST</span></div>
    </section>
  )
}
