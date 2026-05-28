export default function HomePage() {
  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--color-void)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: 'var(--font-sans)',
      gap: 'var(--space-4)'
    }}>
      <p style={{
        fontFamily: 'var(--font-mono)',
        fontSize: '11px',
        color: 'var(--color-text-muted)',
        letterSpacing: '0.2em'
      }}>
        TYPEBATTLE
      </p>
      <h1 style={{
        fontSize: '48px',
        fontWeight: '700',
        color: 'var(--color-text-primary)',
        letterSpacing: '-0.02em'
      }}>
        Phase 2 begins here.
      </h1>
      <p style={{
        fontSize: '16px',
        color: 'var(--color-text-muted)',
        maxWidth: '400px',
        textAlign: 'center',
        lineHeight: '1.6'
      }}>
        Foundation complete. The 3D keyboard system 
        is next.
      </p>
      <div style={{
        width: '1px',
        height: '48px',
        background: 'linear-gradient(to bottom, var(--color-accent), transparent)',
        marginTop: 'var(--space-4)'
      }} />
    </div>
  )
}
