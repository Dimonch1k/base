'use client'

import { CheckCircle2, ChevronRight } from 'lucide-react'

import HistoryModal from '@/components/history/HistoryModal'
import SettingsModal from '@/components/settings/SettingsModal'

import {
	getExerciseLogs,
	getExerciseProgress,
	getExerciseReps,
	getOverallProgress,
	isWorkoutFinished
} from '@/lib/workout/calculations'
import { dayExercises, exercises } from '@/lib/workout/constants'
import type {
	Key,
	Log,
	Progress,
	State,
	WorkoutSession
} from '@/lib/workout/types'

import DashboardHeader from './DashboardHeader'
import DayNavigation from './DayNavigation'
import ExerciseCard from './ExerciseCard'
import ProgressOverview from './ProgressOverview'
import RestCard from './RestCard'

interface DashboardProps {
	userEmail: string | null
	state: State
	setState: (state: State) => void
	progress: Progress[]
	setProgress: (progress: Progress[]) => void
	logs: Log[]
	todaySession: WorkoutSession | null
	history: WorkoutSession[]
	historyLogs: Log[]
	historyOpen: boolean
	setHistoryOpen: (open: boolean) => void
	selectedHistoryDate: string | null
	setSelectedHistoryDate: (date: string | null) => void
	settingsOpen: boolean
	setSettingsOpen: (open: boolean) => void
	syncing: boolean
	onRefresh: () => void
	onSignOut: () => void | Promise<void>
	onAddSet: (key: Key, amount: number) => void | Promise<void>
	onDeleteLog: (log: Log) => void | Promise<void>
	onFinishDay: () => void | Promise<void>
	onSaveSettings: () => void | Promise<void>
}

export default function Dashboard({
	userEmail,
	state,
	setState,
	progress,
	setProgress,
	logs,
	todaySession,
	history,
	historyLogs,
	historyOpen,
	setHistoryOpen,
	selectedHistoryDate,
	setSelectedHistoryDate,
	settingsOpen,
	setSettingsOpen,
	syncing,
	onRefresh,
	onSignOut,
	onAddSet,
	onDeleteLog,
	onFinishDay,
	onSaveSettings
}: DashboardProps) {
	const active = dayExercises[state.current_cycle_day] || []

	const overall = getOverallProgress(
		active,
		progress,
		logs,
		state.current_cycle_day
	)

	const finished = isWorkoutFinished(todaySession?.status)

	return (
		<main className='mx-auto min-h-screen max-w-6xl px-5 py-6 md:px-10'>
			<DashboardHeader
				userEmail={userEmail}
				syncing={syncing}
				onOpenHistory={() => setHistoryOpen(true)}
				onOpenSettings={() => setSettingsOpen(true)}
				onRefresh={onRefresh}
				onSignOut={onSignOut}
			/>

			<ProgressOverview
				state={state}
				overall={overall}
			/>

			<DayNavigation state={state} />

			{finished ? (
				<section className='glass mx-auto max-w-xl rounded-3xl p-10 text-center fade-in'>
					<CheckCircle2
						size={30}
						className='mx-auto mb-4 text-emerald-400'
					/>

					<h3 className='text-2xl font-semibold'>
						Сьогоднішній день завершено
					</h3>

					<p className='mt-3 text-sm leading-6 text-slate-500'>
						Наступний день циклу вже заплановано. Поверніться завтра, щоб
						продовжити серію.
					</p>
				</section>
			) : state.current_cycle_day === 4 ? (
				<RestCard
					onFinish={onFinishDay}
					disabled={syncing}
				/>
			) : (
				<div className='grid gap-4 md:grid-cols-2'>
					{active.map(key => (
						<ExerciseCard
							key={key}
							item={exercises[key]}
							data={getExerciseProgress(progress, key)}
							reps={getExerciseReps(logs, key)}
							logs={getExerciseLogs(logs, key)}
							add={onAddSet}
							remove={onDeleteLog}
						/>
					))}
				</div>
			)}

			<div className='mt-8 flex justify-end'>
				<button
					type='button'
					onClick={() => void onFinishDay()}
					disabled={syncing || Boolean(todaySession?.completed_at)}
					className='flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-sm font-semibold text-[#07110f] hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50'
				>
					{state.current_cycle_day === 4
						? 'Завершити день відновлення'
						: 'Завершити день'}

					<ChevronRight size={17} />
				</button>
			</div>

			{settingsOpen && (
				<SettingsModal
					progress={progress}
					state={state}
					setProgress={setProgress}
					setState={setState}
					save={onSaveSettings}
					close={() => setSettingsOpen(false)}
				/>
			)}

			{historyOpen && (
				<HistoryModal
					sessions={history}
					logs={historyLogs}
					selectedDate={selectedHistoryDate}
					selectDate={setSelectedHistoryDate}
					close={() => setHistoryOpen(false)}
				/>
			)}
		</main>
	)
}
