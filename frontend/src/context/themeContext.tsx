import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { MantineProvider } from "@mantine/core";
import { lightTheme, darkTheme } from "../theme";

interface ThemeContextValue {
  dark: boolean;
  toggleDark: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  dark: false,
  toggleDark: () => {},
});

export const useThemeContext = () => useContext(ThemeContext);

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [dark, setDark] = useState(
    () => localStorage.getItem("lexic-dark") === "true",
  );

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("lexic-dark", String(dark));
  }, [dark]);

  const toggleDark = useCallback(() => setDark((d) => !d), []);

  return (
    <ThemeContext.Provider value={{ dark, toggleDark }}>
      <MantineProvider
        theme={dark ? darkTheme : lightTheme}
        forceColorScheme={dark ? "dark" : "light"}
      >
        {children}
      </MantineProvider>
    </ThemeContext.Provider>
  );
};
