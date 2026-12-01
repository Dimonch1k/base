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
	if (!Number.isInteger(value) || value < 1) {
		return { ...progress, [field]: value }
	}

	if (field === 'daily_target') {
		if (
			!Number.isInteger(progress.step_increment) ||
			progress.step_increment < 1
		) {
			return { ...progress, daily_target: value }
		}

		return {
			...progress,
			daily_target: value,
			set_size: Math.max(1, Math.round(value / progress.step_increment))
		}
	}

	if (field === 'set_size') {
		if (
			!Number.isInteger(progress.step_increment) ||
			progress.step_increment < 1
		) {
			return { ...progress, set_size: value }
		}

		return {
			...progress,
			daily_target: value * progress.step_increment,
			set_size: value
		}
	}

	if (!Number.isInteger(progress.set_size) || progress.set_size < 1) {
		return { ...progress, step_increment: value }
	}

	return {
		...progress,
		daily_target: progress.set_size * value,
		step_increment: value
	}
}

export function getOverallProgress(
	activeExercises: Key[],
	progress: Progress[],
	logs: Log[],
	currentCycleDay: number
): number {
	if (currentCycleDay === 4) return 0

	const totalTarget = activeExercises.reduce(
		(total, key) => total + getExerciseProgress(progress, key).daily_target,
		0
	)

	const totalReps = activeExercises.reduce(
		(total, key) => total + getExerciseReps(logs, key),
		0
	)

	if (totalTarget === 0) return 0

	return Math.min(100, Math.round((totalReps / totalTarget) * 100))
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
