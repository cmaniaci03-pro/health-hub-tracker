import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useApp } from "@/contexts/AppContext";
import { useColors } from "@/hooks/useColors";

const PRO_FEATURES = [
  { icon: "camera", label: "AI Camera Food Scanner", desc: "Snap a photo, get instant nutrition", color: "#4DA6FF" },
  { icon: "sparkles", label: "AI Text Food Analyzer", desc: "Describe any meal in plain English", color: "#FF6B35" },
  { icon: "trophy", label: "Personal Records Tracker", desc: "Track your all-time lifting PRs", color: "#FFB800" },
  { icon: "bar-chart", label: "Weekly Progress Charts", desc: "Calorie & running trends over time", color: "#00D68F" },
  { icon: "flash", label: "Advanced Workout Plans", desc: "Power 5×5, Hypertrophy & more", color: "#FF6B35" },
  { icon: "walk", label: "Full Running Tracker", desc: "Step counting, pace, weekly goals", color: "#00D68F" },
];

const PLANS = [
  { id: "monthly", label: "Monthly", price: "$4.99", sub: "per month", saving: null },
  { id: "annual", label: "Annual", price: "$29.99", sub: "per year", saving: "Save 50%" },
];

export default function PaywallScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { profile, updateProfile } = useApp();
  const [selected, setSelected] = useState<"monthly" | "annual">("annual");
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const isPro = profile.isPro;

  const handleUpgrade = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    // In production: trigger RevenueCat purchase flow here
    // For now, simulate activation
    updateProfile({ isPro: true });
  };

  const handleRestore = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // In production: RevenueCat.restorePurchases()
    updateProfile({ isPro: true });
  };

  if (isPro) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ScrollView contentContainerStyle={{ paddingTop: topPad + 16, paddingBottom: 100, alignItems: "center", gap: 20, paddingHorizontal: 24 }}>
          <View style={[styles.proBadge, { backgroundColor: "#FFB80022", borderColor: "#FFB80060" }]}>
            <Ionicons name="star" size={28} color="#FFB800" />
            <Text style={[styles.proBadgeText, { color: "#FFB800" }]}>FitLife Pro Active</Text>
          </View>
          <Text style={[styles.proActiveTitle, { color: colors.foreground }]}>You're all set! 🎉</Text>
          <Text style={[styles.proActiveDesc, { color: colors.mutedForeground }]}>All Pro features are unlocked. Enjoy unlimited AI food scanning, workout plans, and running tracking.</Text>
          <View style={{ width: "100%", gap: 10 }}>
            {PRO_FEATURES.map(f => (
              <View key={f.label} style={[styles.featureRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={[styles.featureIcon, { backgroundColor: f.color + "22" }]}>
                  <Ionicons name={f.icon as any} size={18} color={f.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.featureLabel, { color: colors.foreground }]}>{f.label}</Text>
                  <Text style={[styles.featureDesc, { color: colors.mutedForeground }]}>{f.desc}</Text>
                </View>
                <Ionicons name="checkmark-circle" size={20} color={colors.accent} />
              </View>
            ))}
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: topPad + 16, paddingBottom: 100 }}
      >
        {/* Hero */}
        <View style={styles.hero}>
          <View style={[styles.heroIcon, { backgroundColor: "#FFB80022" }]}>
            <Ionicons name="star" size={36} color="#FFB800" />
          </View>
          <Text style={[styles.heroTitle, { color: colors.foreground }]}>FitLife Pro</Text>
          <Text style={[styles.heroSubtitle, { color: colors.mutedForeground }]}>
            Unlock every feature and reach your goals faster
          </Text>
        </View>

        {/* Features List */}
        <View style={[styles.featuresCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {PRO_FEATURES.map((f, i) => (
            <View key={f.label} style={[
              styles.featureRow,
              { borderTopColor: colors.border },
              i === 0 && { borderTopWidth: 0 },
            ]}>
              <View style={[styles.featureIcon, { backgroundColor: f.color + "22" }]}>
                <Ionicons name={f.icon as any} size={18} color={f.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.featureLabel, { color: colors.foreground }]}>{f.label}</Text>
                <Text style={[styles.featureDesc, { color: colors.mutedForeground }]}>{f.desc}</Text>
              </View>
              <Ionicons name="lock-closed" size={14} color={colors.mutedForeground} />
            </View>
          ))}
        </View>

        {/* Plan Selector */}
        <View style={styles.plansRow}>
          {PLANS.map(plan => (
            <Pressable
              key={plan.id}
              style={[
                styles.planCard,
                { backgroundColor: colors.card, borderColor: selected === plan.id ? colors.primary : colors.border },
                selected === plan.id && { borderWidth: 2 },
              ]}
              onPress={() => { setSelected(plan.id as any); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
            >
              {plan.saving && (
                <View style={[styles.savingBadge, { backgroundColor: colors.accent }]}>
                  <Text style={styles.savingText}>{plan.saving}</Text>
                </View>
              )}
              {selected === plan.id && (
                <View style={[styles.selectedDot, { backgroundColor: colors.primary }]}>
                  <Ionicons name="checkmark" size={10} color="#fff" />
                </View>
              )}
              <Text style={[styles.planLabel, { color: colors.foreground }]}>{plan.label}</Text>
              <Text style={[styles.planPrice, { color: selected === plan.id ? colors.primary : colors.foreground }]}>{plan.price}</Text>
              <Text style={[styles.planSub, { color: colors.mutedForeground }]}>{plan.sub}</Text>
            </Pressable>
          ))}
        </View>

        {/* CTA */}
        <View style={styles.ctaWrap}>
          <Pressable style={[styles.ctaBtn, { backgroundColor: colors.primary }]} onPress={handleUpgrade}>
            <Ionicons name="star" size={18} color="#fff" />
            <Text style={styles.ctaBtnText}>
              Start Pro — {selected === "annual" ? "$29.99/yr" : "$4.99/mo"}
            </Text>
          </Pressable>
          <Text style={[styles.ctaNote, { color: colors.mutedForeground }]}>
            Cancel anytime. No hidden fees.
          </Text>
        </View>

        {/* Social proof */}
        <View style={[styles.proofCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.proofStars}>
            {Array.from({ length: 5 }).map((_, i) => <Ionicons key={i} name="star" size={14} color="#FFB800" />)}
          </View>
          <Text style={[styles.proofText, { color: colors.foreground }]}>
            "The AI food scanner saves me 10 minutes every day. Best fitness app I've used."
          </Text>
          <Text style={[styles.proofAuthor, { color: colors.mutedForeground }]}>— FitLife user</Text>
        </View>

        {/* Restore */}
        <Pressable style={styles.restoreBtn} onPress={handleRestore}>
          <Text style={[styles.restoreText, { color: colors.mutedForeground }]}>Restore purchases</Text>
        </Pressable>

        {/* App Store info */}
        <Text style={[styles.legal, { color: colors.mutedForeground }]}>
          Payment will be charged to your Apple ID. Subscription auto-renews unless cancelled at least 24 hours before the end of the current period. Manage in App Store Settings.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  hero: { alignItems: "center", gap: 10, paddingHorizontal: 24, marginBottom: 20 },
  heroIcon: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center" },
  heroTitle: { fontSize: 32, fontFamily: "Inter_700Bold" },
  heroSubtitle: { fontSize: 15, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 22 },
  featuresCard: { marginHorizontal: 16, borderRadius: 16, borderWidth: 1, overflow: "hidden", marginBottom: 20 },
  featureRow: { flexDirection: "row", alignItems: "center", gap: 14, padding: 14, borderTopWidth: 1 },
  featureIcon: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  featureLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  featureDesc: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  plansRow: { flexDirection: "row", gap: 12, paddingHorizontal: 16, marginBottom: 20 },
  planCard: { flex: 1, borderRadius: 16, padding: 16, borderWidth: 1.5, alignItems: "center", gap: 4, position: "relative" },
  savingBadge: { position: "absolute", top: -10, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20 },
  savingText: { color: "#fff", fontSize: 11, fontFamily: "Inter_700Bold" },
  selectedDot: { position: "absolute", top: 10, right: 10, width: 18, height: 18, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  planLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", marginTop: 10 },
  planPrice: { fontSize: 26, fontFamily: "Inter_700Bold" },
  planSub: { fontSize: 11, fontFamily: "Inter_400Regular" },
  ctaWrap: { paddingHorizontal: 16, gap: 8, marginBottom: 16 },
  ctaBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 17, borderRadius: 16 },
  ctaBtnText: { color: "#fff", fontSize: 17, fontFamily: "Inter_700Bold" },
  ctaNote: { textAlign: "center", fontSize: 12, fontFamily: "Inter_400Regular" },
  proofCard: { marginHorizontal: 16, borderRadius: 16, padding: 16, borderWidth: 1, gap: 8, marginBottom: 14 },
  proofStars: { flexDirection: "row", gap: 3 },
  proofText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20, fontStyle: "italic" },
  proofAuthor: { fontSize: 12, fontFamily: "Inter_400Regular" },
  restoreBtn: { alignItems: "center", paddingVertical: 12 },
  restoreText: { fontSize: 13, fontFamily: "Inter_400Regular", textDecorationLine: "underline" },
  legal: { fontSize: 10, fontFamily: "Inter_400Regular", textAlign: "center", paddingHorizontal: 24, lineHeight: 15, paddingBottom: 10 },
  // Pro active state
  proBadge: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 30, borderWidth: 1.5 },
  proBadgeText: { fontSize: 16, fontFamily: "Inter_700Bold" },
  proActiveTitle: { fontSize: 26, fontFamily: "Inter_700Bold" },
  proActiveDesc: { fontSize: 15, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 22 },
});
