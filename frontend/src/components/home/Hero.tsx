import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, ShieldCheck, Truck, Headphones, Sparkles } from 'lucide-react'

const HERO_IMG = 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1800&q=88'

export function Hero() {
  return (
    <section className="mh-hero">
      <div className="container-x mh-hero__grid">
        <motion.div className="mh-hero__copy" initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .65 }}>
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
        <motion.div className="mh-hero__visual" initial={{ opacity: 0, scale: .97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: .8, delay: .1 }}>
          <img src={HERO_IMG} alt="Contemporary premium interior with considered architectural details" />
          <div className="mh-hero__image-shade" />
          <div className="mh-hero__image-note"><small>THE MY HARDWARES EDIT</small><strong>Designed for everyday living.</strong></div>
          <div className="mh-hero__floating"><span className="mh-hero__floating-mark">MH</span><span><small>QUALITY IN EVERY DETAIL</small><strong>Make it yours.</strong></span></div>
        </motion.div>
      </div>
      <div className="mh-hero__bottom"><span>CURATED HARDWARE</span><i /><span>THOUGHTFUL DESIGN</span><i /><span>BUILT TO LAST</span></div>
    </section>
  )
}
