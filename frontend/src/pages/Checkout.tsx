import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { MapPin, Plus, CreditCard, ShieldCheck, Check, AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'
import { Seo } from '@/components/common/Seo'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { AddressForm } from '@/components/account/AddressForm'
import { CartRecommendations } from '@/components/cart/CartRecommendations'
import { useCartStore } from '@/store/cartStore'
import { useAuthStore } from '@/store/authStore'
import { addressService } from '@/services/addressService'
import { settingsService } from '@/services/settingsService'
import { couponService } from '@/services/couponService'
import { paymentService } from '@/services/paymentService'
import { loadRazorpay } from '@/lib/razorpay'
import { effectivePrice, formatINR } from '@/lib/utils'

export default function Checkout() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const items = useCartStore((s) => s.items)
  const subtotal = useCartStore((s) => s.subtotal())
  const clear = useCartStore((s) => s.clear)

  const [selectedAddr, setSelectedAddr] = useState<string | null>(null)
  const [addingAddr, setAddingAddr] = useState(false)
  const [code, setCode] = useState('')
  const [discount, setDiscount] = useState(0)
  const [appliedCode, setAppliedCode] = useState<string | null>(null)
  const [paying, setPaying] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState<'razorpay' | 'cod'>('razorpay')

  // Synchronous lock to prevent rapid double-clicks before state re-render
  const inFlightRef = useRef(false)
  // Cache pending order ID by cart+address+coupon fingerprint so retries reuse the same unpaid order
  const pendingOrderRef = useRef<{ fingerprint: string; orderId: string } | null>(null)

  const { data: addresses = [], refetch } = useQuery({
    queryKey: ['addresses', user?.id],
    queryFn: () => addressService.list(user!.id),
    enabled: !!user,
  })
  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => settingsService.get(),
  })

  useEffect(() => {
    if (addresses.length && !selectedAddr) {
      setSelectedAddr(addresses.find((a: any) => a.is_default)?.id || addresses[0].id)
    }
  }, [addresses, selectedAddr])

  const freeThreshold = settings?.free_shipping_threshold ?? 999
  const shipping = subtotal >= freeThreshold ? 0 : settings?.shipping_fee ?? 79
  const tax = Math.round(((subtotal - discount) * (settings?.tax_percent ?? 0)) / 100)
  const total = Math.max(0, subtotal - discount) + shipping + tax
  const address = useMemo(() => addresses.find((a: any) => a.id === selectedAddr), [addresses, selectedAddr])

  const checkoutFingerprint = useMemo(() => {
    const itemsKey = items
      .map((i) => `${i.product_id}:${i.quantity}`)
      .sort()
      .join('|')
    return `${user?.id || ''}::${selectedAddr || ''}::${appliedCode || ''}::${itemsKey}`
  }, [user?.id, selectedAddr, appliedCode, items])

  if (!user) {
    return (
      <div className="container-x">
        <Seo title="Checkout" />
        <EmptyState
          title="Please log in to checkout"
          description="Sign in to continue securely."
          action={<Link to="/login" className="btn-primary">Login</Link>}
        />
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="container-x">
        <Seo title="Checkout" />
        <EmptyState
          title="Your cart is empty"
          description="Add products before checking out."
          action={<Link to="/products" className="btn-primary">Shop Now</Link>}
        />
      </div>
    )
  }

  const applyCoupon = async () => {
    if (!code.trim() || paying || verifying) return
    const res = await couponService.validate(code, subtotal, user.id)
    if (res.valid) {
      setDiscount(res.discount || 0)
      setAppliedCode(code.trim().toUpperCase())
      toast.success('Coupon applied')
    } else {
      setDiscount(0)
      setAppliedCode(null)
      toast.error(res.message || 'Invalid coupon')
    }
  }

  const placeCodOrder = async () => {
    if (inFlightRef.current || paying || verifying) return
    if (!address) {
      toast.error('Please select a delivery address')
      return
    }
    inFlightRef.current = true
    setPaying(true)
    try {
      const order = await paymentService.createCodOrder({
        items: items.map((i) => ({ product_id: i.product_id, quantity: i.quantity })),
        address,
        coupon_code: appliedCode,
      })
      await clear()
      toast.success(`COD order ${order.order_number} placed successfully`)
      navigate(`/account/orders/${order.order_id}`)
    } catch (e: any) {
      toast.error(e.message || 'Could not place COD order')
    } finally {
      inFlightRef.current = false
      setPaying(false)
    }
  }

  const pay = async () => {
    if (inFlightRef.current || paying || verifying) return
    if (!address) {
      toast.error('Please select a delivery address')
      return
    }
    if (!paymentService.isRazorpayConfigured) {
      toast.error('Payments not configured yet. Please add Razorpay keys.')
      return
    }

    inFlightRef.current = true
    setPaying(true)

    try {
      const ok = await loadRazorpay()
      if (!ok || typeof (window as any).Razorpay !== 'function') {
        throw new Error('Could not load Razorpay payment gateway. Please check your internet connection and try again.')
      }

      const reusableOrderId =
        pendingOrderRef.current?.fingerprint === checkoutFingerprint
          ? pendingOrderRef.current.orderId
          : null

      // Server computes the real amount and validates stock/coupons; client totals are never trusted.
      const order = await paymentService.createOrder({
        items: items.map((i) => ({ product_id: i.product_id, quantity: i.quantity })),
        address,
        coupon_code: appliedCode,
        order_id: reusableOrderId,
      })

      pendingOrderRef.current = {
        fingerprint: checkoutFingerprint,
        orderId: order.order_id,
      }

      let callbackHandled = false

      const rzp = new (window as any).Razorpay({
        key: order.key_id || paymentService.keyId,
        amount: order.amount,
        currency: order.currency || 'INR',
        name: 'MY HARDWARES',
        description: `Order ${order.order_number || ''}`.trim(),
        order_id: order.razorpay_order_id,
        prefill: {
          name: address.full_name,
          contact: address.phone,
          email: user.email,
        },
        theme: { color: '#FF5E1A' },
        handler: async (resp: any) => {
          callbackHandled = true
          setVerifying(true)
          try {
            const res = await paymentService.verify({
              order_id: order.order_id,
              razorpay_order_id: resp.razorpay_order_id,
              razorpay_payment_id: resp.razorpay_payment_id,
              razorpay_signature: resp.razorpay_signature,
            })
            pendingOrderRef.current = null
            await clear()
            toast.success('Payment successful!')
            navigate(`/account/orders/${res.order_id}`)
          } catch (e: any) {
            toast.error(e.message || 'Payment verification failed')
            navigate(`/account/orders/${order.order_id}`)
          } finally {
            inFlightRef.current = false
            setVerifying(false)
            setPaying(false)
          }
        },
        modal: {
          ondismiss: () => {
            if (callbackHandled) return
            paymentService.markFailed(order.order_id)
            inFlightRef.current = false
            setPaying(false)
            toast.message('Payment cancelled. You can retry payment anytime.')
          },
        },
      })

      rzp.on('payment.failed', (r: any) => {
        const desc = r?.error?.description || 'Payment could not be completed'
        toast.error('Payment failed: ' + desc)
        paymentService.markFailed(order.order_id)
      })

      rzp.open()
    } catch (e: any) {
      inFlightRef.current = false
      setPaying(false)
      setVerifying(false)
      toast.error(e.message || 'Could not start payment')
    }
  }

  return (
    <>
      <Seo title="Checkout" />
      <div className="container-x py-8 md:py-12">
        <h1 className="font-heading font-bold text-3xl md:text-4xl tracking-tight mb-8">Checkout</h1>
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            {/* Address */}
            <div className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-heading font-semibold text-lg flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-brand" /> Delivery Address
                </h3>
                <button
                  onClick={() => setAddingAddr((v) => !v)}
                  disabled={paying || verifying}
                  className="text-brand font-semibold text-sm flex items-center gap-1 disabled:opacity-50"
                  data-testid="add-address-toggle"
                >
                  <Plus className="w-4 h-4" /> New
                </button>
              </div>
              {addingAddr && (
                <div className="mb-4">
                  <AddressForm
                    userId={user.id}
                    onDone={() => {
                      setAddingAddr(false)
                      refetch()
                    }}
                    onCancel={() => setAddingAddr(false)}
                  />
                </div>
              )}
              {addresses.length === 0 && !addingAddr ? (
                <p className="text-ink-muted text-sm">No saved addresses. Add one to continue.</p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3">
                  {addresses.map((a: any) => (
                    <button
                      key={a.id}
                      onClick={() => setSelectedAddr(a.id)}
                      disabled={paying || verifying}
                      className={`text-left p-4 rounded-2xl border-2 transition-colors ${
                        selectedAddr === a.id ? 'border-brand bg-brand-light/40' : 'border-line hover:border-brand/50'
                      }`}
                      data-testid={`address-${a.id}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-ink">{a.full_name}</span>
                        {selectedAddr === a.id && <Check className="w-4 h-4 text-brand" />}
                      </div>
                      <p className="text-sm text-ink-muted mt-1">
                        {a.line1}, {a.line2 && `${a.line2}, `}
                        {a.city}, {a.state} — {a.pincode}
                      </p>
                      <p className="text-sm text-ink-muted">{a.phone}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Items */}
            <div className="card p-6">
              <h3 className="font-heading font-semibold text-lg mb-4">Order Items ({items.length})</h3>
              <div className="space-y-3">
                {items.map((i) => (
                  <div key={i.product_id} className="flex items-center gap-3">
                    <img
                      src={i.product.primary_image || '/logo-icon.png'}
                      className="w-14 h-14 rounded-xl object-cover bg-warm"
                      alt=""
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium line-clamp-1">{i.product.name}</p>
                      <p className="text-xs text-ink-muted">Qty {i.quantity}</p>
                    </div>
                    <span className="font-semibold">{formatINR(effectivePrice(i.product) * i.quantity)}</span>
                  </div>
                ))}
              </div>
            </div>
            <CartRecommendations />
          </div>

          {/* Summary + Pay */}
          <div className="lg:sticky lg:top-40 self-start space-y-4">
            <div className="card p-6 space-y-4">
              <h3 className="font-heading font-semibold text-lg">Payment Summary</h3>
              <div className="flex gap-2">
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  disabled={paying || verifying}
                  placeholder="Coupon"
                  className="input-field py-2.5 uppercase"
                  data-testid="checkout-coupon"
                />
                <Button onClick={applyCoupon} disabled={paying || verifying} variant="secondary" size="sm">
                  Apply
                </Button>
              </div>
              {appliedCode && <p className="text-sm text-green-600">✓ {appliedCode} applied</p>}
              <div className="space-y-2.5 text-sm border-t border-line pt-4">
                <div className="flex justify-between">
                  <span className="text-ink-muted">Subtotal</span>
                  <span>{formatINR(subtotal)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Discount</span>
                    <span>− {formatINR(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-ink-muted">Shipping</span>
                  <span>{shipping === 0 ? 'FREE' : formatINR(shipping)}</span>
                </div>
                {tax > 0 && (
                  <div className="flex justify-between">
                    <span className="text-ink-muted">Tax</span>
                    <span>{formatINR(tax)}</span>
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between border-t border-line pt-4">
                <span className="font-semibold">Total</span>
                <span className="font-heading font-bold text-2xl" data-testid="checkout-total">{formatINR(total)}</span>
              </div>

              <div className="space-y-2 border-t border-line pt-4" data-testid="checkout-payment-method">
                <p className="text-sm font-semibold">Payment Method</p>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('razorpay')}
                  disabled={paying || verifying}
                  className={`w-full flex items-center justify-between rounded-xl border-2 p-3 text-left transition-colors ${paymentMethod === 'razorpay' ? 'border-brand bg-brand-light/30' : 'border-line hover:border-brand/50'}`}
                  data-testid="payment-method-razorpay"
                >
                  <span className="flex items-center gap-2"><CreditCard className="w-4 h-4 text-brand" /><span><span className="block text-sm font-semibold">Online Payment</span><span className="block text-xs text-ink-muted">Pay securely using Razorpay</span></span></span>
                  {paymentMethod === 'razorpay' && <Check className="w-4 h-4 text-brand" />}
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('cod')}
                  disabled={paying || verifying}
                  className={`w-full flex items-center justify-between rounded-xl border-2 p-3 text-left transition-colors ${paymentMethod === 'cod' ? 'border-brand bg-brand-light/30' : 'border-line hover:border-brand/50'}`}
                  data-testid="payment-method-cod"
                >
                  <span className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-brand" /><span><span className="block text-sm font-semibold">Cash on Delivery (COD)</span><span className="block text-xs text-ink-muted">Pay cash when your order arrives</span></span></span>
                  {paymentMethod === 'cod' && <Check className="w-4 h-4 text-brand" />}
                </button>
              </div>

              {paymentMethod === 'razorpay' && !paymentService.isRazorpayConfigured && (
                <div className="flex items-start gap-2 text-xs bg-amber-50 text-amber-800 border border-amber-200 rounded-xl p-3" data-testid="payment-pending">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" /> Payments are not configured yet. Add your Razorpay keys to enable checkout.
                </div>
              )}

              <Button
                onClick={paymentMethod === 'cod' ? placeCodOrder : pay}
                loading={paying || verifying}
                disabled={!address || paying || verifying || (paymentMethod === 'razorpay' && !paymentService.isRazorpayConfigured)}
                fullWidth
                size="lg"
                data-testid="pay-now-btn"
              >
                {paymentMethod === 'cod' ? <ShieldCheck className="w-5 h-5" /> : <CreditCard className="w-5 h-5" />}
                {verifying ? 'Verifying Payment...' : paying ? (paymentMethod === 'cod' ? 'Placing COD Order...' : 'Processing Payment...') : paymentMethod === 'cod' ? `Place COD Order · ${formatINR(total)}` : `Pay ${formatINR(total)}`}
              </Button>
              <p className="text-xs text-ink-muted flex items-center gap-1.5 justify-center">
                <ShieldCheck className="w-3.5 h-3.5 text-brand" /> {paymentMethod === 'cod' ? 'Pay when your order is delivered' : 'Secured by Razorpay'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
