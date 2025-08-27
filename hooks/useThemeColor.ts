import { Colors, type ColorScheme } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";

type ThemeProps = {
  light?: string;
  dark?: string;
};

export function useThemeColor(
  props: ThemeProps,
  colorName: keyof (typeof Colors)["light"]
) {
  const theme: ColorScheme = useColorScheme();
  const colorFromProps = props[theme];
  if (colorFromProps) return colorFromProps;
  return Colors[theme][colorName];
}
