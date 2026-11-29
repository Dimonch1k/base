'use client'

import { useEffect, useState } from 'react'
import { Apple, Download } from 'lucide-react'

import { macosDownload } from '@/lib/workout/constants'

export default function DownloadApp() {
	const [environmentChecked, setEnvironmentChecked] = useState(false)
	const [isDesktopApp, setIsDesktopApp] = useState(false)

	useEffect(() => {
		// Tauri injects this bridge in its native WebView.
		// Do not offer the installer inside the installed desktop app.
		setIsDesktopApp('__TAURI_INTERNALS__' in window)
		setEnvironmentChecked(true)
	}, [])

	if (!environmentChecked || isDesktopApp) return null

	return (
		<section className='mt-6 border-t border-white/5 pt-6'>
			<div className='mb-4'>
				<h3 className='text-sm font-semibold text-slate-200'>
					Завантажити застосунок
				</h3>

				<p className='mt-1 text-sm text-slate-500'>
					Версія для Apple Silicon та Intel.
				</p>
			</div>

			<a
				href={macosDownload}
				download
				className='flex items-center gap-3 rounded-2xl border border-emerald-400/20 bg-emerald-400/10 p-4 transition hover:bg-emerald-400/15'
			>
				<span className='grid h-10 w-10 place-items-center rounded-xl bg-emerald-400 text-[#07110f]'>
					<Apple size={20} />
				</span>

				<span className='flex-1'>
					<b className='block text-sm text-emerald-50'>Завантажити для macOS</b>

					<span className='text-xs text-emerald-200/60'>
						Apple Silicon та Intel · .dmg
					</span>
				</span>

				<Download
					size={19}
					className='text-emerald-300'
				/>
			</a>
		</section>
	)
}
