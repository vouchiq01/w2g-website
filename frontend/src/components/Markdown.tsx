import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';

// Admin and AI written text is treated as untrusted before it reaches the page.
export function Markdown({ text }: { text: string }) {
  const html = sanitizeHtml(marked.parse(text || '', { async: false }), {
    allowedTags: ['h2', 'h3', 'h4', 'p', 'ul', 'ol', 'li', 'strong', 'em', 'a', 'blockquote', 'br', 'hr', 'code', 'pre', 'table', 'thead', 'tbody', 'tr', 'th', 'td'],
    allowedAttributes: { a: ['href'] },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    transformTags: { h1: 'h2' },
  });
  return <div className="prose-w2g" dangerouslySetInnerHTML={{ __html: html }} />;
}
