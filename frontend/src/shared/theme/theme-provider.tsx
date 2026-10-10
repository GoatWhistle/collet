import {
  createContext,
  type ReactNode,
  useCallback,
  useLayoutEffect,
  useMemo,
  useState,
} from "react"
import { useMediaQuery } from "@/shared/hooks"
import {
  applyTheme,
  DARK_QUERY,
  readThemeChoice,
  resolveTheme,
  storeThemeChoice,
  type Theme,
  type ThemeChoice,
} from "./theme"

export interface ThemeState {
  readonly choice: ThemeChoice
  readonly theme: Theme
  readonly setChoice: (choice: ThemeChoice) => void
}

export const ThemeContext = createContext<ThemeState | null>(null)

export interface ThemeProviderProps {
  readonly children: ReactNode
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const [choice, setChoiceState] = useState<ThemeChoice>(readThemeChoice)
  const systemDark = useMediaQuery(DARK_QUERY)
  const theme = resolveTheme(choice, systemDark)

  useLayoutEffect(() => {
    applyTheme(theme)
  }, [theme])

  const setChoice = useCallback((next: ThemeChoice) => {
    storeThemeChoice(next)
    setChoiceState(next)
  }, [])

  const value = useMemo(() => ({ choice, theme, setChoice }), [choice, theme, setChoice])
  return <ThemeContext value={value}>{children}</ThemeContext>
}
