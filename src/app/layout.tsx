import type { Metadata } from 'next'

import './globals.css'

import { Providers } from './providers'

export const metadata: Metadata = {
	title: 'Base',
	description: 'Щоденний трекер калістеніки',
	icons: { icon: '/logo.jpeg' }
}

export default function RootLayout({
	children
}: Readonly<{ children: React.ReactNode }>) {
	return (
		<html
			lang='uk'
			suppressHydrationWarning
		>
			<body>
				<Providers>{children}</Providers>
			</body>
		</html>
	)
}
