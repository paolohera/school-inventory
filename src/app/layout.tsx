import './globals.css'
import type { Metadata } from 'next'
import { Cormorant_Garamond } from 'next/font/google'
import { ConnectivityBanner } from '@/components/ui/connectivity-banner'

const display = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-display',
  display: 'swap',
})

export const metadata: Metadata = {
  title: { default: 'School Inventory', template: '%s · School Inventory' },
  description: 'School inventory management system',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={display.variable}>
      <body>
        <ConnectivityBanner />
        {children}
      </body>
    </html>
  )
}