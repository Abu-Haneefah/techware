import type { Metadata } from 'next'
import InfoPage, { type InfoSection } from '@/components/content/InfoPage'
export const metadata: Metadata = { title: 'Help Center | Techware', description: 'Help with Techware accounts, products, orders, and vendor applications.' }
const sections: InfoSection[] = [
  { heading: 'Placing an order', paragraphs: ['Add products to your cart, sign in, and choose Order via WhatsApp. Review the message and contact the listed vendor to confirm stock, delivery, and payment details before paying.'] },
  { heading: 'Account and sign-in', paragraphs: ['Customers sign in with Google. Use the same Google account to return to your profile, wishlist, reviews, and saved order information.'] },
  { heading: 'Vendor questions', paragraphs: ['Use Become a Vendor to submit your profile and business details. Vendor listings are reviewed before they appear in the marketplace.'] },
  { heading: 'Need help with a specific issue?', paragraphs: ['Contact Techware and include the product name, vendor, and order reference where applicable.'] },
]
export default function HelpPage() { return <InfoPage title="Help Center" subtitle="Quick guidance for shopping, account access, orders, and vendor applications." sections={sections}/> }
