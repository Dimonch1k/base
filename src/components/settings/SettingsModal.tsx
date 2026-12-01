'use client'

import { useState } from 'react'

import { Button } from '@/components/ui/button'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

import { recalculateProgress } from '@/lib/workout/calculations'
import { exercises } from '@/lib/workout/constants'
import type { Progress, State } from '@/lib/workout/types'

import DownloadApp from './DownloadApp'

interface SettingsModalProps {
	progress: Progress[]
	state: State
	save: (progress: Progress[], state: State) => void | Promise<void>
	close: () => void
}

type EditableProgressField = 'daily_target' | 'set_size' | 'step_increment'

const editableFields: EditableProgressField[] = [
	'daily_target',
	'set_size',
	'step_increment'
]

const fieldLabels: Record<EditableProgressField, string> = {
	daily_target: 'Ціль',
	set_size: 'Підхід',
	step_increment: 'Крок'
}

export default function SettingsModal({
	progress,
	state,
	save,
	close
}: SettingsModalProps) {
	const [draftProgress, setDraftProgress] = useState(progress)
	const [draftState, setDraftState] = useState(state)

	const updateProgress = (
		index: number,
		field: EditableProgressField,
		value: number
	) => {
		setDraftProgress(current =>
			current.map((item, itemIndex) =>
				itemIndex === index ? recalculateProgress(item, field, value) : item
			)
		)
	}

	return (
		<Dialog
			open
			onOpenChange={open => {
				if (!open) close()
			}}
		>
			<DialogContent className='max-h-[90vh] overflow-y-auto border-white/10 bg-[#151c24] p-6 sm:max-w-2xl'>
				<DialogHeader>
					<DialogTitle className='text-xl'>Налаштування</DialogTitle>

					<DialogDescription>
						Ціль = підхід × 5. Крок використовується лише для автопрогресії.
						Зміна цілі перераховує підхід, а зміна підходу перераховує ціль.
					</DialogDescription>
				</DialogHeader>

				<Tabs
					defaultValue='targets'
					className='mt-4'
				>
					<TabsList className='w-full bg-black/20'>
						<TabsTrigger
							value='targets'
							className='flex-1'
						>
							Цілі
						</TabsTrigger>

						<TabsTrigger
							value='app'
							className='flex-1'
						>
							Застосунок
						</TabsTrigger>
					</TabsList>

					<TabsContent
						value='targets'
						className='mt-4'
					>
						<div className='overflow-x-auto'>
							<table className='w-full text-left text-sm'>
								<thead className='text-xs uppercase tracking-wider text-slate-500'>
									<tr>
										<th className='pb-3'>Вправа</th>

										{editableFields.map(field => (
											<th
												key={field}
												className='pb-3'
											>
												{fieldLabels[field]}
											</th>
										))}
									</tr>
								</thead>

								<tbody>
									{draftProgress.map((item, index) => (
										<tr
											key={item.exercise_key}
											className='border-t border-white/5'
										>
											<td className='py-3 text-slate-200'>
												{exercises[item.exercise_key].name}
											</td>

											{editableFields.map(field => (
												<td key={field}>
													<Input
														type='number'
														min='1'
														step='1'
														value={item[field]}
														onChange={event =>
															updateProgress(
																index,
																field,
																Number(event.target.value)
															)
														}
														className='h-8 w-20 bg-black/20 px-2 tabular'
													/>
												</td>
											))}
										</tr>
									))}
								</tbody>
							</table>
						</div>

						<div className='mt-6 flex items-center justify-between rounded-xl bg-white/5 px-4 py-3 text-sm'>
							<span>
								<b className='block text-slate-200'>Автопрогресія</b>

								<span className='text-slate-500'>
									Підвищувати ціль після двох циклів.
								</span>
							</span>

							<Switch
								aria-label='Автопрогресія'
								checked={draftState.auto_progression}
								onCheckedChange={checked =>
									setDraftState({
										...draftState,
										auto_progression: checked
									})
								}
							/>
						</div>
					</TabsContent>

					<TabsContent
						value='app'
						className='mt-4'
					>
						<DownloadApp />
					</TabsContent>
				</Tabs>

				<DialogFooter className='mt-6 -mx-6 -mb-6 border-white/10 bg-black/10'>
					<Button
						variant='ghost'
						onClick={close}
					>
						Скасувати
					</Button>

					<Button
						onClick={() => void save(draftProgress, draftState)}
						className='bg-emerald-400 text-[#07110f] hover:bg-emerald-300'
					>
						Зберегти
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	)
}
