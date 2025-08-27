import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Platform } from "react-native";
import { useRouter } from "expo-router";
import { IconSymbol } from "@/components/ui/IconSymbol";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import {
  fetchMetalPrices,
  type MetalPrice,
  type MetalSymbol,
} from "@/app/services/prices";
import { useColorScheme } from "@/hooks/useColorScheme";
import { Colors } from "@/constants/Colors";
import { isLivePricingEnabled } from "@/app/services/prices";
import { formatCurrency, formatTime } from "@/app/utils/format";

type TileState = {
  loading: boolean;
  error?: string;
  data?: MetalPrice;
};

const METALS: { key: MetalSymbol; label: string; icon: string }[] = [
  { key: "gold", label: "Gold", icon: "seal.fill" },
  { key: "silver", label: "Silver", icon: "circle.lefthalf.fill" },
  { key: "platinum", label: "Platinum", icon: "diamond.fill" },
  { key: "palladium", label: "Palladium", icon: "hexagon.fill" },
];

export default function HomeScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const { width } = useWindowDimensions();
  const isSmall = width < 420;
  const numCols = isSmall ? 1 : 2;
  const [tiles, setTiles] = useState<Record<MetalSymbol, TileState>>({
    gold: { loading: true },
    silver: { loading: true },
    platinum: { loading: true },
    palladium: { loading: true },
  });

  const currency = "INR";

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const list = await fetchMetalPrices(
          Object.keys(tiles) as MetalSymbol[],
          currency
        );
        if (cancelled) return;
        setTiles((prev) => {
          const next = { ...prev } as Record<MetalSymbol, TileState>;
          for (const item of list) {
            next[item.symbol] = { loading: false, data: item };
          }
          return next;
        });
      } catch (e: any) {
        if (cancelled) return;
        setTiles((prev) => {
          const next = { ...prev } as Record<MetalSymbol, TileState>;
          (Object.keys(next) as MetalSymbol[]).forEach((k) => {
            next[k] = { loading: false, error: e?.message ?? "Failed to load" };
          });
          return next;
        });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const data = useMemo(() => METALS, []);

  const surface = colorScheme === "dark" ? "#1f2937" : "#ffffff";
  const border = colorScheme === "dark" ? "#374151" : "#e2e8f0";
  const badgeBg = colorScheme === "dark" ? "#083344" : "#e6f3f8";
  const chipBg = colorScheme === "dark" ? "#111827" : "#f1f5f9";
  const timeChipBg = colorScheme === "dark" ? "#052e16" : "#f7fee7";
  const accent = Colors[colorScheme].tint;

  return (
    <ThemedView style={styles.container}>
      <View style={styles.header}>
        <ThemedText type="title">Live Metal Prices</ThemedText>
        <ThemedText type="default">24K per gram and spot per ounce</ThemedText>
        <ThemedText type="default">
          Source: {isLivePricingEnabled() ? "GoldAPI.io" : "Mock (no API key)"}
        </ThemedText>
      </View>
      <FlatList
        key={`cols-${numCols}`}
        data={data}
        numColumns={numCols}
        columnWrapperStyle={numCols > 1 ? styles.row : undefined}
        contentContainerStyle={styles.listContent}
        keyExtractor={(item) => item.key}
        renderItem={({ item }) => {
          const tile = tiles[item.key];
          return (
            <Pressable
              style={({ pressed, hovered }) => [
                styles.tile,
                { backgroundColor: surface, borderColor: border },
                pressed && styles.tilePressed,
                hovered && styles.tileHovered,
              ]}
              onPress={() => {
                try {
                  if (Platform.OS !== "web") {
                    Haptics.selectionAsync();
                  }
                } catch {}
                const query = tile?.data
                  ? {
                      symbol: item.key,
                      price: String(tile.data.pricePerOunce),
                      currency: tile.data.currency,
                    }
                  : { symbol: item.key };
                router.push({
                  pathname: "/metal/[symbol]",
                  params: query as any,
                });
              }}
            >
              <View style={styles.tileHeader}>
                <View style={[styles.badge, { backgroundColor: badgeBg }]}>
                  <IconSymbol size={16} name={item.icon} color={accent} />
                  <ThemedText type="defaultSemiBold">{item.label}</ThemedText>
                </View>
              </View>
              <View style={styles.tileBody}>
                {tile?.loading ? (
                  <ActivityIndicator />
                ) : tile?.error ? (
                  <ThemedText type="default">{tile.error}</ThemedText>
                ) : tile?.data ? (
                  <>
                    <ThemedText type="subtitle" style={styles.price}>
                      {formatCurrency(tile.data.pricePerOunce, currency)} /oz
                    </ThemedText>
                    <View style={styles.chipsRow}>
                      <View style={[styles.chip, { backgroundColor: chipBg }]}>
                        <ThemedText type="default">
                          24K{" "}
                          {formatCurrency(
                            tile.data.karat24PricePerGram ?? 0,
                            currency
                          )}{" "}
                          /g
                        </ThemedText>
                      </View>
                      <View
                        style={[styles.chip, { backgroundColor: timeChipBg }]}
                      >
                        <ThemedText type="default">
                          {formatTime(tile.data.timestampIso)}
                        </ThemedText>
                      </View>
                    </View>
                  </>
                ) : (
                  <ThemedText type="default">No data</ThemedText>
                )}
              </View>
            </Pressable>
          );
        }}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 12,
    paddingTop: 16,
    gap: 12,
  },
  header: {
    gap: 4,
    paddingHorizontal: 4,
  },
  listContent: {
    paddingBottom: 24,
  },
  row: {
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 12,
  },
  tile: {
    flex: 1,
    minHeight: 140,
    borderRadius: 12,
    padding: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#e2e8f0",
    backgroundColor: "#ffffff",
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  tilePressed: {
    opacity: 0.8,
  },
  tileHovered: {
    transform: [{ translateY: -4 }],
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  tileHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  tileBody: {
    gap: 6,
  },
  price: {
    marginBottom: 6,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#e6f3f8",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    alignSelf: "flex-start",
  },
  chipsRow: {
    flexDirection: "row",
    gap: 8,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "#f1f5f9",
  },
  timeChip: {
    backgroundColor: "#f7fee7",
  },
});
