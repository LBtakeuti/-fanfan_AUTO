'use client'

import { createContext, useContext, useState, ReactNode } from 'react'

type CollectionResult = {
  success: boolean
  summary?: {
    totalUrlsChecked: number
    totalNewsFound: number
    newNewsCount: number
    tourNewsCount: number
    notificationsSent: number
    errors: number
  }
  error?: string
}

type CollectionContextType = {
  isCollecting: boolean
  result: CollectionResult | null
  showModal: boolean
  startCollection: () => Promise<void>
  closeModal: () => void
}

const CollectionContext = createContext<CollectionContextType | undefined>(undefined)

export function CollectionProvider({ children }: { children: ReactNode }) {
  const [isCollecting, setIsCollecting] = useState(false)
  const [result, setResult] = useState<CollectionResult | null>(null)
  const [showModal, setShowModal] = useState(false)

  const startCollection = async () => {
    if (isCollecting) return

    setIsCollecting(true)
    setResult(null)
    setShowModal(false)

    try {
      const response = await fetch('/api/admin/collect', {
        method: 'POST',
      })
      const data = await response.json()
      setResult(data)
      setShowModal(true)
    } catch (error) {
      setResult({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      })
      setShowModal(true)
    } finally {
      setIsCollecting(false)
    }
  }

  const closeModal = () => {
    setShowModal(false)
  }

  return (
    <CollectionContext.Provider
      value={{ isCollecting, result, showModal, startCollection, closeModal }}
    >
      {children}
    </CollectionContext.Provider>
  )
}

export function useCollection() {
  const context = useContext(CollectionContext)
  if (context === undefined) {
    throw new Error('useCollection must be used within a CollectionProvider')
  }
  return context
}
