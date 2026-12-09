import type { Metadata } from 'next'
import InfoPage, { type InfoSection } from '@/components/content/InfoPage'
export const metadata: Metadata = { title: 'Returns and Refunds | Techware', description: 'How to get help with a return or product issue.' }
const sections: InfoSection[] = [
  { heading: 'Start with the vendor', paragraphs: ['Contact the vendor promptly if an item arrives damaged, is missing, or differs materially from the order you confirmed. Include photos where useful and keep the WhatsApp conversation and order details.'] },
  { heading: 'Ask Techware for help', paragraphs: ['If you cannot resolve the issue with the vendor, email techware9ja@gmail.com with the product, vendor, date, and order reference. We will review the information and follow up.'] },
  { heading: 'Your rights', paragraphs: ['The return or refund process may depend on the item and the circumstances. Nothing on this page removes rights available under applicable consumer protection law.'] },
]
export default function ReturnsPage() { return <InfoPage title="Returns and refunds" subtitle="If there is a problem with an order, contact the vendor first and keep the details of your conversation." sections={sections}/> }
