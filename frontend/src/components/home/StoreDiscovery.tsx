import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowUpRight, DoorOpen, PanelsTopLeft, CookingPot, Wrench, Building2, MessageCircle, BadgeCheck, PackageCheck, Headset } from 'lucide-react'
import { categoryService } from '@/services/categoryService'

const CATEGORY_META: Record<string, { label: string; description: string; icon: typeof DoorOpen }> = {
  'door-hardware': { label: 'Door & Security', description: 'Locks, handles and essential door fittings.', icon: DoorOpen },
  'cabinet-hardware': { label: 'Cabinet Hardware', description: 'Refined fittings for drawers and cabinets.', icon: PanelsTopLeft },
  'wardrobe-kitchen-hardware': { label: 'Wardrobe & Kitchen', description: 'Smart storage and functional fittings.', icon: CookingPot },
  'kitchen-appliances': { label: 'Kitchen Appliances', description: 'Thoughtful essentials for modern kitchens.', icon: Wrench },
}

export function StoreDiscovery() {
  const { data: categories = [] } = useQuery({ queryKey: ['categories'], queryFn: () => categoryService.list() })
  const items = categories.filter((c: any) => CATEGORY_META[c.slug]).slice(0, 4)

  return (
    <>
      <section className="mh-discovery container-x">
        <div className="mh-section-heading">
          <div><span className="mh-eyebrow mh-eyebrow--light">FIND THE RIGHT FIT</span><h2>Shop by category</h2><p>Start with what you're building, upgrading or finishing.</p></div>
          <Link to="/categories" className="mh-text-link">View all categories <ArrowUpRight className="h-4 w-4" /></Link>
        </div>
        <div className="mh-category-grid">
          {items.map((item: any, index: number) => {
            const meta = CATEGORY_META[item.slug]
            const Icon = meta.icon
            return <Link to={`/category/${item.slug}`} className="mh-category-card" key={item.id}>
              <div className="mh-category-card__image">{item.image_url ? <img src={item.image_url} alt="" loading="lazy" /> : <span><Icon /></span>}<b>0{index + 1}</b></div>
              <div className="mh-category-card__body"><div><h3>{meta.label}</h3><p>{meta.description}</p></div><ArrowUpRight className="mh-category-card__arrow" /></div>
            </Link>
          })}
        </div>
      </section>

      <section className="mh-project container-x">
        <div className="mh-project__main">
          <span className="mh-eyebrow">FOR EVERY KIND OF PROJECT</span>
          <h2>One destination.<br /><em>Every finishing detail.</em></h2>
          <p>From a single replacement fitting to a complete project requirement, find dependable hardware and practical support in one place.</p>
          <div className="mh-project__actions"><Link to="/products" className="mh-button mh-button--light">Explore the catalogue <ArrowUpRight className="h-4 w-4" /></Link><Link to="/contact" className="mh-project__link">Talk to our team</Link></div>
        </div>
        <div className="mh-project__side">
          <div><Building2 /><span><strong>Project & bulk enquiries</strong><small>Discuss quantities, product requirements and sourcing.</small></span></div>
          <div><PackageCheck /><span><strong>Curated product selection</strong><small>Explore trusted brands and practical solutions.</small></span></div>
          <div><Headset /><span><strong>Help when you need it</strong><small>Get assistance before and after your purchase.</small></span></div>
        </div>
      </section>
    </>
  )
}
