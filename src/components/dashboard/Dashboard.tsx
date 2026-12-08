'use client'

import { CheckCircle2, ChevronRight } from 'lucide-react'

import { AppSidebar } from '@/components/app-sidebar'
import HistoryModal from '@/components/history/HistoryModal'
import RoutineModal from '@/components/settings/RoutineModal'
import SettingsModal from '@/components/settings/SettingsModal'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'

import {
	getExerciseLogs,
	getExerciseProgress,
	getExerciseReps,
	getOverallProgress,
	isWorkoutFinished
} from '@/lib/workout/calculations'
import { dayTitles, exercises } from '@/lib/workout/constants'
import type {
	Key,
	Log,
	Progress,
	State,
	WorkoutPlan,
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
	progress: Progress[]
	routine: WorkoutPlan
	saveRoutine: (plan: WorkoutPlan) => Promise<boolean>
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
	routineOpen: boolean
	setRoutineOpen: (open: boolean) => void
	syncing: boolean
	onRefresh: () => void
	onSignOut: () => void | Promise<void>
	onAddSet: (key: Key, amount: number) => void | Promise<void>
	onDeleteLog: (log: Log) => void | Promise<void>
	onFinishDay: () => void | Promise<void>
	onSaveSettings: (progress: Progress[], state: State) => void | Promise<void>
}

export default function Dashboard({
	userEmail,
	state,
	progress,
	routine,
	saveRoutine,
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
	routineOpen,
	setRoutineOpen,
	syncing,
	onRefresh,
	onSignOut,
	onAddSet,
	onDeleteLog,
	onFinishDay,
	onSaveSettings
}: DashboardProps) {
	const active = routine[state.current_cycle_day]
		.filter(item => item.enabled)
		.map(item => item.exercise_key)
	const routineTitle =
		state.current_cycle_day === 4
			? dayTitles[3]
			: active.map(key => exercises[key].name).join(' · ') || 'Без вправ'

	const overall = getOverallProgress(
		active,
		progress,
		logs,
		state.current_cycle_day
	)

	const finished = isWorkoutFinished(todaySession?.status)

	return (
		<SidebarProvider defaultOpen>
			<AppSidebar
				userEmail={userEmail}
				onOpenHistory={() => setHistoryOpen(true)}
				onOpenRoutine={() => setRoutineOpen(true)}
				onOpenSettings={() => setSettingsOpen(true)}
				onSignOut={onSignOut}
			/>
			<SidebarInset>
				<div className='mx-auto min-h-svh max-w-6xl px-5 py-6 md:px-10'>
					<DashboardHeader
						syncing={syncing}
						onRefresh={onRefresh}
					/>

					<ProgressOverview
						state={state}
						overall={overall}
						routineTitle={routineTitle}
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
					) : active.length === 0 ? (
						<section className='glass rounded-3xl px-6 py-10 text-center'>
							<p className='font-medium text-slate-200'>
								На сьогодні вправ не заплановано
							</p>
							<p className='mt-2 text-sm text-slate-500'>
								Увімкніть або додайте вправи у своєму плані.
							</p>
							<button
								type='button'
								onClick={() => setRoutineOpen(true)}
								className='mt-4 rounded-xl bg-white/10 px-4 py-2 text-sm text-slate-200 hover:bg-white/15'
							>
								Відкрити план
							</button>
						</section>
					) : (
						<div className='grid gap-4 lg:grid-cols-2'>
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
							save={onSaveSettings}
							close={() => setSettingsOpen(false)}
						/>
					)}

					{routineOpen && (
						<RoutineModal
							plan={routine}
							saving={syncing}
							save={saveRoutine}
							close={() => setRoutineOpen(false)}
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
				</div>
			</SidebarInset>
		</SidebarProvider>
	)
}
