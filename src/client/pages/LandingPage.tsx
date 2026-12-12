import { Link, useSearchParams } from 'react-router'
import { Card } from '@client/components/ui/Card'
import { useAuthSession } from '@client/lib/session'

const features = [
  {
    title: 'Plans built on proven methods',
    body: 'Start with the Norwegian singles method — controlled sub-threshold intervals and plenty of easy running. More methods are on the way.',
  },
  {
    title: 'From beginner to elite',
    body: 'Choose one of four levels and get a plan that matches your experience and weekly volume.',
  },
  {
    title: 'Fuel your long runs',
    body: 'Work out how much sugar and salt you need to bring for your long runs.',
  },
]

export function LandingPage() {
  const { data: session } = useAuthSession()
  const [params] = useSearchParams()
  return (
    <div className="flex flex-col gap-12">
      {params.get('deleted') === '1' && !session && (
        <p role="status" className="rounded-theme bg-surface-muted p-3 text-center text-sm">
          Your account has been deleted.
        </p>
      )}
      <section className="flex flex-col items-center gap-6 py-10 text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Train smarter. <span className="text-primary">Run further.</span>
        </h1>
        <p className="max-w-2xl text-lg text-muted">
          Running Planner creates structured training plans and helps you plan the fuelling for your
          long runs.
        </p>
        <Link
          to={session ? '/app' : '/sign-in'}
          className="rounded-theme bg-primary px-6 py-3 font-semibold text-on-primary hover:bg-primary-hover"
        >
          {session ? 'Go to my page' : 'Get started'}
        </Link>
      </section>
      <section aria-label="Features" className="grid gap-4 sm:grid-cols-3">
        {features.map((f) => (
          <Card key={f.title}>
            <h2 className="font-semibold">{f.title}</h2>
            <p className="mt-2 text-sm text-muted">{f.body}</p>
          </Card>
        ))}
      </section>
    </div>
  )
}
