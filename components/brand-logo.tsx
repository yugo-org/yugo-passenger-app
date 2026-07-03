import { Image, ImageStyle, StyleProp } from "react-native";

/** Yugo wordmark (644×276 source, density variants bundled). */
export function BrandLogo({ width = 120, style }: { width?: number; style?: StyleProp<ImageStyle> }) {
  return (
    <Image
      source={require("@/assets/images/brand/logo.png")}
      style={[{ width, height: width * (276 / 644) }, style]}
      resizeMode="contain"
      accessibilityLabel="Yugo"
    />
  );
}
