import type { Metadata } from 'next';
import { Ubuntu_Sans } from 'next/font/google';
import './globals.css';

const fonte = Ubuntu_Sans({ subsets: ['latin'], weight: ['400', '500', '600', '700', '800'] });

export const metadata: Metadata = {
  title: 'Roleta do Filme · o que assistir hoje',
  description: 'Marque os streamings que você assina, escolha o clima e deixe a roleta escolher o filme de hoje.',
  icons: {
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%2315171c'/%3E%3Crect x='5' y='8' width='6' height='16' rx='1.5' fill='%23eef0f3'/%3E%3Crect x='13' y='6' width='6' height='20' rx='1.5' fill='%23e4572e'/%3E%3Crect x='21' y='8' width='6' height='16' rx='1.5' fill='%23eef0f3'/%3E%3C/svg%3E",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={fonte.className}>{children}</body>
    </html>
  );
}
