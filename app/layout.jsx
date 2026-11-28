import './globals.css';

export const metadata = {
  title: 'Industrial Performance Integrated System',
  description: 'Platform terpadu modul Industrial Performance',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
