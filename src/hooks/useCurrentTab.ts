import { useState, useEffect } from 'react'

interface TabInfo {
  id: number | undefined
  title: string
  url: string
  favIconUrl: string
}

export function useCurrentTab() {
  const [tab, setTab] = useState<TabInfo>({
    id: undefined,
    title: '',
    url: '',
    favIconUrl: '',
  })

  useEffect(() => {
    chrome.tabs.query({ active: true, currentWindow: true }).then((tabs) => {
      const current = tabs[0]
      if (current) {
        setTab({
          id: current.id,
          title: current.title ?? '',
          url: current.url ?? '',
          favIconUrl: current.favIconUrl ?? '',
        })
      }
    })
  }, [])

  return tab
}
