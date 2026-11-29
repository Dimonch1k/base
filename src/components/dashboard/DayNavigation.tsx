import { Timer } from 'lucide-react'

import type { State } from '@/lib/workout/types'

interface DayNavigationProps {
	state: State
}

export default function DayNavigation({ state }: DayNavigationProps) {
	return (
		<nav className='mb-8 flex flex-wrap items-center gap-2'>
			{[1, 2, 3, 4].map(day => (
				<span
					key={day}
					className={`rounded-xl px-4 py-2 text-sm ${
						state.current_cycle_day === day
							? 'bg-white text-slate-950 font-semibold'
							: 'bg-white/5 text-slate-500'
					}`}
				>
					День {day}
				</span>
			))}

			<span className='flex max-w-full items-center gap-2 rounded-xl bg-amber-400/10 px-3 py-2 text-sm text-amber-300 sm:ml-auto sm:px-4'>
				<Timer
					size={15}
					className='shrink-0'
				/>

				<span className='whitespace-nowrap'>
					Серія: <b className='tabular'>{state.streak_days}</b> дн.
				</span>
			</span>
		</nav>
	)
}
