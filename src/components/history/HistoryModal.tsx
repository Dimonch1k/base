'use client'

import { useState } from 'react'

import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog'

import type { Log, WorkoutSession } from '@/lib/workout/types'

import HistoryCalendar from './HistoryCalendar'
import HistoryDetails from './HistoryDetails'

interface HistoryModalProps {
	sessions: WorkoutSession[]
	logs: Log[]
	selectedDate: string | null
	selectDate: (date: string) => void
	close: () => void
}

const dateStatusColors = {
	виконано: 'bg-emerald-400',
	частково: 'bg-amber-400',
	відновлення: 'bg-cyan-400',
	пропущено: 'bg-slate-500'
}

export default function HistoryModal({
	sessions,
	logs,
	selectedDate,
	selectDate,
	close
}: HistoryModalProps) {
	const [cursor, setCursor] = useState(() => new Date())

	const lookup = new Map(
		sessions.map(session => [session.session_date, session])
	)

	const selectedSession = selectedDate ? lookup.get(selectedDate) || null : null

	return (
		<Dialog
			open
			onOpenChange={open => {
				if (!open) close()
			}}
		>
			<DialogContent className='max-h-[90vh] overflow-y-auto border-white/10 bg-[#151c24] p-6 sm:max-w-2xl'>
				<DialogHeader>
					<DialogTitle className='text-xl'>Історія тренувань</DialogTitle>

					<DialogDescription>
						Оберіть дату, щоб переглянути статус дня та виконані підходи.
					</DialogDescription>
				</DialogHeader>

				<HistoryCalendar
					cursor={cursor}
					setCursor={setCursor}
					sessions={sessions}
					selectedDate={selectedDate}
					selectDate={selectDate}
				/>

				<HistoryDetails
					selectedDate={selectedDate}
					selectedSession={selectedSession}
					logs={logs}
				/>

				<div className='mt-4 flex gap-4 text-xs text-slate-500'>
					{Object.entries(dateStatusColors).map(([label, color]) => (
						<span key={label}>
							<i
								className={`mr-1 inline-block h-2 w-2 rounded-full ${color}`}
							/>
							{label}
						</span>
					))}
				</div>
			</DialogContent>
		</Dialog>
	)
}
