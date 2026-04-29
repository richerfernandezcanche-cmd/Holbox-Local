import React from "react";
import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { StatusBar } from "expo-status-bar";
import { LangProvider } from "../src/i18n";
import { AuthProvider } from "../src/auth";
import { ThemeProvider, useTheme } from "../src/theme";

function ThemedStack() {
  const { resolved, colors } = useTheme();
  return (
    <>
      <StatusBar style={resolved === "dark" ? "light" : "dark"} />
      <Stack
        // remount key forces fresh StyleSheet evaluation across the whole nav tree on theme change
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}
      />
    </>
  );
}

function Themed({ children }: { children: React.ReactNode }) {
  const { resolved } = useTheme();
  // Force entire subtree to remount when theme changes so legacy module-level styles re-evaluate
  return <React.Fragment key={resolved}>{children}</React.Fragment>;
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <LangProvider>
          <AuthProvider>
            <Themed>
              <ThemedStack />
            </Themed>
          </AuthProvider>
        </LangProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
