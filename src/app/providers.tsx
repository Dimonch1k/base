'use client'

import { ThemeProvider } from 'next-themes'
import { Toaster } from 'sonner'

import { UpdateChecker } from '@/components/updates/UpdateChecker'

export function Providers({ children }: { children: React.ReactNode }) {
	return (
		<ThemeProvider
			attribute='class'
			forcedTheme='dark'
			enableSystem={false}
		>
			{children}
			<UpdateChecker />
			<Toaster
				theme='dark'
				position='top-center'
				closeButton
				richColors
			/>
		</ThemeProvider>
	)
}
