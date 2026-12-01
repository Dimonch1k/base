'use client'

import { useState } from 'react'
import { ArrowDown, ArrowUp, GripVertical, Plus, Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog'
import { Switch } from '@/components/ui/switch'

import {
	dayTitles,
	exercises,
	normalizeWorkoutPlan
} from '@/lib/workout/constants'
import type { CycleDay, Key, WorkoutPlan } from '@/lib/workout/types'

interface RoutineModalProps {
	plan: WorkoutPlan
	saving: boolean
	save: (plan: WorkoutPlan) => Promise<boolean>
	close: () => void
}

const exerciseOrder: Key[] = ['pushups', 'pullups', 'abs', 'squats', 'dips']
const editableDays: CycleDay[] = [1, 2, 3]

export default function RoutineModal({
	plan,
	saving,
	save,
	close
}: RoutineModalProps) {
	const [draft, setDraft] = useState(() => normalizeWorkoutPlan(plan))
	const [dragged, setDragged] = useState<{
		day: CycleDay
		key: Key
	} | null>(null)

	const updateEntry = (day: CycleDay, key: Key, enabled: boolean) => {
		setDraft(current => ({
			...current,
			[day]: current[day].map(item =>
				item.exercise_key === key ? { ...item, enabled } : item
			)
		}))
	}

	const addExercise = (day: CycleDay, key: Key) => {
		setDraft(current => ({
			...current,
			[day]: [...current[day], { exercise_key: key, enabled: true }]
		}))
	}

	const removeExercise = (day: CycleDay, key: Key) => {
		setDraft(current => ({
			...current,
			[day]: current[day].filter(item => item.exercise_key !== key)
		}))
	}

	const moveExercise = (
		source: { day: CycleDay; key: Key },
		targetDay: CycleDay,
		beforeKey?: Key
	) => {
		if (!editableDays.includes(targetDay)) return
		if (source.day === targetDay && source.key === beforeKey) return

		const sourceItems = draft[source.day]
		const moved = sourceItems.find(item => item.exercise_key === source.key)
		if (!moved) return

		const next = {
			...draft,
			[source.day]: sourceItems.filter(item => item.exercise_key !== source.key)
		}
		const targetItems = next[targetDay]

		if (
			source.day !== targetDay &&
			targetItems.some(item => item.exercise_key === source.key)
		) {
			setDraft(next)
			return
		}

		const insertAt = beforeKey
			? targetItems.findIndex(item => item.exercise_key === beforeKey)
			: -1
		const updatedTarget = [...targetItems]
		updatedTarget.splice(
			insertAt < 0 ? updatedTarget.length : insertAt,
			0,
			moved
		)
		setDraft({ ...next, [targetDay]: updatedTarget })
	}

	const reorder = (day: CycleDay, index: number, direction: -1 | 1) => {
		const nextIndex = index + direction
		if (nextIndex < 0 || nextIndex >= draft[day].length) return

		const items = [...draft[day]]
		;[items[index], items[nextIndex]] = [items[nextIndex], items[index]]
		setDraft({ ...draft, [day]: items })
	}

	const handleSave = async () => {
		if (await save(draft)) close()
	}

	return (
		<Dialog
			open
			onOpenChange={open => {
				if (!open) close()
			}}
		>
			<DialogContent className='max-h-[90vh] overflow-y-auto border-white/10 bg-[#151c24] p-6 sm:max-w-5xl'>
				<DialogHeader>
					<DialogTitle className='text-xl'>Мій план тренувань</DialogTitle>
					<DialogDescription>
						Увімкніть потрібні вправи, додайте або приберіть їх та змініть
						порядок перетягуванням.
					</DialogDescription>
				</DialogHeader>

				<div className='grid gap-4 md:grid-cols-2'>
					{([1, 2, 3, 4] as const).map(day => {
						const isRecovery = day === 4
						const present = new Set(draft[day].map(item => item.exercise_key))

						return (
							<section
								key={day}
								onDragOver={event => {
									if (!isRecovery) event.preventDefault()
								}}
								onDrop={event => {
									event.preventDefault()
									if (dragged && !isRecovery) {
										moveExercise(dragged, day)
									}
									setDragged(null)
								}}
								className={`rounded-2xl border p-4 ${
									isRecovery
										? 'border-cyan-300/15 bg-cyan-300/5'
										: 'border-white/10 bg-black/10'
								}`}
							>
								<div className='mb-3 flex items-start justify-between gap-3'>
									<div>
										<p className='text-xs font-medium uppercase tracking-wider text-slate-500'>
											День {day}
										</p>
										<h3 className='mt-1 font-medium text-slate-100'>
											{dayTitles[day - 1]}
										</h3>
									</div>
									{isRecovery && (
										<span className='rounded-full bg-cyan-300/10 px-2.5 py-1 text-xs text-cyan-200'>
											Відпочинок
										</span>
									)}
								</div>

								{isRecovery ? (
									<p className='rounded-xl bg-black/15 px-3 py-4 text-sm text-slate-400'>
										День відновлення залишається вільним від запланованих вправ.
									</p>
								) : (
									<>
										<div className='space-y-2'>
											{draft[day].map((item, index) => (
												<article
													key={item.exercise_key}
													draggable={!saving}
													onDragStart={event => {
														setDragged({
															day,
															key: item.exercise_key
														})
														event.dataTransfer.effectAllowed = 'move'
													}}
													onDragEnd={() => setDragged(null)}
													onDragOver={event => event.preventDefault()}
													onDrop={event => {
														event.preventDefault()
														event.stopPropagation()
														if (dragged) {
															moveExercise(dragged, day, item.exercise_key)
														}
														setDragged(null)
													}}
													className={`flex items-center gap-2 rounded-xl border px-3 py-2 ${
														item.enabled
															? 'border-white/10 bg-white/5'
															: 'border-white/5 bg-black/10 opacity-60'
													}`}
												>
													<GripVertical
														size={17}
														aria-hidden='true'
														className='shrink-0 cursor-grab text-slate-600 active:cursor-grabbing'
													/>
													<div className='min-w-0 flex-1'>
														<p className='truncate text-sm text-slate-200'>
															{exercises[item.exercise_key].name}
														</p>
														<p className='text-xs text-slate-500'>
															{item.enabled ? 'У плані' : 'Вимкнено'}
														</p>
													</div>
													<button
														type='button'
														onClick={() => reorder(day, index, -1)}
														disabled={index === 0 || saving}
														aria-label={`Перемістити ${exercises[item.exercise_key].name} вище`}
														className='rounded-md p-1.5 text-slate-500 hover:bg-white/10 hover:text-white disabled:opacity-30'
													>
														<ArrowUp size={15} />
													</button>
													<button
														type='button'
														onClick={() => reorder(day, index, 1)}
														disabled={index === draft[day].length - 1 || saving}
														aria-label={`Перемістити ${exercises[item.exercise_key].name} нижче`}
														className='rounded-md p-1.5 text-slate-500 hover:bg-white/10 hover:text-white disabled:opacity-30'
													>
														<ArrowDown size={15} />
													</button>
													<Switch
														checked={item.enabled}
														disabled={saving}
														aria-label={`Увімкнути ${exercises[item.exercise_key].name} у день ${day}`}
														onCheckedChange={enabled =>
															updateEntry(day, item.exercise_key, enabled)
														}
													/>
													<button
														type='button'
														onClick={() =>
															removeExercise(day, item.exercise_key)
														}
														disabled={saving}
														aria-label={`Видалити ${exercises[item.exercise_key].name} з дня ${day}`}
														className='rounded-md p-1.5 text-slate-500 hover:bg-rose-400/10 hover:text-rose-300 disabled:opacity-30'
													>
														<Trash2 size={15} />
													</button>
												</article>
											))}

											{draft[day].length === 0 && (
												<p className='rounded-xl border border-dashed border-white/10 px-3 py-4 text-center text-sm text-slate-500'>
													Перетягніть вправу сюди або додайте нижче
												</p>
											)}
										</div>

										<div className='mt-3 border-t border-white/5 pt-3'>
											<p className='mb-2 text-xs text-slate-500'>
												Додати вправу
											</p>
											<div className='flex flex-wrap gap-2'>
												{exerciseOrder
													.filter(key => !present.has(key))
													.map(key => (
														<button
															key={key}
															type='button'
															onClick={() => addExercise(day, key)}
															disabled={saving}
															className='inline-flex items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-emerald-400/10 hover:text-emerald-200 disabled:opacity-50'
														>
															<Plus size={13} />
															{exercises[key].name}
														</button>
													))}
												{present.size === exerciseOrder.length && (
													<span className='text-xs text-slate-600'>
														Усі вправи вже додані
													</span>
												)}
											</div>
										</div>
									</>
								)}
							</section>
						)
					})}
				</div>

				<p className='text-xs leading-5 text-slate-500'>
					Вимкнені вправи не з’являтимуться у тренуванні й не впливатимуть на
					ціль дня. Бруси можна додати окремо, коли будете готові.
				</p>

				<DialogFooter className='mt-2 -mx-6 -mb-6 border-white/10 bg-black/10'>
					<Button
						variant='ghost'
						onClick={close}
						disabled={saving}
					>
						Скасувати
					</Button>
					<Button
						onClick={() => void handleSave()}
						disabled={saving}
						className='bg-emerald-400 text-[#07110f] hover:bg-emerald-300'
					>
						{saving ? 'Збереження…' : 'Зберегти план'}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	)
}
