import type { Metadata, Viewport } from 'next';
import { Ubuntu_Sans } from 'next/font/google';
import './globals.css';

const fonte = Ubuntu_Sans({ subsets: ['latin'], weight: ['400', '500', '600', '700', '800'] });

export const metadata: Metadata = {
  title: 'Roleta do Filme · o que assistir hoje',
  description: 'Marque os streamings que você assina, escolha o clima e deixe a roleta escolher o filme de hoje.',
};

export const viewport: Viewport = { themeColor: '#15171c' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={fonte.className}>{children}</body>
    </html>
  );
}
