import type { ExerciseDefinitions, Key, Progress, State } from './types'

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

export const dayExercises: Record<number, Key[]> = {
	1: ['pushups', 'dips'],
	2: ['pullups', 'abs'],
	3: ['squats', 'abs'],
	4: []
}

export const dayTitles = ['Жим', 'Тяга і прес', 'Ноги і прес', 'Відновлення']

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
