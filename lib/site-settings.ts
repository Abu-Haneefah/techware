export type SiteSettings = {
  support_email: string
  support_whatsapp: string
  announcement_enabled: boolean
  announcement_text: string
  low_stock_threshold: number
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  support_email: 'techware9ja@gmail.com',
  support_whatsapp: '+2349069115484',
  announcement_enabled: true,
  announcement_text: 'Free delivery on orders over ₦250,000',
  low_stock_threshold: 5,
}

export function whatsappDigits(phone: string) {
  return phone.replace(/\D/g, '')
}
