import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { ClipPath, Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { useTheme } from '@/theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const ease = Easing.inOut(Easing.cubic);

/** How far a step that runs from `start` to `end` has come, from 0 to 1. */
export function progress(time: number, start: number, end: number) {
  'worklet';
  return ease(Math.min(Math.max((time - start) / (end - start), 0), 1));
}

const WIDTH = 200;
const HEIGHT = 224;

/**
 * The bottle, one line at a time. `length` is the length of the path, a little rounded up.
 * Every line starts at the bottom or at the middle, as a hand would draw it.
 */
const lines = [
  {
    d: 'M100 214 H54 Q40 214 40 200 V110 Q40 84 66 84 H134 Q160 84 160 110 V200 Q160 214 146 214 Z',
    length: 470,
    start: 0,
    end: 800,
    width: 2,
  },
  { d: 'M86 84 V70 H114 V84', length: 57, start: 500, end: 750, width: 2 },
  {
    d: 'M100 70 H82 Q78 70 78 66 V18 Q78 12 84 12 H116 Q122 12 122 18 V66 Q122 70 118 70 Z',
    length: 202,
    start: 600,
    end: 1050,
    width: 2,
  },
  { d: 'M78 60 H122', length: 45, start: 900, end: 1100, width: 1 },
  {
    d: 'M100 202 H62 Q52 202 52 192 V112 Q52 96 68 96 H132 Q148 96 148 112 V192 Q148 202 138 202 Z',
    length: 388,
    start: 400,
    end: 1050,
    width: 1,
  },
] as const;

/** Inside of the glass: the liquid never leaves it. */
const CAVITY = lines[4].d;
const FLOOR = 202;
const SURFACE = 124;

type BottleProps = { time: SharedValue<number>; width: number };

/** A perfume bottle that is drawn in gold, then filled. `time` is in milliseconds. */
export function PerfumeBottle({ time, width }: BottleProps) {
  const { colors } = useTheme();

  const liquid = useAnimatedProps(() => {
    const fill = progress(time.get(), 850, 1600);
    const y = FLOOR - (FLOOR - SURFACE) * fill;
    // The surface swings while it rises and is flat before and after.
    const swing = Math.sin(time.get() / 110) * 28 * fill * (1 - fill);
    return {
      d: `M40 ${y} C75 ${y - swing} 125 ${y + swing} 160 ${y} V${FLOOR} H40 Z`,
    };
  });
  const shine = useAnimatedStyle(() => ({ opacity: progress(time.get(), 1400, 1750) }));

  return (
    <Animated.View style={{ width, height: (width * HEIGHT) / WIDTH }}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        <Defs>
          <ClipPath id="cavity">
            <Path d={CAVITY} />
          </ClipPath>
          <LinearGradient id="perfume" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.accent} stopOpacity={0.55} />
            <Stop offset="1" stopColor={colors.accent} stopOpacity={0.95} />
          </LinearGradient>
        </Defs>
        <G clipPath="url(#cavity)">
          <AnimatedPath animatedProps={liquid} fill="url(#perfume)" />
        </G>
        {lines.map((line) => (
          <DrawnLine key={line.d} line={line} time={time} color={colors.accent} />
        ))}
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, shine]}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
          <Path
            d="M64 188 V118 M72 188 V168 M88 54 V24"
            stroke={colors.onPrimary}
            strokeOpacity={0.45}
            strokeWidth={2}
            strokeLinecap="round"
          />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

type DrawnLineProps = {
  line: (typeof lines)[number];
  time: SharedValue<number>;
  color: string;
};

function DrawnLine({ line: { d, length, start, end, width }, time, color }: DrawnLineProps) {
  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: length * (1 - progress(time.get(), start, end)),
  }));

  return (
    <AnimatedPath
      animatedProps={animatedProps}
      d={d}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinejoin="round"
      strokeDasharray={[length, length]}
    />
  );
}
