import * as Haptics from "expo-haptics";
import { GestureResponderEvent, Pressable, PressableProps } from "react-native";

export function HapticTab(props: PressableProps) {
  return (
    <Pressable
      {...props}
      onPressIn={(ev) => {
        if (process.env.EXPO_OS === "ios") {
          // Add a soft haptic feedback when pressing down on the tabs.
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
        props.onPressIn?.(ev);
      }}
      onPress={(ev: GestureResponderEvent) => {
        // On web the tab bar button renders as a real <a href>; without this,
        // a plain click follows the href and does a full page reload instead
        // of client-side navigation.
        (ev.nativeEvent as unknown as Event)?.preventDefault?.();
        props.onPress?.(ev);
      }}
    />
  );
}
