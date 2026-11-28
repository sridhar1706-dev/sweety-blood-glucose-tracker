import { Brand } from '../brand/Brand'

export function LoadingScreen() {
  return (
    <div className="grid min-h-screen place-items-center bg-canvas p-6">
      <div className="flex flex-col items-center gap-5">
        <Brand />
        <span className="size-7 animate-spin rounded-full border-2 border-forest-200 border-t-forest-800" aria-label="Loading" />
      </div>
    </div>
  )
}
