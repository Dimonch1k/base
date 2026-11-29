import { dayTitles } from '@/lib/workout/constants'
import type { State } from '@/lib/workout/types'

interface ProgressOverviewProps {
	state: State
	overall: number
}

export default function ProgressOverview({
	state,
	overall
}: ProgressOverviewProps) {
	return (
		<section className='mb-8 flex flex-col justify-between gap-6 md:flex-row md:items-end'>
			<div>
				<p className='mb-2 text-xs font-medium uppercase tracking-[.18em] text-emerald-400'>
					Тренування на сьогодні
				</p>

				<h2 className='text-3xl font-semibold tracking-tight'>
					День {state.current_cycle_day}{' '}
					<span className='text-slate-500'>
						/ {dayTitles[state.current_cycle_day - 1]}
					</span>
				</h2>
			</div>

			<div className='glass min-w-51.25 rounded-2xl px-4 py-3'>
				<div className='mb-2 flex justify-between text-xs text-slate-400'>
					<span>Загальний прогрес</span>

					<span className='tabular text-emerald-400'>{overall}%</span>
				</div>

				<div className='h-1.5 overflow-hidden rounded-full bg-white/5'>
					<div
						className='h-full rounded-full bg-linear-to-r from-emerald-400 to-cyan-400 transition-all'
						style={{
							width: `${overall}%`
						}}
					/>
				</div>
			</div>
		</section>
	)
}
