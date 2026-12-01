'use client'

import AuthCard from '@/components/auth/AuthCard'
import Dashboard from '@/components/dashboard/Dashboard'

import { useWorkout } from '@/hooks/useWorkout'

export default function Home() {
	const workout = useWorkout()

	if (workout.loading) {
		return (
			<main className='grid min-h-screen place-items-center text-slate-500'>
				Завантаження…
			</main>
		)
	}

	if (!workout.userId) {
		return (
			<AuthCard
				tab={workout.authTab}
				setTab={workout.setAuthTab}
				onSubmit={workout.submitAuth}
				error={workout.authError}
			/>
		)
	}

	return (
		<Dashboard
			userEmail={workout.userEmail}
			state={workout.state}
			progress={workout.progress}
			routine={workout.routine}
			saveRoutine={workout.saveRoutine}
			logs={workout.logs}
			todaySession={workout.todaySession}
			history={workout.history}
			historyLogs={workout.historyLogs}
			historyOpen={workout.historyOpen}
			setHistoryOpen={workout.setHistoryOpen}
			selectedHistoryDate={workout.selectedHistoryDate}
			setSelectedHistoryDate={workout.setSelectedHistoryDate}
			settingsOpen={workout.settingsOpen}
			setSettingsOpen={workout.setSettingsOpen}
			routineOpen={workout.routineOpen}
			setRoutineOpen={workout.setRoutineOpen}
			syncing={workout.syncing}
			onRefresh={workout.refreshData}
			onSignOut={workout.signOut}
			onAddSet={workout.addSet}
			onDeleteLog={workout.deleteLog}
			onFinishDay={workout.finishDay}
			onSaveSettings={workout.saveSettings}
		/>
	)
}
