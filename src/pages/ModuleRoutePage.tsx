import { useParams } from 'react-router-dom'
import { getModule } from '../modules/registry'
import ModulePlaceholderPage from './ModulePlaceholderPage'

export default function ModuleRoutePage() {
  const { type } = useParams()
  const module = type ? getModule(type) : undefined

  if (module?.Page) {
    const Page = module.Page
    return <Page />
  }

  return <ModulePlaceholderPage />
}
