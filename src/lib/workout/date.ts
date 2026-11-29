export function today(): string {
	return new Intl.DateTimeFormat('en-CA', {
		timeZone: 'Europe/Kyiv'
	}).format(new Date())
}

export function formatWorkoutDate(date: string): string {
	return new Intl.DateTimeFormat('uk-UA', {
		day: 'numeric',
		month: 'long',
		year: 'numeric',
		timeZone: 'Europe/Kyiv'
	}).format(new Date(`${date}T12:00:00`))
}
