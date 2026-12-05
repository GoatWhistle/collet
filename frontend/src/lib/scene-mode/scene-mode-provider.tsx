"use client"

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react"
import { hasWebGL2, weakDevice } from "./device"

export type SceneMode = "3d" | "flat"

const STORAGE_KEY = "scene"

interface SceneModeValue {
  readonly mode: SceneMode | null
  readonly flat: boolean | null
  readonly setMode: (mode: SceneMode) => void
}

const SceneModeContext = createContext<SceneModeValue | null>(null)

function storedMode(): SceneMode | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY)
    return value === "3d" || value === "flat" ? value : null
  } catch {
    return null
  }
}

function initialMode(): SceneMode {
  return storedMode() ?? (weakDevice() || !hasWebGL2() ? "flat" : "3d")
}

export function SceneModeProvider({ children }: { readonly children: ReactNode }) {
  const [mode, setState] = useState<SceneMode | null>(null)

  useEffect(() => setState(initialMode()), [])

  const setMode = useCallback((next: SceneMode) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      setState(next)
      return
    }
    setState(next)
  }, [])

  const value = useMemo(
    () => ({ mode, flat: mode === null ? null : mode === "flat" || !hasWebGL2(), setMode }),
    [mode, setMode],
  )
  return <SceneModeContext.Provider value={value}>{children}</SceneModeContext.Provider>
}

export function useSceneMode(): SceneModeValue {
  const value = useContext(SceneModeContext)
  if (value === null) throw new Error("useSceneMode needs SceneModeProvider")
  return value
}
