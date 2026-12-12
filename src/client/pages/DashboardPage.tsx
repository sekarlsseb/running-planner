import { Card } from '@client/components/ui/Card'
import { useAuthSession } from '@client/lib/session'

export function DashboardPage() {
  const { data: session } = useAuthSession()
  const name = session?.user.name || session?.user.email

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold">Welcome, {name}</h1>
        <p className="mt-1 text-muted">This is your page. More is coming soon.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <h2 className="font-semibold">Running plans</h2>
          <p className="mt-2 text-sm text-muted">
            Create a plan based on the Norwegian singles method — coming soon.
          </p>
        </Card>
        <Card>
          <h2 className="font-semibold">Nutrition calculator</h2>
          <p className="mt-2 text-sm text-muted">
            Calculate sugar and salt for your long runs — coming soon.
          </p>
        </Card>
      </div>
    </div>
  )
}
