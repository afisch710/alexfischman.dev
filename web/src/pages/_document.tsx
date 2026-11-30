// pages/_document.tsx
import Document, { Html, Head, Main, NextScript } from 'next/document';
import { headScript } from '@/lib/sky';

class MyDocument extends Document {
    render() {
        return (
            <Html lang="en">
                <Head>
                    <script dangerouslySetInnerHTML={{ __html: headScript }} />
                    <link rel="icon" href="/af.ico" />
                </Head>
                <body>
                    <Main />
                    <NextScript />
                </body>
            </Html>
        );
    }
}

export default MyDocument;
