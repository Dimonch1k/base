import { RefreshCw } from 'lucide-react'

import { SidebarTrigger } from '@/components/ui/sidebar'

interface DashboardHeaderProps {
	syncing: boolean
	onRefresh: () => void
}

export default function DashboardHeader({
	syncing,
	onRefresh
}: DashboardHeaderProps) {
	return (
		<header className='mb-10 flex flex-wrap items-center justify-between gap-5'>
			<div className='flex items-center gap-3'>
				<SidebarTrigger className='md:hidden' />

				<div>
					<h1 className='text-xl font-semibold tracking-tight'>Сьогодні</h1>

					<p className='text-xs text-slate-500'>Щоденна практика</p>
				</div>
			</div>

			<div className='flex items-center gap-2 text-sm'>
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
			</div>
		</header>
	)
}
