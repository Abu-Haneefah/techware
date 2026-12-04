import type { Metadata } from 'next'
import InfoPage, { type InfoSection } from '@/components/content/InfoPage'
export const metadata: Metadata = { title: 'Warranty Support | Techware', description: 'Get help understanding the warranty information on a product listing.' }
const sections: InfoSection[] = [
  { heading: 'Check the product listing', paragraphs: ['Warranty coverage and duration can vary by product and vendor. Review the listing and confirm the warranty provider, duration, and claim process with the vendor before purchase.'] },
  { heading: 'Request warranty support', paragraphs: ['Contact the vendor using the WhatsApp conversation for your order. Share the product details, purchase date, and a description of the issue.'] },
  { heading: 'Need help?', paragraphs: ['If you need help reaching the vendor or understanding the listing, email techware9ja@gmail.com and include your order reference.'] },
]
export default function WarrantyPage() { return <InfoPage title="Warranty support" subtitle="Warranty terms are shown on product listings where available and confirmed with the vendor." sections={sections}/> }
