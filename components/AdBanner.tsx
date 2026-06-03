/**
 * AdBanner — Google AdMob banner placeholder.
 *
 * TO ACTIVATE REAL ADS (after EAS Build):
 * 1. Install: pnpm --filter @workspace/health-app add react-native-google-mobile-ads
 * 2. Add to app.json plugins: ["react-native-google-mobile-ads", { "androidAppId": "...", "iosAppId": "..." }]
 * 3. Replace this file's implementation with the real BannerAd component (see comment below)
 * 4. Run: eas build --platform ios
 *
 * Real implementation (uncomment after installing):
 * ─────────────────────────────────────────────────
 * import { BannerAd, BannerAdSize, TestIds } from "react-native-google-mobile-ads";
 * const adUnitId = __DEV__ ? TestIds.ADAPTIVE_BANNER : "ca-app-pub-XXXXXXXXXXXXXXXX/XXXXXXXXXX";
 * export function AdBanner() {
 *   return <BannerAd unitId={adUnitId} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER} />;
 * }
 */

import React from "react";
import { Platform, StyleSheet, Text, View } from "react-native";

import { useColors } from "@/hooks/useColors";

interface AdBannerProps {
  variant?: "banner" | "rectangle";
}

export function AdBanner({ variant = "banner" }: AdBannerProps) {
  const colors = useColors();

  if (Platform.OS !== "web" && !__DEV__) {
    // In production native builds this placeholder will be replaced by real AdMob
    return null;
  }

  const isRect = variant === "rectangle";

  return (
    <View style={[
      styles.container,
      isRect ? styles.rectangle : styles.banner,
      { backgroundColor: colors.secondary, borderColor: colors.border },
    ]}>
      <View style={styles.adLabel}>
        <Text style={[styles.adLabelText, { color: colors.mutedForeground }]}>Ad</Text>
      </View>
      <View style={styles.inner}>
        <Text style={[styles.adText, { color: colors.mutedForeground }]}>
          {isRect ? "Your Ad Here\n(AdMob Rectangle)" : "Advertisement — AdMob Banner"}
        </Text>
        <Text style={[styles.adSub, { color: colors.border }]}>
          Real ads appear after EAS Build
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderRadius: 8,
    overflow: "hidden",
    marginHorizontal: 16,
    marginVertical: 8,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  banner: { height: 50 },
  rectangle: { height: 250 },
  adLabel: {
    position: "absolute",
    top: 3,
    left: 5,
    borderWidth: 1,
    borderColor: "#888",
    borderRadius: 2,
    paddingHorizontal: 3,
    paddingVertical: 0,
  },
  adLabelText: { fontSize: 8, fontFamily: "Inter_400Regular" },
  inner: { alignItems: "center", gap: 3 },
  adText: { fontSize: 12, fontFamily: "Inter_400Regular", textAlign: "center" },
  adSub: { fontSize: 9, fontFamily: "Inter_400Regular" },
});
