export function FullPageMessage({ children }: { children: React.ReactNode }) {
  return (
    <div role="status" className="py-16 text-center text-muted">
      {children}
    </div>
  )
}
