import type { CheckinModule } from './types'

const registry = new Map<string, CheckinModule>()

export function registerModule(module: CheckinModule): void {
  registry.set(module.type, module)
}

export function getModule(type: string): CheckinModule | undefined {
  return registry.get(type)
}

export function listModules(): CheckinModule[] {
  return [...registry.values()]
}
