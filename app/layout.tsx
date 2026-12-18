
import AuthProvider from "@/context/AuthProvider";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "My App",
  description: "My Next.js Application",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
       <AuthProvider>
      <body>
        {children}
      </body>
      </AuthProvider> 
    </html>
  );
}
