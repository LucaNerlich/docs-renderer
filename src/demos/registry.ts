/** Closed registry of interactive demos that Markdown may embed via `{{demo:Name}}`. */
export const DEMO_MODULES = {
  CounterDemo: './CounterDemo.tsx',
} as const

export type DemoName = keyof typeof DEMO_MODULES

export function isDemoName(name: string): name is DemoName {
  return Object.hasOwn(DEMO_MODULES, name)
}
