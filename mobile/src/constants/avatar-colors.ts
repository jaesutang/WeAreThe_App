/** Team-colour test palette. Stored as `avatar_color` on users/{uid}. */
export const AVATAR_COLORS: { value: string; label: string }[] = [
  { value: '#ff6600', label: '오렌지' },
  { value: '#2563eb', label: '블루' },
  { value: '#16a34a', label: '그린' },
  { value: '#dc2626', label: '레드' },
  { value: '#9333ea', label: '퍼플' },
  { value: '#0891b2', label: '틸' },
];

export const DEFAULT_AVATAR_COLOR = AVATAR_COLORS[0].value;
