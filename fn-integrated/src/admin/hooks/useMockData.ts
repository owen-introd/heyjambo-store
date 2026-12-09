// src/admin/hooks/useMockData.ts
// When USE_MOCK_DATA=true (or API call fails in dev), hooks fall back to seed data.
// In production this wrapper is transparent — the real hook result passes through.
// This lets every page work immediately before backend routes exist.

'use client'
import { useEffect, useState } from 'react'

const IS_MOCK = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true'

interface AsyncResult<T> {
  data: T | null
  loading: boolean
  error: string | null
  setData: React.Dispatch<React.SetStateAction<T | null>>
}

/**
 * Wraps a live hook result. If the live call is still loading or errored
 * AND mock mode is enabled, returns the seed data immediately instead.
 */
export function withMockFallback<T>(
  liveResult: AsyncResult<T>,
  mockData: T
): AsyncResult<T> {
  if (!IS_MOCK) return liveResult

  // In mock mode: if live data hasn't arrived, use mock immediately
  if (liveResult.loading || liveResult.error || liveResult.data === null) {
    return {
      data: mockData,
      loading: false,
      error: null,
      setData: liveResult.setData,
    }
  }

  return liveResult
}

/**
 * Hook that returns seed data directly when mock mode is on,
 * skipping the live call entirely. Use for pages still in development.
 */
export function useMockData<T>(mockData: T): AsyncResult<T> {
  const [data, setData] = useState<T | null>(mockData)
  return { data, loading: false, error: null, setData }
}

export { IS_MOCK }
