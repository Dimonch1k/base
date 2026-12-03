import { defaults } from './constants'
import type { Key, Log, Progress } from './types'

export function getExerciseProgress(progress: Progress[], key: Key): Progress {
	return (
		progress.find(item => item.exercise_key === key) ||
		defaults.find(item => item.exercise_key === key)!
	)
}

export function getExerciseReps(logs: Log[], key: Key): number {
	return logs
		.filter(log => log.exercise_key === key)
		.reduce((total, log) => total + log.reps, 0)
}

export function getExerciseLogs(logs: Log[], key: Key): Log[] {
	return logs.filter(log => log.exercise_key === key)
}

export function recalculateProgress(
	progress: Progress,
	field: 'daily_target' | 'set_size' | 'step_increment',
	value: number
): Progress {
	if (field === 'step_increment') {
		return { ...progress, step_increment: value }
	}

	if (!Number.isInteger(value) || value < 1) {
		return { ...progress, [field]: value }
	}

	if (field === 'daily_target') {
		return {
			...progress,
			daily_target: value,
			set_size: Math.max(1, Math.round(value / 5))
		}
	}

	if (field === 'set_size') {
		return {
			...progress,
			daily_target: value * 5,
			set_size: value
		}
	}

	return { ...progress, step_increment: value }
}

export function getOverallProgress(
	activeExercises: Key[],
	progress: Progress[],
	logs: Log[],
	currentCycleDay: number
): number {
	if (currentCycleDay === 4) return 0

	const currentDayLogs = logs.filter(log => log.cycle_day === currentCycleDay)
	if (activeExercises.length === 0) return 0

	const combinedProgress = activeExercises.reduce((total, key) => {
		const target = getExerciseProgress(progress, key).daily_target
		const reps = getExerciseReps(currentDayLogs, key)

		return total + (target > 0 ? Math.min(reps / target, 1) : 0)
	}, 0)

	return Math.round((combinedProgress / activeExercises.length) * 100)
}

export function getExerciseTier(
	target: number,
	thresholds: {
		target: number
		base: number
		norm: number
	}
): string {
	if (target <= thresholds.target) return 'Старт'
	if (target <= thresholds.base) return 'База'
	if (target <= thresholds.norm) return 'Норма'
	return 'Профі'
}

export function isWorkoutFinished(status: string | undefined): boolean {
	return status === 'completed' || status === 'recovery'
}

export function hasValidProgress(progress: Progress[]): boolean {
	return !progress.some(
		item =>
			!Number.isInteger(item.daily_target) ||
			!Number.isInteger(item.set_size) ||
			!Number.isInteger(item.step_increment) ||
			item.daily_target < 1 ||
			item.set_size < 1 ||
			item.step_increment < 1
	)
}
