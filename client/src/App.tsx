import { useEffect, useState } from 'react'

type ApiStatus = 'checking' | 'ok' | 'unreachable'

function App() {
  const [apiStatus, setApiStatus] = useState<ApiStatus>('checking')

  useEffect(() => {
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : Promise.reject(res)))
      .then((data: { status: string }) =>
        setApiStatus(data.status === 'ok' ? 'ok' : 'unreachable'),
      )
      .catch(() => setApiStatus('unreachable'))
  }, [])

  return (
    <main>
      <h1>Ticket System</h1>
      <p>
        API status: <strong>{apiStatus}</strong>
      </p>
    </main>
  )
}

export default App
