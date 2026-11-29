export type Key = 'pushups' | 'dips' | 'pullups' | 'squats' | 'abs'

export interface Progress {
	exercise_key: Key
	daily_target: number
	set_size: number
	step_increment: number
	consecutive_completions: number
}

export interface Log {
	id: string
	exercise_key: Key
	reps: number
	cycle_day: number
	logged_date: string
}

export interface State {
	current_cycle_day: number
	streak_days: number
	last_completed_date: string | null
	auto_progression: boolean
}

export interface WorkoutSession {
	id: string
	session_date: string
	cycle_day: number
	status: 'completed' | 'partial' | 'recovery' | 'skipped'
	total_reps: number
	completed_at: string | null
}

export interface ExerciseDefinition {
	name: string
	short: string
	target: number
	base: number
	norm: number
	set: number
	step: number
}

export type ExerciseDefinitions = Record<Key, ExerciseDefinition>

export type AuthTab = 'login' | 'signup'
