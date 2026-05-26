import React from 'react';
import { StyleSheet, Text, TextStyle } from 'react-native';

const glyphs = {
  menu: '☰',
  bell: '◉',
  search: '⌕',
  dashboard: '▦',
  scan: '▣',
  history: '◷',
  profile: '●',
  back: '‹',
  seat: '▤',
  room: '▥',
  settings: '⚙',
  logout: '↪',
  clear: '×',
  plus: '+',
  manager: '◆',
  student: '●'
};

export type IconName = keyof typeof glyphs;

interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  style?: TextStyle;
}

export const Icon = ({ name, size = 20, color = '#4f378a', style }: IconProps) => (
  <Text style={[styles.icon, { color, fontSize: size, lineHeight: size + 3 }, style]}>{glyphs[name]}</Text>
);

const styles = StyleSheet.create({
  icon: {
    fontWeight: '900',
    textAlign: 'center'
  }
});
