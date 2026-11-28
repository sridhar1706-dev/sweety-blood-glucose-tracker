import { format, parseISO } from 'date-fns'

export const todayIso = () => format(new Date(), 'yyyy-MM-dd')
export const formatDate = (date: string) => format(parseISO(date), 'MMM d, yyyy')
export const formatLongDate = (date = new Date()) => format(date, 'EEEE, MMMM d, yyyy')
