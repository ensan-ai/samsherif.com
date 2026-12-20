import './globals.css'
import './experience.css'
export const metadata = {
  icons: { icon: '/identity/logo-amber.svg' },
  title: 'Sam Sherif — AI Solutions Engineer',
  description: 'Explore AI tools, projects and practical guides with Sam Sherif.',
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  )
}
