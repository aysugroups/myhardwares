import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Seo } from '@/components/common/Seo'
import { ProductListing } from '@/components/product/ProductListing'
import { categoryService } from '@/services/categoryService'

export default function CategoryProducts() {
  const { slug = '' } = useParams()
  const [params] = useSearchParams()
  const { data: subcategories = [] } = useQuery({ queryKey: ['subcategories', slug], queryFn: async () => {
    const cat = await categoryService.getBySlug(slug)
    return cat ? categoryService.subcategories(cat.id, true) : []
  } })
  const selectedSubcategory = subcategories.find((s: any) => s.slug === params.get('sub'))
  const { data: category } = useQuery({ queryKey: ['category', slug], queryFn: () => categoryService.getBySlug(slug) })
  const title = category?.name || 'Category'
  return (
    <>
      <Seo title={title} description={category?.description} />
      <div className="container-x pt-6 flex flex-wrap gap-2">
        <Link to={'/category/' + slug} className={'chip border ' + (!selectedSubcategory ? 'bg-brand text-white border-brand' : 'bg-white text-ink-muted border-line')}>All</Link>
        {subcategories.map((s: any) => <Link key={s.id} to={'/category/' + slug + '?sub=' + s.slug} className={'chip border ' + (selectedSubcategory?.id === s.id ? 'bg-brand text-white border-brand' : 'bg-white text-ink-muted border-line')}>{s.name}</Link>)}
      </div>
      <ProductListing key={slug + (params.get('sub') || '')} base={{ categorySlug: slug, subcategorySlug: params.get('sub') || undefined }} title={selectedSubcategory?.name || title} showCategoryFilter={false} />
    </>
  )
}
