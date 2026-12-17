import "../(user)/globals.css";

// Standalone root layout: deletion links carry a token, so nothing here is
// tracked or indexed.
export default function ShareXLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en">
            <body>{children}</body>
        </html>
    );
}
