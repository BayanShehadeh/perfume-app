import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';

import { useTheme, type ColorToken, type TypographyVariant } from '@/theme';

export type TextAlign = 'start' | 'center' | 'end';

export type TextProps = RNTextProps & {
  /** Type style from the scale (SPEC §7.3). Defaults to `body`. */
  variant?: TypographyVariant;
  /** Color token. Defaults to `text`. */
  color?: ColorToken;
  /** Logical alignment: `start`/`end` flip automatically in right-to-left layouts. */
  align?: TextAlign;
  /** Fixed-width digits so numbers line up in lists and tables. */
  tabular?: boolean;
};

// React Native mirrors `left`/`right` text alignment in RTL, so they act as start/end.
const alignMap: Record<TextAlign, TextStyle['textAlign']> = {
  start: 'left',
  center: 'center',
  end: 'right',
};

const headingVariants: readonly TypographyVariant[] = ['display', 'h1', 'h2'];

export function Text({
  variant = 'body',
  color = 'text',
  align,
  tabular = false,
  style,
  accessibilityRole,
  ...rest
}: TextProps) {
  const theme = useTheme();

  return (
    <RNText
      accessibilityRole={
        accessibilityRole ?? (headingVariants.includes(variant) ? 'header' : undefined)
      }
      style={[
        theme.typography[variant],
        { color: theme.colors[color] },
        align && { textAlign: alignMap[align] },
        tabular && { fontVariant: ['tabular-nums'] },
        style,
      ]}
      {...rest}
    />
  );
}
