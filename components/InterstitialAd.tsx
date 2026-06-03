/**
 * InterstitialAd — Full-screen ad shown at natural pause points.
 *
 * TO ACTIVATE REAL ADS (after EAS Build):
 * 1. Install: pnpm --filter @workspace/health-app add react-native-google-mobile-ads
 * 2. In your app entry point call: mobileAds().initialize()
 * 3. Replace this component with the real implementation (see comment below)
 * 4. Run: eas build --platform ios
 *
 * Real implementation (uncomment after installing):
 * ─────────────────────────────────────────────────
 * import { InterstitialAd as GADInterstitial, AdEventType, TestIds } from "react-native-google-mobile-ads";
 * const adUnitId = __DEV__ ? TestIds.INTERSTITIAL : "ca-app-pub-XXXXXXXXXXXXXXXX/XXXXXXXXXX";
 * const interstitial = GADInterstitial.createForAdRequest(adUnitId, { requestNonPersonalizedAdsOnly: true });
 *
 * export function useInterstitialAd() {
 *   const [loaded, setLoaded] = React.useState(false);
 *   React.useEffect(() => {
 *     const unsub1 = interstitial.addAdEventListener(AdEventType.LOADED, () => setLoaded(true));
 *     const unsub2 = interstitial.addAdEventListener(AdEventType.CLOSED, () => {
 *       setLoaded(false);
 *       interstitial.load();
 *     });
 *     interstitial.load();
 *     return () => { unsub1(); unsub2(); };
 *   }, []);
 *   return { showAd: () => { if (loaded) interstitial.show(); } };
 * }
 */

import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useColors } from "@/hooks/useColors";

interface Props {
  visible: boolean;
  onClose: () => void;
}

const COUNTDOWN_SECS = 5;

export function InterstitialAdModal({ visible, onClose }: Props) {
  const colors = useColors();
  const [countdown, setCountdown] = useState(COUNTDOWN_SECS);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.92)).current;

  useEffect(() => {
    if (visible) {
      setCountdown(COUNTDOWN_SECS);
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 220, useNativeDriver: true }),
        Animated.spring(scaleAnim, { toValue: 1, friction: 8, useNativeDriver: true }),
      ]).start();
    } else {
      fadeAnim.setValue(0);
      scaleAnim.setValue(0.92);
    }
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [visible, countdown]);

  const handleClose = useCallback(() => {
    Animated.timing(fadeAnim, { toValue: 0, duration: 160, useNativeDriver: true }).start(onClose);
  }, [onClose]);

  if (!visible) return null;

  return (
    <Modal transparent animationType="none" visible={visible} onRequestClose={countdown === 0 ? handleClose : undefined}>
      <View style={styles.overlay}>
        <Animated.View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
          {/* Skip button */}
          <View style={styles.topRow}>
            <View style={[styles.adPill, { borderColor: colors.border }]}>
              <Text style={[styles.adPillText, { color: colors.mutedForeground }]}>Ad</Text>
            </View>
            <Pressable
              style={[styles.skipBtn, { backgroundColor: countdown === 0 ? colors.primary : colors.secondary }]}
              onPress={countdown === 0 ? handleClose : undefined}
              disabled={countdown > 0}
            >
              {countdown > 0 ? (
                <Text style={[styles.skipText, { color: colors.mutedForeground }]}>{countdown}</Text>
              ) : (
                <Ionicons name="close" size={16} color="#fff" />
              )}
            </Pressable>
          </View>

          {/* Ad content placeholder */}
          <View style={styles.body}>
            <View style={[styles.imagePlaceholder, { backgroundColor: colors.secondary }]}>
              <Ionicons name="image-outline" size={48} color={colors.mutedForeground} />
              <Text style={[styles.placeholderLabel, { color: colors.mutedForeground }]}>
                AdMob Interstitial
              </Text>
              <Text style={[styles.placeholderSub, { color: colors.border }]}>
                Full-screen ad appears here after EAS Build
              </Text>
            </View>

            <View style={styles.ctaRow}>
              <View style={[styles.ctaBox, { backgroundColor: colors.secondary }]}>
                <Text style={[styles.ctaTitle, { color: colors.foreground }]}>Sponsored App</Text>
                <Text style={[styles.ctaSub, { color: colors.mutedForeground }]}>Tap to learn more</Text>
              </View>
              <Pressable style={[styles.installBtn, { backgroundColor: colors.primary }]}>
                <Text style={styles.installText}>Install</Text>
              </Pressable>
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

/** Hook to manage interstitial show/hide — plug this into any screen */
export function useInterstitialAd() {
  const [visible, setVisible] = useState(false);
  const pendingCallback = useRef<(() => void) | null>(null);

  const showAd = useCallback((onClosed?: () => void) => {
    if (!__DEV__ && Platform.OS !== "web") {
      // In production native, the real AdMob SDK fires here
      onClosed?.();
      return;
    }
    pendingCallback.current = onClosed ?? null;
    setVisible(true);
  }, []);

  const handleClose = useCallback(() => {
    setVisible(false);
    pendingCallback.current?.();
    pendingCallback.current = null;
  }, []);

  return { visible, showAd, handleClose };
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.82)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  card: {
    width: "100%",
    maxWidth: 380,
    borderRadius: 18,
    borderWidth: 1,
    overflow: "hidden",
    paddingBottom: 20,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 10,
  },
  adPill: {
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  adPillText: { fontSize: 10, fontFamily: "Inter_400Regular" },
  skipBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  skipText: { fontSize: 14, fontFamily: "Inter_700Bold" },
  body: { paddingHorizontal: 16, gap: 14 },
  imagePlaceholder: {
    height: 220,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  placeholderLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  placeholderSub: { fontSize: 11, fontFamily: "Inter_400Regular", textAlign: "center", paddingHorizontal: 20 },
  ctaRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  ctaBox: { flex: 1, borderRadius: 10, padding: 12 },
  ctaTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  ctaSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  installBtn: { borderRadius: 10, paddingHorizontal: 18, paddingVertical: 10 },
  installText: { color: "#fff", fontSize: 14, fontFamily: "Inter_700Bold" },
});
