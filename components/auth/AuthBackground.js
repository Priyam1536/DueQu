import React from "react";
import { View, StyleSheet, Dimensions } from "react-native";
import { StatusBar } from "expo-status-bar";
import Svg, {
  Defs,
  LinearGradient as SvgLinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";
import { authTokens } from "../../theme/authTokens";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

export default function AuthBackground({ id = "auth", children, style }) {
  const baseId = `${id}Base`;
  const topRightId = `${id}TopRight`;
  const topLeftId = `${id}TopLeft`;
  const bottomLeftId = `${id}BottomLeft`;
  const bottomRightId = `${id}BottomRight`;

  return (
    <View style={[styles.container, style]}>
      {/* High-contrast dark status bar icons for Android and iOS */}
      <StatusBar style="dark" backgroundColor="transparent" translucent />

      {/* Faithful SVG Background implementation ported directly from Figma export */}
      <Svg
        pointerEvents="none"
        width="100%"
        height="100%"
        style={StyleSheet.absoluteFill}
        viewBox="0 0 390 844"
        preserveAspectRatio="xMidYMid slice"
      >
        <Defs>
          {/* Base Light Surface Gradient */}
          <SvgLinearGradient id={baseId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#eef5fa" />
            <Stop offset="0.46" stopColor="#ffffff" />
            <Stop offset="0.7" stopColor="#fffbff" />
            <Stop offset="1" stopColor="#f4f8f7" />
          </SvgLinearGradient>

          {/* Upper Deep Slate Teal Treatment extending to subtitle region */}
          <RadialGradient id={topRightId} cx="88%" cy="13%" rx="36%" ry="31%">
            <Stop offset="0" stopColor="#183b43" stopOpacity={0.16} />
            <Stop offset="1" stopColor="#183b43" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id={topLeftId} cx="23%" cy="6%" rx="34%" ry="29%">
            <Stop offset="0" stopColor="#234d57" stopOpacity={0.18} />
            <Stop offset="1" stopColor="#234d57" stopOpacity={0} />
          </RadialGradient>

          {/* Dual-Tone Shape 1 (Bottom Left): Soft Pastel Pink */}
          <RadialGradient id={bottomLeftId} cx="28%" cy="89%" rx="46%" ry="35%">
            <Stop offset="0" stopColor="#f59aef" stopOpacity={0.42} />
            <Stop offset="1" stopColor="#f59aef" stopOpacity={0} />
          </RadialGradient>

          {/* Dual-Tone Shape 2 (Bottom Right): Deep Slate Teal instead of blue (Visually separated) */}
          <RadialGradient id={bottomRightId} cx="84%" cy="98%" rx="38%" ry="27%">
            <Stop offset="0" stopColor="#183b43" stopOpacity={0.42} />
            <Stop offset="1" stopColor="#183b43" stopOpacity={0} />
          </RadialGradient>
        </Defs>

        {/* Individual Gradient Rectangles preserving separate shapes and visual separation */}
        <Rect width="100%" height="100%" fill={`url(#${baseId})`} />
        <Rect width="100%" height="100%" fill={`url(#${topRightId})`} />
        <Rect width="100%" height="100%" fill={`url(#${topLeftId})`} />
        <Rect width="100%" height="100%" fill={`url(#${bottomLeftId})`} />
        <Rect width="100%" height="100%" fill={`url(#${bottomRightId})`} />
      </Svg>

      {/* Foreground Interactive Content */}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: authTokens.colors.canvasBase,
  },
});
