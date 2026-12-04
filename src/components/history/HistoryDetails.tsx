import { exercises } from '@/lib/workout/constants'
import { formatWorkoutDate } from '@/lib/workout/date'
import type { Log, WorkoutSession } from '@/lib/workout/types'

interface HistoryDetailsProps {
	selectedDate: string | null
	selectedSession: WorkoutSession | null
	logs: Log[]
}

export default function HistoryDetails({
	selectedDate,
	selectedSession,
	logs
}: HistoryDetailsProps) {
	return (
		<div className='mt-6 rounded-2xl bg-black/20 p-4'>
			{selectedDate ? (
				<>
					<div className='mb-3 flex items-center justify-between'>
						<div>
							<b>{formatWorkoutDate(selectedDate)}</b>

							<p className='mt-1 text-xs text-slate-500'>
								{selectedSession
									? `День ${selectedSession.cycle_day} · ${
											selectedSession.status === 'completed'
												? 'виконано'
												: selectedSession.status === 'recovery'
													? 'відновлення'
													: selectedSession.status === 'skipped'
														? 'пропущено'
														: 'частково виконано'
										}`
									: 'Немає збережених даних'}
							</p>
						</div>

						{selectedSession && (
							<span className='tabular text-sm text-emerald-400'>
								{selectedSession.total_reps} повт.
							</span>
						)}
					</div>

					{logs.length ? (
						<div className='flex flex-wrap gap-2'>
							{logs.map(log => (
								<span
									key={log.id}
									className='rounded-lg bg-white/5 px-2 py-1 text-xs text-slate-300'
								>
									{exercises[log.exercise_key].name}:{' '}
									<b className='tabular'>+{log.reps}</b>
								</span>
							))}
						</div>
					) : (
						<p className='text-sm text-slate-500'>За цю дату підходів немає.</p>
					)}
				</>
			) : (
				<p className='text-sm text-slate-500'>Оберіть день у календарі.</p>
			)}
		</div>
	)
}
