import React, { createContext, useContext } from 'react';
import { darkTheme } from '../theme/theme';

const ThemeContext = createContext({
  theme: darkTheme,
  isDark: true,
  toggleTheme: () => {},
  setThemeMode: () => {},
});

export function ThemeProvider({ children }) {
  const noop = () => {};

  return (
    <ThemeContext.Provider
      value={{
        theme: darkTheme,
        isDark: true,
        toggleTheme: noop,
        setThemeMode: noop,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return { theme: darkTheme, isDark: true, toggleTheme: () => {}, setThemeMode: () => {} };
  }
  return ctx;
}

export default ThemeContext;
