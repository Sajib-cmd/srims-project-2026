import './globals.css';

export const metadata = {
  title: 'SRIMS | Smart Rental Information & Management System',
  description: 'Centralized rental information and management for urban communities in Bangladesh.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
