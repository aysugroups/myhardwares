import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Heart, ShoppingBag, Minus, Plus, Truck, RefreshCw, ShieldCheck,
  ChevronRight, Check, ChevronLeft, ChevronRight as ArrowRight, X, ZoomIn,
  PackageCheck, BadgeCheck, Image as ImageIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { Seo } from '@/components/common/Seo'
import { Rating } from '@/components/ui/Rating'
import { PriceTag } from '@/components/common/PriceTag'
import { Button } from '@/components/ui/Button'
import { ProductGrid } from '@/components/product/ProductGrid'
import { ProductRecommendations } from '@/components/product/ProductRecommendations'
import { Reveal } from '@/components/common/Reveal'
import { Skeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { productService } from '@/services/productService'
import { reviewService } from '@/services/reviewService'
import { useCartStore } from '@/store/cartStore'
import { useWishlistStore } from '@/store/wishlistStore'
import { useAuthStore } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'
import { effectivePrice, stockLabel, formatDate, formatINR, discountPercent } from '@/lib/utils'

const TABS = ['Overview', 'Specifications', 'Shipping & Returns', 'Reviews'] as const

export default function ProductDetail() {
  const { slug = '' } = useParams()
  const navigate = useNavigate()
  const [qty, setQty] = useState(1)
  const [activeImg, setActiveImg] = useState(0)
  const [tab, setTab] = useState<(typeof TABS)[number]>('Overview')
  const [imageOpen, setImageOpen] = useState(false)

  const { data: product, isLoading } = useQuery({ queryKey: ['product', slug], queryFn: () => productService.getBySlug(slug) })
  const { data: related = [] } = useQuery({ queryKey: ['related', product?.id], queryFn: () => productService.related(product.category_id, product.id), enabled: !!product?.id })
  const { data: reviews = [] } = useQuery({ queryKey: ['reviews', product?.id], queryFn: () => reviewService.forProduct(product.id), enabled: !!product?.id })

  const add = useCartStore((s) => s.add)
  const setCartOpen = useUIStore((s) => s.setCartOpen)
  const user = useAuthStore((s) => s.user)
  const has = useWishlistStore((s) => (product ? s.ids.has(product.id) : false))
  const toggle = useWishlistStore((s) => s.toggle)

  useEffect(() => {
    setQty(1)
    setActiveImg(0)
    setTab('Overview')
    setImageOpen(false)
  }, [slug])

  const images = useMemo(() => {
    if (!product) return []
    const gallery = (product.images || []).filter((image: any) => image?.url)
    if (gallery.length) return gallery
    return product.primary_image ? [{ url: product.primary_image, is_primary: true }] : []
  }, [product])

  useEffect(() => {
    if (!imageOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setImageOpen(false)
      if (event.key === 'ArrowRight') setActiveImg((current) => (current + 1) % Math.max(images.length, 1))
      if (event.key === 'ArrowLeft') setActiveImg((current) => (current - 1 + Math.max(images.length, 1)) % Math.max(images.length, 1))
    }
    window.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = ''
    }
  }, [imageOpen, images.length])

  if (isLoading) {
    return (
      <div className="container-x py-10 grid lg:grid-cols-2 gap-10">
        <Skeleton className="aspect-square rounded-3xl" />
        <div className="space-y-4"><Skeleton className="h-8 w-3/4" /><Skeleton className="h-6 w-1/3" /><Skeleton className="h-24" /><Skeleton className="h-12 w-full" /></div>
      </div>
    )
  }
  if (!product) return <div className="container-x"><EmptyState title="Product not found" description="This product may have been removed." action={<Link to="/products" className="btn-primary">Browse products</Link>} /></div>

  const stock = stockLabel(product.stock, product.low_stock_threshold)
  const price = effectivePrice(product)
  const savings = discountPercent(Number(product.price), product.sale_price)
  const changeImage = (direction: number) => setActiveImg((current) => (current + direction + images.length) % images.length)

  const doAdd = (open = true) => {
    if (stock === 'out') return
    add(product, qty)
    toast.success(`${product.name} added to cart`)
    if (open) setCartOpen(true)
  }
  const buyNow = () => {
    if (stock === 'out') return
    doAdd(false)
    navigate('/checkout')
  }
  const onWish = async () => {
    if (!user) { toast.error('Please log in to save items'); navigate('/login'); return }
    try {
      const added = await toggle(product.id)
      toast[added ? 'success' : 'message'](added ? 'Added to wishlist' : 'Removed from wishlist')
    } catch {
      toast.error('Could not update wishlist. Please try again.')
    }
  }

  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'Product', name: product.name, sku: product.sku,
    description: product.short_description, image: images.map((image: any) => image.url), brand: product.brand?.name,
    offers: { '@type': 'Offer', priceCurrency: 'INR', price, availability: stock === 'out' ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock' },
    ...(product.review_count ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: product.rating, reviewCount: product.review_count } } : {}),
  }

  return (
    <>
      <Seo title={product.seo_title || product.name} description={product.seo_description || product.short_description} image={product.primary_image} jsonLd={jsonLd} />
      <div className="mh-product-page">
        <div className="container-x pt-5 pb-12 md:pt-8 md:pb-16">
          <nav className="mh-product-breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link><ChevronRight />
            <Link to="/products">Products</Link><ChevronRight />
            {product.category && <><Link to={`/category/${product.category.slug}`}>{product.category.name}</Link><ChevronRight /></>}
            <span aria-current="page">{product.name}</span>
          </nav>

          <div className="mh-product-layout">
            <section className="mh-product-gallery" aria-label="Product images">
              <div className="mh-product-main-image">
                {images[activeImg]?.url ? (
                  <button type="button" className="mh-product-image-trigger" onClick={() => setImageOpen(true)} aria-label="Open product image zoom">
                    <img src={images[activeImg].url} alt={product.name} fetchPriority="high" />
                    <span className="mh-product-zoom"><ZoomIn /> View details</span>
                  </button>
                ) : (
                  <div className="mh-product-no-image"><ImageIcon /><span>Product image coming soon</span></div>
                )}
                {savings > 0 && <span className="mh-product-sale-tag">SAVE {savings}%</span>}
                {images.length > 1 && (
                  <div className="mh-product-image-arrows">
                    <button type="button" onClick={() => changeImage(-1)} aria-label="Previous image"><ChevronLeft /></button>
                    <button type="button" onClick={() => changeImage(1)} aria-label="Next image"><ArrowRight /></button>
                  </div>
                )}
                <span className="mh-product-image-count">{images.length ? `${activeImg + 1} / ${images.length}` : 'MY HARDWARES'}</span>
              </div>
              {images.length > 1 && (
                <div className="mh-product-thumbnails" role="list" aria-label="Choose product image">
                  {images.map((image: any, index: number) => (
                    <button key={image.id || image.url || index} type="button" onClick={() => setActiveImg(index)} className={index === activeImg ? 'is-active' : ''} aria-label={`View image ${index + 1}`} aria-pressed={index === activeImg}>
                      <img src={image.url} alt="" loading="lazy" />
                    </button>
                  ))}
                </div>
              )}
              <div className="mh-product-gallery-note"><BadgeCheck /><span>Product imagery supplied for this listing. Details may vary by selected model.</span></div>
            </section>

            <section className="mh-product-summary">
              <div className="mh-product-overline">
                <span>MY HARDWARES / PRODUCT DETAILS</span>
                {product.brand?.name && <span className="mh-product-brand">{product.brand.name}</span>}
              </div>
              <h1>{product.name}</h1>
              <div className="mh-product-meta">
                <Rating value={product.rating || 0} count={product.review_count} />
                <span className="mh-product-meta-divider" />
                <span>SKU: {product.sku || '—'}</span>
                {product.category?.name && <><span className="mh-product-meta-divider" /><span>{product.category.name}</span></>}
              </div>

              <div className="mh-product-price-panel">
                <div className="mh-product-price"><PriceTag price={product.price} salePrice={product.sale_price} size="lg" /></div>
                {savings > 0 && <span className="mh-product-saving">You save {formatINR(Number(product.price) - price)} ({savings}%)</span>}
                <p>Inclusive of applicable taxes. Shipping calculated at checkout.</p>
              </div>

              <p className="mh-product-description">{product.short_description || product.description || 'Explore product details and specifications below.'}</p>

              <div className={`mh-product-stock mh-product-stock--${stock}`}>
                {stock === 'in' && <><span className="mh-stock-dot" /> Available and ready to order</>}
                {stock === 'low' && <><span className="mh-stock-dot" /> Limited availability · {product.stock} left</>}
                {stock === 'out' && <><span className="mh-stock-dot" /> Currently unavailable</>}
              </div>

              {stock !== 'out' && (
                <div className="mh-product-purchase-row">
                  <div className="mh-product-quantity" aria-label="Quantity selector">
                    <button type="button" onClick={() => setQty((value) => Math.max(1, value - 1))} aria-label="Decrease quantity" disabled={qty <= 1}><Minus /></button>
                    <span aria-live="polite">{qty}</span>
                    <button type="button" onClick={() => setQty((value) => Math.min(Number(product.stock) || 1, value + 1))} aria-label="Increase quantity" disabled={qty >= Number(product.stock)}><Plus /></button>
                  </div>
                  <span className="mh-product-quantity-hint">{product.stock} units available</span>
                </div>
              )}

              <div className="mh-product-actions">
                <Button onClick={() => doAdd()} disabled={stock === 'out'} size="lg" variant="secondary" className="mh-product-add-btn" data-testid="add-to-cart-btn"><ShoppingBag /> Add to Cart</Button>
                <Button onClick={buyNow} disabled={stock === 'out'} size="lg" className="mh-product-buy-btn" data-testid="buy-now-btn">Buy Now <ArrowRight /></Button>
              </div>
              <button type="button" onClick={onWish} className={`mh-product-wishlist ${has ? 'is-saved' : ''}`} data-testid="wishlist-detail-btn">
                <Heart className={has ? 'fill-current' : ''} /> {has ? 'Saved to your wishlist' : 'Add to wishlist'}
              </button>

              <div className="mh-product-assurances">
                <div><Truck /><span><strong>Pan-India delivery</strong><small>Delivery options at checkout</small></span></div>
                <div><ShieldCheck /><span><strong>Genuine products</strong><small>{product.warranty || 'Manufacturer-backed assurance'}</small></span></div>
                <div><RefreshCw /><span><strong>Support when needed</strong><small>Our team is here to help</small></span></div>
              </div>

              <div className="mh-product-spec-glance">
                <div><span>Product</span><strong>{product.name}</strong></div>
                {product.weight && <div><span>Weight</span><strong>{product.weight}</strong></div>}
                {product.dimensions && <div><span>Dimensions</span><strong>{typeof product.dimensions === 'string' ? product.dimensions : Object.entries(product.dimensions).map(([key, value]) => `${key}: ${value}`).join(' · ')}</strong></div>}
              </div>
            </section>
          </div>

          <section className="mh-product-details-section">
            <div className="mh-product-section-heading"><span>PRODUCT INFORMATION</span><h2>Everything you need to know.</h2></div>
            <div className="mh-product-tabs" role="tablist" aria-label="Product information">
              {TABS.map((item) => (
                <button key={item} type="button" role="tab" aria-selected={tab === item} onClick={() => setTab(item)} className={tab === item ? 'is-active' : ''} data-testid={`tab-${item === 'Overview' ? 'Description' : item}`}>
                  {item}{item === 'Reviews' ? ` (${reviews.length})` : ''}
                </button>
              ))}
            </div>
            <div className="mh-product-tab-content" role="tabpanel">
              {tab === 'Overview' && <div className="mh-product-long-copy">{product.description || product.short_description || 'No additional description is available for this product yet.'}</div>}
              {tab === 'Specifications' && (
                (product.specs?.length || product.specifications) ? (
                  <div className="mh-product-spec-table"><table><tbody>
                    {(product.specs || []).slice().sort((a: any, b: any) => a.sort_order - b.sort_order).map((spec: any) => (
                      <tr key={spec.id}><th>{spec.name}</th><td>{spec.value}</td></tr>
                    ))}
                    {product.specifications && Object.entries(product.specifications).map(([key, value]: any) => (
                      <tr key={key}><th>{key.replace(/_/g, ' ')}</th><td>{String(value)}</td></tr>
                    ))}
                  </tbody></table></div>
                ) : <p className="text-ink-muted">No specifications listed for this product.</p>
              )}
              {tab === 'Shipping & Returns' && (
                <div className="mh-product-policy-grid">
                  <div><Truck /><h3>Shipping</h3><p>Available delivery methods and estimated timelines are shown during checkout based on your delivery address.</p></div>
                  <div><PackageCheck /><h3>Returns</h3><p>Return eligibility is subject to the product and the store return policy. Please review the policy before ordering.</p><Link to="/refund">View return policy <ArrowRight /></Link></div>
                  <div><ShieldCheck /><h3>Warranty</h3><p>{product.warranty || 'Warranty, where applicable, is as per manufacturer terms.'}</p></div>
                </div>
              )}
              {tab === 'Reviews' && (
                reviews.length === 0 ? <p className="text-ink-muted">No reviews yet. Verified buyers can review this product after purchase.</p> : (
                  <div className="mh-product-reviews">
                    {reviews.map((review: any) => (
                      <article key={review.id}>
                        <div className="mh-review-top"><div><strong>{review.profile?.full_name || 'Customer'}</strong>{review.is_verified && <span><Check /> Verified purchase</span>}</div><time>{formatDate(review.created_at)}</time></div>
                        <Rating value={review.rating} showCount={false} />
                        {review.title && <h3>{review.title}</h3>}
                        <p>{review.comment}</p>
                      </article>
                    ))}
                  </div>
                )
              )}
            </div>
          </section>

          <ProductRecommendations productId={product.id} />

          {related.length > 0 && (
            <section className="mt-14">
              <Reveal><div className="mh-product-section-heading"><span>MORE TO EXPLORE</span><h2>Related products</h2></div></Reveal>
              <ProductGrid products={related} />
            </section>
          )}
        </div>
      </div>

      <AnimatePresence>
        {imageOpen && images[activeImg]?.url && (
          <motion.div className="mh-image-lightbox" role="dialog" aria-modal="true" aria-label="Product image preview" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setImageOpen(false)}>
            <button type="button" className="mh-image-lightbox-close" onClick={() => setImageOpen(false)} aria-label="Close image preview"><X /></button>
            {images.length > 1 && <button type="button" className="mh-image-lightbox-prev" onClick={(event) => { event.stopPropagation(); changeImage(-1) }} aria-label="Previous image"><ChevronLeft /></button>}
            <motion.img key={images[activeImg].url} src={images[activeImg].url} alt={product.name} initial={{ scale: .96 }} animate={{ scale: 1 }} onClick={(event) => event.stopPropagation()} />
            {images.length > 1 && <button type="button" className="mh-image-lightbox-next" onClick={(event) => { event.stopPropagation(); changeImage(1) }} aria-label="Next image"><ArrowRight /></button>}
            <span className="mh-image-lightbox-caption">{product.name} · {activeImg + 1} / {images.length}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
