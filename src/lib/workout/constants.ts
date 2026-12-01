import type {
	CycleDay,
	ExerciseDefinitions,
	Key,
	Progress,
	State,
	WorkoutPlan
} from './types'

export const exercises: ExerciseDefinitions = {
	pushups: {
		name: 'Віджимання',
		short: 'ВІД',
		target: 60,
		base: 100,
		norm: 150,
		set: 12,
		step: 5
	},
	dips: {
		name: 'Бруси',
		short: 'БРС',
		target: 50,
		base: 80,
		norm: 120,
		set: 10,
		step: 5
	},
	pullups: {
		name: 'Підтягування',
		short: 'ПДТ',
		target: 35,
		base: 60,
		norm: 80,
		set: 7,
		step: 3
	},
	squats: {
		name: 'Присідання',
		short: 'ПРС',
		target: 75,
		base: 125,
		norm: 200,
		set: 15,
		step: 10
	},
	abs: {
		name: 'Прес',
		short: 'ПРС',
		target: 60,
		base: 100,
		norm: 150,
		set: 15,
		step: 5
	}
}

export const defaultWorkoutPlan: WorkoutPlan = {
	1: [
		{ exercise_key: 'pushups', enabled: true },
		{ exercise_key: 'pullups', enabled: true }
	],
	2: [
		{ exercise_key: 'pushups', enabled: true },
		{ exercise_key: 'abs', enabled: true }
	],
	3: [
		{ exercise_key: 'pushups', enabled: true },
		{ exercise_key: 'squats', enabled: true }
	],
	4: []
}

export const dayTitles = [
	'Віджимання і підтягування',
	'Віджимання і прес',
	'Віджимання і присідання',
	'Відновлення'
]

export function normalizeWorkoutPlan(value: unknown): WorkoutPlan {
	if (!value || typeof value !== 'object') {
		throw new Error('План тренувань має неправильний формат.')
	}

	const plan = value as Partial<Record<CycleDay, unknown>>
	const result = {} as WorkoutPlan
	const days: CycleDay[] = [1, 2, 3, 4]

	for (const day of days) {
		const entries = plan[day]

		if (!Array.isArray(entries)) {
			throw new Error('План тренувань має неправильний формат.')
		}

		const seen = new Set<Key>()
		result[day] = entries.map(entry => {
			if (!entry || typeof entry !== 'object') {
				throw new Error('План тренувань має неправильний формат.')
			}

			const exercise = entry as Record<string, unknown>
			const key = exercise.exercise_key

			if (
				!isExerciseKey(key) ||
				typeof exercise.enabled !== 'boolean' ||
				seen.has(key)
			) {
				throw new Error('План тренувань має неправильний формат.')
			}

			seen.add(key)

			return {
				exercise_key: key,
				enabled: exercise.enabled
			}
		})
	}

	if (result[4].length > 0) {
		throw new Error('День 4 має залишатися днем відновлення.')
	}

	return result
}

function isExerciseKey(value: unknown): value is Key {
	return typeof value === 'string' && Object.keys(exercises).includes(value)
}

export const defaults: Progress[] = Object.entries(exercises).map(
	([exercise_key, exercise]) => ({
		exercise_key: exercise_key as Key,
		daily_target: exercise.target,
		set_size: exercise.set,
		step_increment: exercise.step,
		consecutive_completions: 0
	})
)

export const emptyState: State = {
	current_cycle_day: 1,
	streak_days: 0,
	last_completed_date: null,
	auto_progression: true
}

export const macosDownload =
	process.env.NEXT_PUBLIC_DOWNLOAD_MACOS_URL || '/downloads/base-macos.dmg'
