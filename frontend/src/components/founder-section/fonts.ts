import { Cormorant_Garamond, Lato, Noto_Serif_Devanagari } from 'next/font/google';

// Display serif: name, stat numbers, card titles, button. Used at 22px or larger only.
export const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-cormorant',
  display: 'swap',
});

// Body sans: paragraph, card text, caption. (Swap for Inter if that is the site standard.)
export const lato = Lato({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-lato',
  display: 'swap',
});

// The Om symbol and any Hindi headings.
export const notoDeva = Noto_Serif_Devanagari({
  subsets: ['devanagari'],
  weight: ['600', '700'],
  variable: '--font-deva',
  display: 'swap',
});
