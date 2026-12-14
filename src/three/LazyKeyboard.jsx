import { lazy, Suspense } from 'react'

const KeyboardScene = lazy(() => import('./KeyboardScene'))

export default function LazyKeyboard(props) {
  return <Suspense fallback={null}><KeyboardScene {...props}/></Suspense>
}
