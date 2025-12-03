// Confetti style options for event celebrations
// These values must match the ConfettiStyle enum in the Event entity
export const ConfettiStyle = {
  NONE: 'none',
  CONFETTI_PINK: 'confetti-pink',
  CONFETTI_BLUE: 'confetti-blue',
  CONFETTI_MULTI: 'confetti-multi',
  SNOWFALL: 'snowfall',
  LEAVES: 'leaves',
} as const;

export type ConfettiStyleType = typeof ConfettiStyle[keyof typeof ConfettiStyle];

export const CONFETTI_OPTIONS = [
  { value: ConfettiStyle.NONE, label: '🚫 None' },
  { value: ConfettiStyle.CONFETTI_MULTI, label: '🎊 Rainbow Confetti' },
  { value: ConfettiStyle.CONFETTI_PINK, label: '💗 Pink Confetti' },
  { value: ConfettiStyle.CONFETTI_BLUE, label: '💙 Blue Confetti' },
  { value: ConfettiStyle.SNOWFALL, label: '❄️ Snowfall' },
  { value: ConfettiStyle.LEAVES, label: '🍂 Autumn Leaves' },
];
