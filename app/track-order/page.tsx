import type { Metadata } from 'next'
import InfoPage, { type InfoSection } from '@/components/content/InfoPage'
export const metadata: Metadata = { title: 'Track an Order | Techware', description: 'Find out how to follow up on a Techware marketplace order.' }
const sections: InfoSection[] = [
  { heading: 'Orders confirmed with a vendor', paragraphs: ['Contact the vendor in the WhatsApp chat where you confirmed your order. Ask them for delivery updates and keep your order details handy.'] },
  { heading: 'Orders with a Techware reference', paragraphs: ['If your order flow provided an order reference, include it when contacting the vendor or Techware support.'] },
  { heading: 'Contact support', paragraphs: ['Email techware9ja@gmail.com or message Techware on WhatsApp at +234 906 911 5484.'] },
]
export default function TrackOrderPage() { return <InfoPage title="Track your order" subtitle="Marketplace orders are confirmed and fulfilled directly with the vendor over WhatsApp." sections={sections}/> }
