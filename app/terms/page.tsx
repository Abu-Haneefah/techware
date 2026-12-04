import type { Metadata } from 'next'
import InfoPage, { type InfoSection } from '@/components/content/InfoPage'

export const metadata: Metadata = { title: 'Terms of Service | Techware', description: 'Terms for using the Techware marketplace.' }

const sections: InfoSection[] = [
  { heading: 'Using Techware', paragraphs: ['Techware provides an online marketplace for browsing technology products listed by Techware and approved vendors. By using the website, you agree to use it lawfully and provide accurate information when creating an account or placing an order.'] },
  { heading: 'Accounts and orders', paragraphs: ['You must be signed in to place an order or continue to a vendor through an order action. Keep your account details secure and tell us if you believe someone else has accessed your account.', 'Product availability, condition, included items, price, delivery arrangements, and warranty terms are shown on the listing or confirmed by the vendor. Review these details before sending payment.'] },
  { heading: 'Vendor orders and payment', paragraphs: ['For marketplace orders, Techware currently directs customers to the relevant vendor on WhatsApp. Confirm the final order, delivery charge, payment recipient, and payment instructions with that vendor before paying. Techware does not collect payment through the website checkout at this time.', 'Vendors are responsible for their own payment instructions, fulfilment, and any vendor-specific warranty terms. Techware reviews vendor applications and listings and can restrict listings or accounts under its marketplace rules.'] },
  { heading: 'Returns and product issues', paragraphs: ['If an item is missing, damaged, or materially different from what was agreed, contact the vendor and Techware promptly with your order details. Any return, refund, warranty, or consumer rights available under applicable law remain in effect. See our Returns and Warranty pages for how to request help.'] },
  { heading: 'Acceptable use', bullets: ['Do not submit false information, misuse another person’s account, or attempt to disrupt or gain unauthorised access to the website.', 'Do not list counterfeit, unsafe, stolen, or inaccurately described products.', 'Do not use marketplace contact details for spam, harassment, or unlawful activity.'] },
  { heading: 'Changes and contact', paragraphs: ['We may update these terms as the marketplace changes. Continued use after an update means you accept the updated terms. For questions or complaints, contact techware9ja@gmail.com or +234 906 911 5484.'] },
]

export default function TermsPage() { return <InfoPage title="Terms of Service" subtitle="These terms explain how to use the Techware marketplace and what to expect when you contact a vendor to complete an order." sections={sections} updatedAt="3 December 2026"/> }
