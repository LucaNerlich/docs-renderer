import type { ComponentType } from 'react'
import { DEMO_NAMES, type DemoName, isDemoName } from './names'

export { DEMO_NAMES, isDemoName }
export type { DemoName }

type DemoComponent = ComponentType

export const demoLoaders: Record<DemoName, () => Promise<DemoComponent>> = {
  CounterDemo: () => import('./CounterDemo').then((mod) => mod.default),
}
