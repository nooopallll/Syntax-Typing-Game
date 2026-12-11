import { useEffect } from 'react'
import TitleBar from './components/TitleBar'
import ActivityBar from './components/ActivityBar'
import Sidebar from './components/Sidebar'
import EditorArea from './components/EditorArea'
import StatusBar from './components/StatusBar'
import ResultPanel from './components/ResultPanel'
import { useStore } from './store/editor'
import { useTypingEngine } from './hooks/useTypingEngine'

export default function App() {
  const loadSnippets = useStore((s) => s.loadSnippets)
  const status = useStore((s) => s.session.status)
  const activeTitle = useStore(
    (s) => s.snippets.find((snip) => snip.id === s.activeId)?.title ?? '',
  )

  useTypingEngine()

  useEffect(() => {
    void loadSnippets()
  }, [loadSnippets])

  return (
    <div className="grid h-screen grid-rows-[35px_minmax(0,1fr)_22px] overflow-hidden bg-editor">
      <TitleBar />
      <div className="grid min-h-0 grid-cols-[48px_minmax(0,1fr)] md:grid-cols-[48px_auto_minmax(0,1fr)]">
        <ActivityBar />
        <Sidebar />
        <EditorArea />
      </div>
      <StatusBar />
      <ResultPanel />
      <p role="status" aria-live="polite" className="visually-hidden">
        {status === 'FINISHED'
          ? `Selesai: ${activeTitle}`
          : status === 'TYPING'
            ? ''
            : `Siap: ${activeTitle}`}
      </p>
    </div>
  )
}
