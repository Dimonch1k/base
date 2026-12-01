import {
	CalendarDays,
	ListChecks,
	LogOut,
	RefreshCw,
	Settings
} from 'lucide-react'

interface DashboardHeaderProps {
	userEmail: string | null
	syncing: boolean
	onOpenHistory: () => void
	onOpenRoutine: () => void
	onOpenSettings: () => void
	onRefresh: () => void
	onSignOut: () => void | Promise<void>
}

export default function DashboardHeader({
	userEmail,
	syncing,
	onOpenHistory,
	onOpenRoutine,
	onOpenSettings,
	onRefresh,
	onSignOut
}: DashboardHeaderProps) {
	return (
		<header className='mb-10 flex flex-wrap items-center justify-between gap-5'>
			<div className='flex items-center gap-3'>
				<img
					src='/logo.jpeg'
					alt='Логотип Base'
					className='h-10 w-10 rounded-xl object-cover'
				/>

				<div>
					<h1 className='text-xl font-semibold tracking-tight'>Base</h1>

					<p className='text-xs text-slate-500'>Щоденна практика</p>
				</div>
			</div>

			<div className='flex items-center gap-2 text-sm'>
				<span className='hidden text-slate-500 md:block'>{userEmail}</span>

				<button
					type='button'
					onClick={onOpenHistory}
					title='Історія тренувань'
					aria-label='Історія тренувань'
					className='rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white'
				>
					<CalendarDays size={18} />
				</button>

				<button
					type='button'
					onClick={onOpenSettings}
					title='Налаштування'
					aria-label='Налаштування'
					className='rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white'
				>
					<Settings size={18} />
				</button>

				<button
					type='button'
					onClick={onOpenRoutine}
					title='Мій план тренувань'
					aria-label='Мій план тренувань'
					className='rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white'
				>
					<ListChecks size={18} />
				</button>

				<button
					type='button'
					onClick={onRefresh}
					disabled={syncing}
					title='Оновити дані'
					aria-label='Оновити дані'
					className='rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white disabled:opacity-50'
				>
					<RefreshCw
						size={18}
						className={syncing ? 'animate-spin' : ''}
					/>
				</button>

				<button
					type='button'
					onClick={() => void onSignOut()}
					className='flex items-center gap-2 rounded-lg px-2 py-2 text-slate-400 hover:bg-white/5 hover:text-white'
				>
					<LogOut size={16} />

					<span className='hidden sm:inline'>Вийти</span>
				</button>
			</div>
		</header>
	)
}
