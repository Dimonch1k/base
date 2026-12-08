'use client'

import { CalendarDays, Home, ListChecks, LogOut, Settings } from 'lucide-react'

import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarGroupLabel,
	SidebarHeader,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarTrigger,
	useSidebar
} from '@/components/ui/sidebar'

interface AppSidebarProps {
	userEmail: string | null
	onOpenHistory: () => void
	onOpenRoutine: () => void
	onOpenSettings: () => void
	onSignOut: () => void | Promise<void>
}

export function AppSidebar({
	userEmail,
	onOpenHistory,
	onOpenRoutine,
	onOpenSettings,
	onSignOut
}: AppSidebarProps) {
	const { closeSidebar, isMobile, open } = useSidebar()
	const showBrandDetails = open || isMobile
	const runAction = (action: () => void) => () => {
		action()
		closeSidebar()
	}

	return (
		<Sidebar collapsible='icon'>
			<SidebarHeader className='p-3 group-data-[state=collapsed]/sidebar-wrapper:p-2'>
				<div className='group/brand relative flex min-w-0 items-center justify-between gap-3'>
					<div className='relative shrink-0'>
						<img
							src='/logo.jpeg'
							alt='Base'
							className='size-8 rounded-lg object-cover transition-opacity group-hover/brand:opacity-0'
						/>
						{!showBrandDetails && (
							<SidebarTrigger className='absolute inset-0 z-10 !size-8 rounded-lg bg-[#10171e] text-white opacity-0 transition-opacity group-hover/brand:opacity-100 focus-visible:opacity-100' />
						)}
					</div>
					<div className={`min-w-0 flex-1 ${showBrandDetails ? '' : 'hidden'}`}>
						<p className='truncate text-sm font-semibold text-white'>Base</p>
						<p className='truncate text-xs text-slate-500'>Щоденна практика</p>
					</div>
					{showBrandDetails && <SidebarTrigger className='shrink-0' />}
				</div>
			</SidebarHeader>

			<SidebarContent>
				<SidebarGroup>
					<SidebarGroupLabel className='group-data-[state=collapsed]/sidebar-wrapper:sr-only'>
						Основне
					</SidebarGroupLabel>
					<SidebarMenu>
						<SidebarMenuItem>
							<SidebarMenuButton
								isActive
								aria-label='Сьогодні'
								title='Сьогодні'
								onClick={closeSidebar}
							>
								<Home />
								<span>Сьогодні</span>
							</SidebarMenuButton>
						</SidebarMenuItem>
						<SidebarMenuItem>
							<SidebarMenuButton
								aria-label='Історія тренувань'
								title='Історія тренувань'
								onClick={runAction(onOpenHistory)}
							>
								<CalendarDays />
								<span>Історія</span>
							</SidebarMenuButton>
						</SidebarMenuItem>
					</SidebarMenu>
				</SidebarGroup>

				<SidebarGroup>
					<SidebarGroupLabel className='group-data-[state=collapsed]/sidebar-wrapper:sr-only'>
						Тренування
					</SidebarGroupLabel>
					<SidebarMenu>
						<SidebarMenuItem>
							<SidebarMenuButton
								aria-label='Мій план тренувань'
								title='Мій план тренувань'
								onClick={runAction(onOpenRoutine)}
							>
								<ListChecks />
								<span>Мій план</span>
							</SidebarMenuButton>
						</SidebarMenuItem>
					</SidebarMenu>
				</SidebarGroup>
			</SidebarContent>

			<SidebarFooter>
				<SidebarMenu>
					<SidebarMenuItem>
						<SidebarMenuButton
							aria-label='Налаштування'
							title='Налаштування'
							onClick={runAction(onOpenSettings)}
						>
							<Settings />
							<span>Налаштування</span>
						</SidebarMenuButton>
					</SidebarMenuItem>
					<SidebarMenuItem>
						<SidebarMenuButton
							aria-label='Вийти'
							title='Вийти'
							onClick={() => {
								closeSidebar()
								void onSignOut()
							}}
						>
							<LogOut />
							<span>Вийти</span>
						</SidebarMenuButton>
					</SidebarMenuItem>
				</SidebarMenu>
				<p className='truncate px-2 text-xs text-slate-500 group-data-[state=collapsed]/sidebar-wrapper:hidden'>
					{userEmail}
				</p>
			</SidebarFooter>
		</Sidebar>
	)
}
