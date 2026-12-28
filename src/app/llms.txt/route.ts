import { renderLlmsTxt } from '@/lib/llms';

export const revalidate = 3600;

export async function GET() {
    const content = await renderLlmsTxt();
    return new Response(content, {
        status: 200,
        headers: {
            'Content-Type': 'text/plain; charset=utf-8',
        },
    });
}
