import React from 'react';
import { Pressable, Text } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { palette, styles } from './styles';

const icons = {
  search: 'm21 21-4.34-4.34',
  filters: 'M10 5H3 M12 19H3 M14 3v4 M16 17v4 M21 12h-9 M21 19h-5 M21 5h-7 M8 10v4 M8 12H3',
  sort: 'm21 16-4 4-4-4 M17 20V4 m-14 4 4-4 4 4 M7 4v16',
  close: 'M18 6 6 18 M6 6l12 12',
  check: 'm5 12 4 4L19 6',
};

export function Icon({ name, size = 20 }) {
  return (
    <Svg accessible={false} width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke={palette.deepDark} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      {name === 'search' && <Circle cx={11} cy={11} r={8} />}
      <Path d={icons[name]} />
    </Svg>
  );
}

export function Button({ label, onPress, outline = false, disabled = false, style, testID, accessibilityLabel }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityState={{ disabled }}
      testID={testID} accessibilityLabel={accessibilityLabel} style={[styles.button, outline ? styles.outlineButton : styles.primaryButton, disabled && styles.disabledButton, style]}>
      <Text style={outline ? styles.outlineLabel : styles.primaryLabel}>{label}</Text>
    </Pressable>
  );
}
