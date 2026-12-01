'use client'

import { useEffect } from 'react'
import { toast } from 'sonner'

export function UpdateChecker() {
	useEffect(() => {
		if (process.env.NODE_ENV !== 'production') return

		let active = true

		const checkForUpdates = async () => {
			try {
				const [{ isTauri }, { check }] = await Promise.all([
					import('@tauri-apps/api/core'),
					import('@tauri-apps/plugin-updater')
				])

				if (!active || !isTauri()) return

				const update = await check()
				if (!active || !update) return

				const installUpdate = async () => {
					const toastId = toast.loading('Завантаження оновлення...')

					try {
						await update.downloadAndInstall()
						toast.success('Оновлення встановлено. Перезапускаємо застосунок.', {
							id: toastId
						})
						const { relaunch } = await import('@tauri-apps/plugin-process')
						await relaunch()
					} catch (error) {
						console.error('Failed to install application update:', error)
						toast.error('Не вдалося встановити оновлення.', { id: toastId })
					}
				}

				toast('Доступне оновлення', {
					description: `Нова версія: ${update.version}`,
					duration: Infinity,
					action: {
						label: 'Встановити',
						onClick: () => void installUpdate()
					},
					cancel: {
						label: 'Пізніше',
						onClick: () => {}
					}
				})
			} catch (error) {
				if (!active) return
				console.error('Failed to check for application updates:', error)
				toast.error('Не вдалося перевірити наявність оновлень.')
			}
		}

		void checkForUpdates()

		return () => {
			active = false
		}
	}, [])

	return null
}
