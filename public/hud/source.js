import { render } from './render.js'

// The same renderer runs in both preview monitors and in OBS.
if (window.parent !== window && location.pathname === '/hud/index.html') {
  addEventListener('message', (e) => {
    if (
      e.origin === location.origin &&
      e.source === parent &&
      e.data?.type === 'frame'
    )
      render(e.data.frame)
  })
} else {
  const token = location.hash.slice(1)
  let retry = 500
  function connect() {
    const url = new URL('/api/v1/broadcast/live', location.origin)
    url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
    const socket = new WebSocket(url)
    let stale
    function watchdog() {
      clearTimeout(stale)
      stale = setTimeout(() => {
        render(null)
        socket.close()
      }, 6500)
    }
    watchdog()
    socket.onopen = () => socket.send(token)
    socket.onmessage = (e) => {
      watchdog()
      retry = 500
      render(JSON.parse(e.data))
    }
    socket.onclose = () => {
      clearTimeout(stale)
      render(null)
      setTimeout(connect, retry)
      retry = Math.min(8000, retry * 2)
    }
  }
  if (token) connect()
}
