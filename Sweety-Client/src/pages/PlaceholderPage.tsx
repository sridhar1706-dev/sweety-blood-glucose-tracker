import { Card } from '../components/ui/Card'

export function PlaceholderPage({ title, description }: { title: string; description: string }) {
  return <div><p className="text-sm font-bold text-forest-700">Sweety</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-950">{title}</h1><Card className="mt-8 p-8"><p className="text-slate-600">{description}</p></Card></div>
}
