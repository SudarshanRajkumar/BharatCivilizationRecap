import type { Metadata } from 'next'
import '@fontsource-variable/source-sans-3'
import '@fontsource/cinzel/latin-600.css'
import '@fontsource/lora/latin-500.css'
import '@fontsource/lora/latin-500-italic.css'
import 'maplibre-gl/dist/maplibre-gl.css'
import './globals.css'
export const metadata: Metadata = {
  title: 'BharatCiv — The Living Civilization of India',
  description:
    'An interactive atlas of India. Explore terrain, cities, heritage and historical campaigns, or run a fictional civilization.',
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  )
}
