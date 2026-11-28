import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'
import { SLOT_SHORT_LABELS, TIME_SLOTS } from '../../config/readings'
import type { Reading } from '../../types/api'

export function GlucoseChart({ readings }: { readings: Reading[] }) {
  const data = TIME_SLOTS.map((slot) => ({ slot: SLOT_SHORT_LABELS[slot], value: readings.find((reading) => reading.time_slot === slot)?.glucose_value ?? null }))
  return <div className="h-72 w-full" aria-label="Daily glucose chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={data} margin={{ top: 12, right: 12, left: -20, bottom: 0 }}><CartesianGrid stroke="#e8efeb" vertical={false} /><XAxis dataKey="slot" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} /><YAxis domain={[40, 'auto']} axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} /><Tooltip contentStyle={{ borderRadius: 14, border: '1px solid #d9eee2' }} formatter={(value) => [`${value} mg/dL`, 'Glucose']} /><Line type="monotone" dataKey="value" stroke="#1b583c" strokeWidth={3} connectNulls={false} dot={{ r: 5, fill: '#fff', strokeWidth: 3 }} activeDot={{ r: 7 }} /></LineChart></ResponsiveContainer></div>
}
