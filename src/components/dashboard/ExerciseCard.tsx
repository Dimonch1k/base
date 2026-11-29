'use client'

import { useState, type SubmitEvent } from 'react'
import { Plus, X } from 'lucide-react'

import { getExerciseTier } from '@/lib/workout/calculations'
import type {
	ExerciseDefinition,
	Key,
	Log,
	Progress
} from '@/lib/workout/types'

interface ExerciseCardProps {
	item: ExerciseDefinition
	data: Progress
	reps: number
	logs: Log[]
	add: (key: Key, amount: number) => void | Promise<void>
	remove: (log: Log) => void | Promise<void>
}

export default function ExerciseCard({
	item,
	data,
	reps,
	logs,
	add,
	remove
}: ExerciseCardProps) {
	const [custom, setCustom] = useState('')

	const percent =
		data.daily_target > 0
			? Math.min(100, Math.round((reps / data.daily_target) * 100))
			: 0

	const key = data.exercise_key

	const tier = getExerciseTier(data.daily_target, {
		target: item.target,
		base: item.base,
		norm: item.norm
	})

	const handleCustomSubmit = (event: SubmitEvent<HTMLFormElement>) => {
		event.preventDefault()

		const amount = Number(custom)

		if (!Number.isInteger(amount) || amount < 1) return

		void add(key, amount)
		setCustom('')
	}

	return (
		<article className='glass rounded-3xl p-5 fade-in'>
			<div className='mb-5 flex items-start justify-between'>
				<div>
					<span className='rounded-md bg-white/5 px-2 py-1 text-[10px] font-bold tracking-widest text-slate-500'>
						{item.short}
					</span>

					<h3 className='mt-3 text-xl font-medium'>{item.name}</h3>

					<p className='mt-1 text-sm text-slate-500'>
						{tier} · підхід {data.set_size}
					</p>
				</div>

				<div className='text-right'>
					<p className='tabular text-2xl font-semibold'>
						{reps}
						<span className='text-base font-normal text-slate-500'>
							{' '}
							/ {data.daily_target}
						</span>
					</p>

					<p className='mt-1 text-xs text-emerald-400'>{percent}% виконано</p>
				</div>
			</div>

			<div className='mb-5 h-2 overflow-hidden rounded-full bg-white/5'>
				<div
					className='h-full rounded-full bg-linear-to-r from-emerald-400 to-cyan-400 transition-all'
					style={{ width: `${percent}%` }}
				/>
			</div>

			<div className='flex gap-2'>
				<button
					onClick={() => void add(key, data.set_size)}
					className='flex flex-1 items-center justify-center gap-2 rounded-xl bg-white/10 py-3 text-sm font-medium hover:bg-emerald-400 hover:text-[#07110f]'
				>
					<Plus size={16} />1 підхід
					<span className='tabular opacity-70'>(+{data.set_size})</span>
				</button>

				<form
					onSubmit={handleCustomSubmit}
					className='flex w-28'
				>
					<input
						value={custom}
						onChange={event => setCustom(event.target.value)}
						min='1'
						step='1'
						type='number'
						aria-label='Інша кількість повторів'
						placeholder='Інша к-сть'
						className='w-full rounded-l-xl border border-white/10 bg-black/20 px-2 text-center text-xs outline-none focus:border-emerald-400'
					/>

					<button
						type='submit'
						aria-label='Додати повторення'
						className='rounded-r-xl bg-white/10 px-2 hover:bg-white/20'
					>
						<Plus size={15} />
					</button>
				</form>
			</div>

			{logs.length > 0 && (
				<div className='mt-5 border-t border-white/5 pt-4'>
					<p className='mb-2 text-xs uppercase tracking-widest text-slate-600'>
						Сьогодні
					</p>

					<div className='flex flex-wrap gap-2'>
						{logs.map(log => (
							<span
								key={log.id}
								className='flex items-center gap-1 rounded-lg bg-black/20 py-1 pl-2 pr-1 text-xs tabular text-slate-300'
							>
								+{log.reps}
								<button
									onClick={() => void remove(log)}
									aria-label={`Видалити запис ${log.reps}`}
									className='rounded p-0.5 text-slate-600 hover:bg-rose-400/20 hover:text-rose-300'
								>
									<X size={12} />
								</button>
							</span>
						))}
					</div>
				</div>
			)}
		</article>
	)
}
