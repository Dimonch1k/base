'use client'

import type { SubmitEvent } from 'react'

import type { AuthTab } from '@/lib/workout/types'

interface AuthCardProps {
	tab: AuthTab
	setTab: (tab: AuthTab) => void
	onSubmit: (event: SubmitEvent<HTMLFormElement>) => void | Promise<void>
	error: string
}

export default function AuthCard({
	tab,
	setTab,
	onSubmit,
	error
}: AuthCardProps) {
	return (
		<main className='grid min-h-screen place-items-center p-5'>
			<form
				onSubmit={onSubmit}
				className='glass w-full max-w-sm rounded-3xl p-7 fade-in'
			>
				<div className='mb-7 text-center'>
					<img
						src='/logo.jpeg'
						alt='Логотип Base'
						className='mx-auto mb-4 h-12 w-12 rounded-2xl object-cover'
					/>
					<h1 className='text-2xl font-semibold'>Base</h1>
					<p className='mt-1 text-sm text-slate-500'>Твоя щоденна сила</p>
				</div>

				<div className='mb-6 grid grid-cols-2 rounded-xl bg-black/20 p-1'>
					{(['login', 'signup'] as const).map(value => (
						<button
							type='button'
							key={value}
							onClick={() => setTab(value)}
							className={`rounded-lg py-2 text-sm ${
								tab === value ? 'bg-white/10 text-white' : 'text-slate-500'
							}`}
						>
							{value === 'login' ? 'Вхід' : 'Реєстрація'}
						</button>
					))}
				</div>

				<label className='mb-4 block text-sm text-slate-400'>
					Електронна пошта
					<input
						name='email'
						type='email'
						autoComplete='email'
						required
						className='mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-white outline-none focus:border-emerald-400'
						placeholder='you@example.com'
					/>
				</label>

				<label className='block text-sm text-slate-400'>
					Пароль
					<input
						name='password'
						type='password'
						autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
						required
						className='mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-white outline-none focus:border-emerald-400'
						placeholder='••••••••'
					/>
				</label>

				{error && <p className='mt-4 text-sm text-rose-300'>{error}</p>}

				<button className='mt-6 w-full rounded-xl bg-emerald-400 py-3 font-semibold text-[#07110f] hover:bg-emerald-300'>
					{tab === 'login' ? 'Увійти' : 'Створити профіль'}
				</button>
			</form>
		</main>
	)
}
