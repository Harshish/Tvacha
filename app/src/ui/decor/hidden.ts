// Decoration: hidden from screen readers and touches. Spread onto a View.
export const hidden = {
  'aria-hidden': true,
  accessible: false,
  importantForAccessibility: 'no-hide-descendants',
  pointerEvents: 'none',
} as const;
