'use client'

import * as React from 'react'
import { PanelLeft } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog'

import { cn } from '@/lib/utils'

type SidebarContextValue = {
	open: boolean
	state: 'expanded' | 'collapsed'
	isMobile: boolean
	openMobile: boolean
	setOpenMobile: (open: boolean) => void
	toggleSidebar: () => void
	closeSidebar: () => void
}

const SidebarContext = React.createContext<SidebarContextValue | null>(null)

function useSidebar() {
	const context = React.useContext(SidebarContext)

	if (!context) {
		throw new Error('useSidebar must be used within a SidebarProvider.')
	}

	return context
}

function SidebarProvider({
	defaultOpen = true,
	className,
	children,
	...props
}: React.ComponentProps<'div'> & {
	defaultOpen?: boolean
}) {
	const [open, setOpen] = React.useState(defaultOpen)
	const [openMobile, setOpenMobile] = React.useState(false)
	const [isMobile, setIsMobile] = React.useState(false)

	React.useEffect(() => {
		const mediaQuery = window.matchMedia('(max-width: 767px)')
		const updateMobile = () => setIsMobile(mediaQuery.matches)

		updateMobile()
		mediaQuery.addEventListener('change', updateMobile)

		return () => mediaQuery.removeEventListener('change', updateMobile)
	}, [])

	const state: SidebarContextValue['state'] = open ? 'expanded' : 'collapsed'

	const toggleSidebar = React.useCallback(() => {
		if (isMobile) {
			setOpenMobile(current => !current)
			return
		}

		setOpen(current => !current)
	}, [isMobile])

	React.useEffect(() => {
		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key.toLowerCase() === 'b' && (event.metaKey || event.ctrlKey)) {
				event.preventDefault()
				toggleSidebar()
			}
		}

		window.addEventListener('keydown', handleKeyDown)
		return () => window.removeEventListener('keydown', handleKeyDown)
	}, [toggleSidebar])

	const closeSidebar = React.useCallback(() => {
		if (isMobile) setOpenMobile(false)
	}, [isMobile])

	const contextValue = React.useMemo(
		() => ({
			open,
			state,
			isMobile,
			openMobile,
			setOpenMobile,
			toggleSidebar,
			closeSidebar
		}),
		[open, state, isMobile, openMobile, toggleSidebar, closeSidebar]
	)

	return (
		<SidebarContext.Provider value={contextValue}>
			<div
				data-slot='sidebar-wrapper'
				data-state={isMobile ? 'expanded' : contextValue.state}
				className={cn('group/sidebar-wrapper flex min-h-svh w-full', className)}
				{...props}
			>
				{children}
			</div>
		</SidebarContext.Provider>
	)
}

function Sidebar({
	collapsible = 'icon',
	className,
	children,
	...props
}: React.ComponentProps<'div'> & {
	collapsible?: 'offcanvas' | 'icon' | 'none'
}) {
	const { open, isMobile, openMobile, setOpenMobile } = useSidebar()
	const collapsed = !open && collapsible === 'icon'
	const offcanvas = !open && collapsible === 'offcanvas'

	if (isMobile) {
		return (
			<Dialog
				open={openMobile}
				onOpenChange={setOpenMobile}
			>
				<DialogContent
					showCloseButton={false}
					className={cn(
						'!top-0 !left-0 !translate-x-0 !translate-y-0 h-dvh max-h-dvh w-[18rem] max-w-[calc(100%-3rem)] rounded-none border-white/10 bg-[#111922] p-0 text-slate-100 sm:max-w-none',
						className
					)}
					{...props}
				>
					<DialogHeader className='sr-only'>
						<DialogTitle>Навігація</DialogTitle>
						<DialogDescription>Основні розділи Base.</DialogDescription>
					</DialogHeader>
					<div className='flex h-full w-full flex-col'>{children}</div>
				</DialogContent>
			</Dialog>
		)
	}

	return (
		<div
			data-slot='sidebar'
			data-state={open ? 'expanded' : 'collapsed'}
			data-collapsible={collapsed ? 'icon' : offcanvas ? 'offcanvas' : ''}
			className={cn(
				'group peer hidden text-sidebar-foreground md:block',
				className
			)}
		>
			<div
				data-slot='sidebar-gap'
				className={cn(
					'h-svh shrink-0 transition-[width] duration-200 ease-linear',
					collapsible === 'none' || open ? 'w-64' : collapsed ? 'w-12' : 'w-0'
				)}
			/>
			<aside
				data-sidebar='sidebar'
				className={cn(
					'fixed inset-y-0 left-0 z-20 hidden h-svh flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width,transform] duration-200 ease-linear md:flex',
					collapsible === 'none' || open
						? 'w-64'
						: collapsed
							? 'w-12'
							: 'w-64 -translate-x-full'
				)}
				{...props}
			>
				<div className='relative flex min-h-0 flex-1 flex-col'>{children}</div>
				{collapsible !== 'none' && <SidebarRail />}
			</aside>
		</div>
	)
}

function SidebarTrigger({
	className,
	onClick,
	...props
}: React.ComponentProps<typeof Button>) {
	const { toggleSidebar } = useSidebar()

	return (
		<Button
			type='button'
			variant='ghost'
			size='icon-sm'
			aria-label='Перемкнути бічну панель'
			title='Перемкнути бічну панель'
			className={cn(className)}
			onClick={event => {
				onClick?.(event)
				toggleSidebar()
			}}
			{...props}
		>
			<PanelLeft />
		</Button>
	)
}

function SidebarRail({ className, ...props }: React.ComponentProps<'button'>) {
	const { toggleSidebar } = useSidebar()

	return (
		<button
			type='button'
			data-slot='sidebar-rail'
			aria-label='Перемкнути бічну панель'
			title='Перемкнути бічну панель'
			onClick={toggleSidebar}
			className={cn(
				'absolute inset-y-0 -right-2 z-30 hidden w-4 cursor-ew-resize after:absolute after:inset-y-0 after:left-1/2 after:w-0.5 hover:after:bg-sidebar-border md:block',
				className
			)}
			{...props}
		/>
	)
}

function SidebarInset({ className, ...props }: React.ComponentProps<'main'>) {
	return (
		<main
			data-slot='sidebar-inset'
			className={cn('min-w-0 flex-1', className)}
			{...props}
		/>
	)
}

function SidebarHeader({ className, ...props }: React.ComponentProps<'div'>) {
	return (
		<div
			data-slot='sidebar-header'
			className={cn('flex flex-col gap-2 p-3', className)}
			{...props}
		/>
	)
}

function SidebarFooter({ className, ...props }: React.ComponentProps<'div'>) {
	return (
		<div
			data-slot='sidebar-footer'
			className={cn(
				'flex flex-col gap-2 p-3 group-data-[state=collapsed]/sidebar-wrapper:p-2',
				className
			)}
			{...props}
		/>
	)
}

function SidebarContent({ className, ...props }: React.ComponentProps<'div'>) {
	return (
		<div
			data-slot='sidebar-content'
			className={cn('flex min-h-0 flex-1 flex-col overflow-auto', className)}
			{...props}
		/>
	)
}

function SidebarGroup({ className, ...props }: React.ComponentProps<'div'>) {
	return (
		<div
			data-slot='sidebar-group'
			className={cn('flex w-full min-w-0 flex-col p-2', className)}
			{...props}
		/>
	)
}

function SidebarGroupLabel({
	className,
	...props
}: React.ComponentProps<'div'>) {
	return (
		<div
			data-slot='sidebar-group-label'
			className={cn(
				'flex h-8 items-center rounded-md px-2 text-xs font-medium text-sidebar-foreground/60',
				className
			)}
			{...props}
		/>
	)
}

function SidebarMenu({ className, ...props }: React.ComponentProps<'ul'>) {
	return (
		<ul
			data-slot='sidebar-menu'
			className={cn('flex w-full min-w-0 flex-col gap-1', className)}
			{...props}
		/>
	)
}

function SidebarMenuItem({ className, ...props }: React.ComponentProps<'li'>) {
	return (
		<li
			data-slot='sidebar-menu-item'
			className={cn('group/menu-item relative', className)}
			{...props}
		/>
	)
}

function SidebarMenuButton({
	className,
	isActive = false,
	...props
}: React.ComponentProps<'button'> & {
	isActive?: boolean
}) {
	const { open, isMobile } = useSidebar()
	const collapsed = !open && !isMobile

	return (
		<button
			type='button'
			data-slot='sidebar-menu-button'
			data-active={isActive}
			aria-current={isActive ? 'page' : undefined}
			className={cn(
				'flex h-10 w-full items-center gap-3 overflow-hidden rounded-xl px-3 text-left text-sm text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring data-[active=true]:bg-sidebar-accent data-[active=true]:font-medium data-[active=true]:text-sidebar-accent-foreground [&_svg]:size-4 [&_svg]:shrink-0 [&>span]:truncate',
				collapsed && '!size-8 !justify-center !p-0 [&>span]:sr-only',
				className
			)}
			{...props}
		/>
	)
}

export {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarGroupLabel,
	SidebarHeader,
	SidebarInset,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarProvider,
	SidebarRail,
	SidebarTrigger,
	useSidebar
}
