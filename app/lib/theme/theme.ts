import { createTheme, MantineColorsTuple } from '@mantine/core';

const primaryColor: MantineColorsTuple = [
  '#f0f8ff',
  '#d9e8ff',
  '#b3d0ff',
  '#8cb8ff',
  '#66a0ff',
  '#4088ff',
  '#1a70ff',
  '#0058e6',
  '#0049cc',
  '#003a_b3',
];

export const theme = createTheme({
  primaryColor: 'primary',
  defaultRadius: 'lg',
  fontFamily: 'var(--font-nunito), sans-serif',
  headings: {
    fontFamily: 'var(--font-poppins), sans-serif',
  },
  colors: {
    primary: primaryColor,
  },
  other: {
    success: 'var(--success)',
    warning: 'var(--warning)',
    danger: 'var(--danger)',
    info: 'var(--info)',
  },
});
