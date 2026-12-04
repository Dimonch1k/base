'use client'

import { ArrowLeft } from 'lucide-react'

import { Button } from '@/components/ui/button'

import type { WorkoutSession } from '@/lib/workout/types'

interface HistoryCalendarProps {
	cursor: Date
	setCursor: (date: Date) => void
	sessions: WorkoutSession[]
	selectedDate: string | null
	selectDate: (date: string) => void
}

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд']

export default function HistoryCalendar({
	cursor,
	setCursor,
	sessions,
	selectedDate,
	selectDate
}: HistoryCalendarProps) {
	const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1)

	const start = new Date(first)
	start.setDate(first.getDate() - ((first.getDay() + 6) % 7))

	const days = Array.from({ length: 42 }, (_, index) => {
		const date = new Date(start)
		date.setDate(start.getDate() + index)

		return new Intl.DateTimeFormat('en-CA', {
			timeZone: 'Europe/Kyiv'
		}).format(date)
	})

	const lookup = new Map(
		sessions.map(session => [session.session_date, session])
	)

	const changeMonth = (amount: number) => {
		setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + amount, 1))
	}

	return (
		<div>
			<div className='mt-2 flex items-center justify-between'>
				<Button
					variant='icon'
					size='icon-sm'
					onClick={() => changeMonth(-1)}
					aria-label='Попередній місяць'
				>
					<ArrowLeft size={16} />
				</Button>

				<b className='capitalize'>
					{new Intl.DateTimeFormat('uk-UA', {
						month: 'long',
						year: 'numeric'
					}).format(cursor)}
				</b>

				<Button
					variant='ghost'
					size='icon-sm'
					onClick={() => changeMonth(1)}
					aria-label='Наступний місяць'
				>
					→
				</Button>
			</div>

			<div className='mt-2 grid grid-cols-7 gap-1 text-center text-xs text-slate-600'>
				{WEEKDAYS.map(day => (
					<span
						key={day}
						className='py-2'
					>
						{day}
					</span>
				))}

				{days.map(date => {
					const session = lookup.get(date)

					const inMonth =
						new Date(`${date}T12:00:00`).getMonth() === cursor.getMonth()

					const tone =
						session?.status === 'completed'
							? 'bg-emerald-400 text-[#07110f]'
							: session?.status === 'recovery'
								? 'bg-cyan-400 text-[#07110f]'
								: session?.status === 'skipped'
									? 'bg-white/10 text-slate-400'
									: session
										? 'bg-amber-400/25 text-amber-200'
										: 'bg-white/[.035] text-slate-500'

					return (
						<button
							key={date}
							type='button'
							onClick={() => selectDate(date)}
							aria-pressed={selectedDate === date}
							className={`relative aspect-square rounded-lg text-xs transition ${tone} ${
								!inMonth ? 'opacity-30' : ''
							} ${selectedDate === date ? 'ring-2 ring-white' : ''}`}
						>
							<span>{new Date(`${date}T12:00:00`).getDate()}</span>

							{session && (
								<i className='absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-current' />
							)}
						</button>
					)
				})}
			</div>
		</div>
	)
}
