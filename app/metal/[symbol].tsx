import { Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import * as Haptics from "expo-haptics";
import { Platform } from "react-native";
import { useColorScheme } from "@/hooks/useColorScheme";
import { formatCurrency } from "@/app/utils/format";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import {
  fetchMetalDetail,
  type MetalPrice,
  type MetalSymbol,
} from "@/app/services/prices";

export default function MetalDetailScreen() {
  const params = useLocalSearchParams<{ symbol: MetalSymbol }>();
  const symbol = (params.symbol as MetalSymbol) ?? "gold";
  const colorScheme = useColorScheme();

  const [state, setState] = useState<{
    loading: boolean;
    error?: string;
    data?: MetalPrice;
  }>({ loading: true });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await fetchMetalDetail(symbol, "USD");
        if (cancelled) return;
        setState({ loading: false, data });
        try {
          if (Platform.OS !== "web") {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }
        } catch {}
      } catch (e: any) {
        if (cancelled) return;
        setState({ loading: false, error: e?.message ?? "Failed to load" });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [symbol]);

  if (state.loading) {
    return (
      <ThemedView style={styles.center}>
        <ActivityIndicator />
        <ThemedText>Loading {symbol}...</ThemedText>
      </ThemedView>
    );
  }

  if (state.error || !state.data) {
    return (
      <ThemedView style={styles.center}>
        <ThemedText type="title">{symbol.toUpperCase()}</ThemedText>
        <ThemedText>{state.error ?? "No data available"}</ThemedText>
      </ThemedView>
    );
  }

  const d = state.data;
  const surface = colorScheme === "dark" ? "#1f2937" : "#ffffff";
  const border = colorScheme === "dark" ? "#374151" : "#e2e8f0";

  return (
    <ThemedView style={styles.container}>
      <Stack.Screen options={{ title: `${symbol.toUpperCase()} Details` }} />
      <ThemedText type="title">{symbol.toUpperCase()} Price</ThemedText>
      <View
        style={[styles.card, { backgroundColor: surface, borderColor: border }]}
      >
        <ThemedText type="subtitle">
          {formatCurrency(d.pricePerOunce, "INR")} per oz
        </ThemedText>
        {d.karat24PricePerGram != null && (
          <ThemedText>
            24K: {formatCurrency(d.karat24PricePerGram, "INR")} per g
          </ThemedText>
        )}
        <ThemedText>
          As of: {new Date(d.timestampIso).toLocaleString()}
        </ThemedText>
      </View>

      <View
        style={[styles.card, { backgroundColor: surface, borderColor: border }]}
      >
        <ThemedText type="defaultSemiBold">Previous Session</ThemedText>
        <ThemedText>
          Open: {d.previousOpen != null ? d.previousOpen.toFixed(2) : "—"}
        </ThemedText>
        <ThemedText>
          Close: {d.previousClose != null ? d.previousClose.toFixed(2) : "—"}
        </ThemedText>
        <ThemedText>
          Market Open:{" "}
          {d.marketOpenIso ? new Date(d.marketOpenIso).toLocaleString() : "—"}
        </ThemedText>
        <ThemedText>
          Market Close:{" "}
          {d.marketCloseIso ? new Date(d.marketCloseIso).toLocaleString() : "—"}
        </ThemedText>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    gap: 12,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  card: {
    gap: 6,
    borderRadius: 12,
    padding: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#e2e8f0",
    backgroundColor: "#ffffff",
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
});
