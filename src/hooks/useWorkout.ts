'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { toast } from 'sonner'

import { supabase } from '@/lib/supabase'
import { hasValidProgress } from '@/lib/workout/calculations'
import {
	defaults,
	defaultWorkoutPlan,
	emptyState,
	normalizeWorkoutPlan
} from '@/lib/workout/constants'
import { today } from '@/lib/workout/date'
import type {
	AuthTab,
	Key,
	Log,
	Progress,
	State,
	WorkoutPlan,
	WorkoutSession
} from '@/lib/workout/types'

export function useWorkout() {
	const [userEmail, setUserEmail] = useState<string | null>(null)
	const [userId, setUserId] = useState<string | null>(null)

	const [authTab, setAuthTab] = useState<AuthTab>('login')
	const [authError, setAuthError] = useState('')

	const [loading, setLoading] = useState(true)
	const [state, setState] = useState<State>(emptyState)
	const [progress, setProgress] = useState<Progress[]>(defaults)
	const [routine, setRoutine] = useState<WorkoutPlan>(defaultWorkoutPlan)
	const [logs, setLogs] = useState<Log[]>([])
	const [todaySession, setTodaySession] = useState<WorkoutSession | null>(null)

	const [historyOpen, setHistoryOpen] = useState(false)
	const [history, setHistory] = useState<WorkoutSession[]>([])
	const [historyLogs, setHistoryLogs] = useState<Log[]>([])
	const [selectedHistoryDate, setSelectedHistoryDate] = useState<string | null>(
		null
	)

	const [settingsOpen, setSettingsOpen] = useState(false)
	const [routineOpen, setRoutineOpen] = useState(false)
	const [syncing, setSyncing] = useState(false)

	const sessionExpired = useCallback(async () => {
		const maxDays = Number(process.env.NEXT_PUBLIC_SESSION_MAX_DAYS || 7)

		const last = Number(localStorage.getItem('base_last_login_at'))

		if (last && Date.now() - last > maxDays * 86400000) {
			await supabase.auth.signOut()

			localStorage.removeItem('base_last_login_at')

			setUserEmail(null)
			setUserId(null)

			toast.info('Сеанс завершено. Увійдіть знову.')

			return true
		}

		return false
	}, [])

	const loadData = useCallback(async (id: string) => {
		const { error: rolloverError } = await supabase.rpc(
			'process_my_workout_day_rollovers'
		)

		if (rolloverError) {
			throw new Error('Не вдалося оновити календар тренувань.')
		}

		const [
			{ data: dbState, error: stateError },
			{ data: dbProgress, error: progressError },
			{ data: dbLogs, error: logsError },
			{ data: dbSession, error: sessionError },
			{ data: dbRoutine, error: routineError }
		] = await Promise.all([
			supabase.from('user_state').select('*').eq('user_id', id).maybeSingle(),

			supabase.from('user_progress').select('*').eq('user_id', id),

			supabase
				.from('workout_logs')
				.select('*')
				.eq('user_id', id)
				.eq('logged_date', today())
				.order('created_at'),

			supabase
				.from('workout_sessions')
				.select('*')
				.eq('user_id', id)
				.eq('session_date', today())
				.maybeSingle(),

			supabase
				.from('user_workout_plan')
				.select('routine')
				.eq('user_id', id)
				.maybeSingle()
		])

		if (
			stateError ||
			progressError ||
			logsError ||
			sessionError ||
			routineError
		) {
			throw new Error(
				'Не вдалося завантажити дані. Перевірте інтернет і спробуйте ще раз.'
			)
		}

		if (!dbState) {
			const { error } = await supabase.from('user_state').upsert(
				{
					user_id: id,
					...emptyState
				},
				{
					onConflict: 'user_id'
				}
			)

			if (error) {
				throw new Error('Не вдалося створити профіль тренувань.')
			}

			setState(emptyState)
		} else {
			setState(dbState as State)
		}

		if (!dbProgress?.length) {
			const { error } = await supabase.from('user_progress').upsert(
				defaults.map(item => ({
					...item,
					user_id: id
				})),
				{
					onConflict: 'user_id,exercise_key'
				}
			)

			if (error) {
				throw new Error('Не вдалося створити цілі тренувань.')
			}

			setProgress(defaults)
		} else {
			setProgress(dbProgress as Progress[])
		}

		if (!dbRoutine) {
			const { error } = await supabase.from('user_workout_plan').upsert(
				{
					user_id: id,
					routine: defaultWorkoutPlan
				},
				{
					onConflict: 'user_id'
				}
			)

			if (error) {
				throw new Error('Не вдалося створити план тренувань.')
			}

			setRoutine(defaultWorkoutPlan)
		} else {
			setRoutine(normalizeWorkoutPlan(dbRoutine.routine))
		}

		setLogs((dbLogs || []) as Log[])
		setTodaySession((dbSession || null) as WorkoutSession | null)
	}, [])

	const loadHistory = useCallback(async (id: string, date?: string) => {
		// Supabase caps a single response at 1,000 rows.
		// Page through the results to preserve older history.
		const pageSize = 1000
		const allSessions: WorkoutSession[] = []

		for (let from = 0; ; from += pageSize) {
			const { data, error } = await supabase
				.from('workout_sessions')
				.select('*')
				.eq('user_id', id)
				.order('session_date', { ascending: false })
				.range(from, from + pageSize - 1)

			if (error) {
				throw new Error('Не вдалося завантажити історію тренувань.')
			}

			allSessions.push(...((data || []) as WorkoutSession[]))

			if (!data || data.length < pageSize) break
		}

		const { data: selectedLogs, error: selectedLogsError } = date
			? await supabase
					.from('workout_logs')
					.select('*')
					.eq('user_id', id)
					.eq('logged_date', date)
					.order('created_at')
			: {
					data: [],
					error: null
				}

		if (selectedLogsError) {
			throw new Error('Не вдалося завантажити підходи.')
		}

		setHistory(allSessions)
		setHistoryLogs((selectedLogs || []) as Log[])
	}, [])

	const refreshData = useCallback(async () => {
		if (!userId || syncing) return

		setSyncing(true)

		try {
			await loadData(userId)
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : 'Не вдалося оновити дані.'
			)
		} finally {
			setSyncing(false)
		}
	}, [loadData, syncing, userId])

	// Initial authentication and session restoration.
	useEffect(() => {
		let mounted = true

		const boot = async () => {
			try {
				if (await sessionExpired()) {
					if (mounted) setLoading(false)
					return
				}

				const { data } = await supabase.auth.getSession()
				const user = data.session?.user

				if (user) {
					if (mounted) {
						setUserEmail(user.email || '')
						setUserId(user.id)
					}

					try {
						await loadData(user.id)
					} catch (error) {
						toast.error(
							error instanceof Error
								? error.message
								: 'Не вдалося завантажити дані.'
						)
					}
				}
			} catch (error) {
				toast.error(
					error instanceof Error ? error.message : 'Не вдалося відновити сеанс.'
				)
			} finally {
				if (mounted) setLoading(false)
			}
		}

		void boot()

		const visibility = async () => {
			if (document.visibilityState !== 'visible') return

			const expired = await sessionExpired()

			if (expired) return

			const { data } = await supabase.auth.getSession()

			if (data.session?.user) {
				await loadData(data.session.user.id).catch(() => {
					// Keep the last known progress visible while offline.
				})
			}
		}

		document.addEventListener('visibilitychange', visibility)

		const {
			data: { subscription }
		} = supabase.auth.onAuthStateChange((_event, session) => {
			if (!session) {
				setUserEmail(null)
				setUserId(null)
			}
		})

		return () => {
			mounted = false
			document.removeEventListener('visibilitychange', visibility)
			subscription.unsubscribe()
		}
	}, [loadData, sessionExpired])

	// Realtime updates and background refresh.
	useEffect(() => {
		if (!userId) return

		const refresh = () => {
			void loadData(userId).catch(() => {
				// A background refresh must not clear displayed progress.
			})
		}

		const refreshSessions = () => {
			refresh()

			if (!historyOpen) return

			void loadHistory(userId, selectedHistoryDate || undefined).catch(
				error => {
					toast.error(
						error instanceof Error
							? error.message
							: 'Не вдалося завантажити історію тренувань.'
					)
				}
			)
		}

		const channel = supabase
			.channel(`pidkhid-sync-${userId}`)
			.on(
				'postgres_changes',
				{
					event: '*',
					schema: 'public',
					table: 'user_state',
					filter: `user_id=eq.${userId}`
				},
				refresh
			)
			.on(
				'postgres_changes',
				{
					event: '*',
					schema: 'public',
					table: 'workout_sessions',
					filter: `user_id=eq.${userId}`
				},
				refreshSessions
			)
			.on(
				'postgres_changes',
				{
					event: '*',
					schema: 'public',
					table: 'user_progress',
					filter: `user_id=eq.${userId}`
				},
				refresh
			)
			.on(
				'postgres_changes',
				{
					event: '*',
					schema: 'public',
					table: 'workout_logs',
					filter: `user_id=eq.${userId}`
				},
				refresh
			)
			.on(
				'postgres_changes',
				{
					event: '*',
					schema: 'public',
					table: 'user_workout_plan',
					filter: `user_id=eq.${userId}`
				},
				refresh
			)
			.subscribe()

		const interval = window.setInterval(refresh, 30000)

		window.addEventListener('focus', refresh)
		window.addEventListener('online', refresh)

		return () => {
			window.clearInterval(interval)
			window.removeEventListener('focus', refresh)
			window.removeEventListener('online', refresh)
			void supabase.removeChannel(channel)
		}
	}, [historyOpen, loadData, loadHistory, selectedHistoryDate, userId])

	// Load history when the modal is opened or the selected date changes.
	useEffect(() => {
		if (!historyOpen || !userId) return

		void loadHistory(userId, selectedHistoryDate || undefined).catch(error => {
			toast.error(
				error instanceof Error
					? error.message
					: 'Не вдалося завантажити історію тренувань.'
			)
		})
	}, [historyOpen, loadHistory, selectedHistoryDate, userId])

	const submitAuth = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault()
		setAuthError('')

		const form = new FormData(event.currentTarget)

		const email = String(form.get('email') || '')
		const password = String(form.get('password') || '')

		if (!email || !password) {
			setAuthError('Заповніть електронну пошту та пароль.')
			return
		}

		const request =
			authTab === 'login'
				? supabase.auth.signInWithPassword({
						email,
						password
					})
				: supabase.auth.signUp({
						email,
						password
					})

		const { data, error } = await request

		if (error) {
			setAuthError(
				error.message === 'Invalid login credentials'
					? 'Невірна електронна пошта або пароль.'
					: error.message
			)
			return
		}

		localStorage.setItem('base_last_login_at', Date.now().toString())

		if (!data.session || !data.user) {
			setAuthError('Перевірте електронну пошту, щоб завершити реєстрацію.')
			return
		}

		setUserId(data.user.id)
		setUserEmail(data.user.email || email)

		try {
			await loadData(data.user.id)
		} catch (loadError) {
			setAuthError(
				loadError instanceof Error
					? loadError.message
					: 'Не вдалося завантажити дані.'
			)
		}
	}

	const addSet = async (key: Key, amount: number) => {
		if (!userId || amount < 1) return

		const { error: rolloverError } = await supabase.rpc(
			'process_my_workout_day_rollovers'
		)

		if (rolloverError) {
			toast.error('Не вдалося оновити день тренування.')
			return
		}

		const [
			{ data: currentState, error: currentStateError },
			{ data: currentSession, error: currentSessionError }
		] = await Promise.all([
			supabase
				.from('user_state')
				.select('current_cycle_day')
				.eq('user_id', userId)
				.single(),
			supabase
				.from('workout_sessions')
				.select('status')
				.eq('user_id', userId)
				.eq('session_date', today())
				.maybeSingle()
		])

		if (currentStateError || currentSessionError || !currentState) {
			toast.error('Не вдалося оновити день тренування.')
			return
		}

		if (currentState.current_cycle_day !== state.current_cycle_day) {
			try {
				await loadData(userId)
			} catch (error) {
				toast.error(
					error instanceof Error
						? error.message
						: 'Не вдалося оновити дані тренування.'
				)
				return
			}

			toast.info(
				'Наступив новий тренувальний день. Перевірте план і повторіть дію.'
			)
			return
		}

		if (
			currentSession?.status === 'completed' ||
			currentSession?.status === 'recovery'
		) {
			toast.info('Сьогоднішнє тренування вже завершено.')
			return
		}

		const optimistic: Log = {
			id: `local-${Date.now()}`,
			exercise_key: key,
			reps: amount,
			cycle_day: currentState.current_cycle_day,
			logged_date: today()
		}

		setLogs(current => [...current, optimistic])

		const { data, error } = await supabase
			.from('workout_logs')
			.insert({
				user_id: userId,
				exercise_key: key,
				reps: amount,
				cycle_day: currentState.current_cycle_day,
				logged_date: today()
			})
			.select()
			.single()

		if (error) {
			setLogs(current => current.filter(log => log.id !== optimistic.id))

			toast.error('Не вдалося зберегти підхід. Спробуйте ще раз.')
		} else {
			setLogs(current =>
				current.map(log => (log.id === optimistic.id ? (data as Log) : log))
			)
		}
	}

	const deleteLog = async (log: Log) => {
		setLogs(current => current.filter(item => item.id !== log.id))

		if (log.id.startsWith('local-')) return

		const { error } = await supabase
			.from('workout_logs')
			.delete()
			.eq('id', log.id)

		if (error) {
			setLogs(current => [...current, log])
			toast.error('Не вдалося видалити запис.')
		}
	}

	const finishDay = async () => {
		if (!userId || syncing) return

		setSyncing(true)

		const { error: rolloverError } = await supabase.rpc(
			'process_my_workout_day_rollovers'
		)

		if (rolloverError) {
			setSyncing(false)
			toast.error('Не вдалося оновити календар тренувань.')
			return
		}

		const [
			{ data: currentState, error: stateError },
			{ data: currentSession, error: sessionError }
		] = await Promise.all([
			supabase
				.from('user_state')
				.select('current_cycle_day')
				.eq('user_id', userId)
				.single(),
			supabase
				.from('workout_sessions')
				.select('status')
				.eq('user_id', userId)
				.eq('session_date', today())
				.maybeSingle()
		])

		if (stateError || sessionError || !currentState) {
			setSyncing(false)
			toast.error('Не вдалося перевірити сьогоднішній план тренувань.')
			return
		}

		if (currentState.current_cycle_day !== state.current_cycle_day) {
			setSyncing(false)

			try {
				await loadData(userId)
			} catch (loadError) {
				toast.error(
					loadError instanceof Error
						? loadError.message
						: 'Не вдалося оновити дані тренування.'
				)
				return
			}

			toast.info(
				'Наступив новий тренувальний день. Перевірте його перед завершенням.'
			)
			return
		}

		if (
			currentSession?.status === 'completed' ||
			currentSession?.status === 'recovery'
		) {
			setSyncing(false)
			toast.info('Цей день уже завершено.')
			return
		}

		const { data, error } = await supabase.rpc('complete_workout_day', {
			p_session_date: today()
		})

		setSyncing(false)

		if (error) {
			toast.warning(
				error.message.includes('Не виконано')
					? 'Спершу виконайте ціль усіх вправ на сьогодні.'
					: error.message
			)
			return
		}

		try {
			await loadData(userId)
		} catch (loadError) {
			toast.error(
				loadError instanceof Error
					? loadError.message
					: 'День завершено, але дані ще не оновилися.'
			)
		}

		const elevated = (data?.elevated || []) as {
			exercise_key: Key
			daily_target: number
		}[]

		const exerciseNames: Record<Key, string> = {
			pushups: 'Віджимання',
			dips: 'Бруси',
			pullups: 'Підтягування',
			squats: 'Присідання',
			abs: 'Прес'
		}

		toast.success(
			elevated.length
				? `Рівень підвищено! ${elevated
						.map(
							item =>
								`${exerciseNames[item.exercise_key]}: ${item.daily_target} повт.`
						)
						.join(' · ')}`
				: 'День завершено. Чудова робота!'
		)
	}

	const saveSettings = async (nextProgress: Progress[], nextState: State) => {
		if (!userId) return

		if (!hasValidProgress(nextProgress)) {
			toast.error('Ціль, підхід і крок мають бути цілими числами від 1.')
			return
		}

		const { error: progressError } = await supabase
			.from('user_progress')
			.upsert(
				nextProgress.map(item => ({
					...item,
					user_id: userId
				})),
				{
					onConflict: 'user_id,exercise_key'
				}
			)

		const { error: stateError } = await supabase
			.from('user_state')
			.update({
				auto_progression: nextState.auto_progression
			})
			.eq('user_id', userId)

		if (progressError || stateError) {
			toast.error('Не вдалося зберегти налаштування. Спробуйте ще раз.')
			return
		}

		setProgress(nextProgress)
		setState(nextState)
		setSettingsOpen(false)
		toast.success('Налаштування збережено.')
	}

	const saveRoutine = async (nextRoutine: WorkoutPlan): Promise<boolean> => {
		if (!userId || syncing) return false

		setSyncing(true)

		try {
			const normalized = normalizeWorkoutPlan(nextRoutine)
			const { error } = await supabase.from('user_workout_plan').upsert(
				{
					user_id: userId,
					routine: normalized
				},
				{
					onConflict: 'user_id'
				}
			)

			if (error) {
				throw new Error('Не вдалося зберегти план тренувань.')
			}

			setRoutine(normalized)
			toast.success('План тренувань збережено.')
			return true
		} catch (error) {
			toast.error(
				error instanceof Error
					? error.message
					: 'Не вдалося зберегти план тренувань.'
			)
			return false
		} finally {
			setSyncing(false)
		}
	}

	const signOut = async () => {
		await supabase.auth.signOut()

		localStorage.removeItem('base_last_login_at')

		setUserEmail(null)
		setUserId(null)
	}

	return {
		userEmail,
		userId,

		authTab,
		setAuthTab,
		authError,
		submitAuth,

		loading,

		state,
		setState,
		progress,
		setProgress,
		routine,
		logs,
		todaySession,

		historyOpen,
		setHistoryOpen,
		history,
		historyLogs,
		selectedHistoryDate,
		setSelectedHistoryDate,

		settingsOpen,
		setSettingsOpen,
		routineOpen,
		setRoutineOpen,
		saveRoutine,
		syncing,

		refreshData,
		addSet,
		deleteLog,
		finishDay,
		saveSettings,
		signOut
	}
}
