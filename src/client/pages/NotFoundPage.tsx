import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <div className="py-16 text-center">
      <h1 className="text-3xl font-bold">Page not found</h1>
      <p className="mt-2 text-muted">The page you are looking for doesn't exist.</p>
      <Link to="/" className="mt-6 inline-block text-primary underline">
        Back to the start page
      </Link>
    </div>
  )
}
