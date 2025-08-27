import { useColorScheme as useNativeColorScheme } from "react-native";
import type { ColorScheme } from "@/constants/Colors";

export function useColorScheme(): ColorScheme {
  const scheme = useNativeColorScheme();
  return (scheme ?? "light") as ColorScheme;
}
