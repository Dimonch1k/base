'use client'

import { Sparkles } from 'lucide-react'

interface RestCardProps {
	onFinish: () => void | Promise<void>
	disabled: boolean
}

export default function RestCard({ onFinish, disabled }: RestCardProps) {
	return (
		<section className='glass mx-auto max-w-xl rounded-3xl p-10 text-center fade-in'>
			<div className='mx-auto mb-5 grid h-16 w-16 place-items-center rounded-full bg-cyan-400/10 text-cyan-300'>
				<Sparkles size={28} />
			</div>

			<p className='text-xs font-medium uppercase tracking-[.2em] text-cyan-400'>
				День 4
			</p>

			<h3 className='mt-3 text-2xl font-semibold'>
				Відновлення — це теж тренування
			</h3>

			<p className='mx-auto mt-3 max-w-sm text-sm leading-6 text-slate-500'>
				Дайте тілу відпочинок: пройдіться, потягніться, виспіться. Завтра
				почнеться новий цикл.
			</p>

			<button
				onClick={() => void onFinish()}
				disabled={disabled}
				className='mt-7 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-[#07110f] hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50'
			>
				Завершити день відновлення
			</button>
		</section>
	)
}
