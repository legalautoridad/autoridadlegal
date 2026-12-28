import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'WebAdmin | Autoridad Legal',
    robots: {
        index: false,
        follow: false,
    },
};

export default function AdminRootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <>{children}</>;
}
