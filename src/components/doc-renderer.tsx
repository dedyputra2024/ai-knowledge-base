'use client';

import * as React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import GithubSlugger from 'github-slugger';
import { Check, Copy, Terminal } from 'lucide-react';

interface CodeBlockProps {
  language?: string;
  code: string;
}

const KEYWORD_REGEX =
  /\b(import|from|export|default|const|let|var|function|async|await|return|interface|type|extends|if|else|for|of|try|catch|new|create|table|if|not|exists|select|from|where|order|by|asc|desc|insert|into|values|as|using|on|and|or)\b/g;

function highlightTokens(code: string): React.ReactNode[] {
  return code.split('\n').map((line, lineIdx) => {
    const trimmed = line.trimStart();
    if (trimmed.startsWith('//') || trimmed.startsWith('#') || trimmed.startsWith('--')) {
      return (
        <span key={lineIdx} className="block text-slate-500 dark:text-slate-400">
          {line || ' '}
        </span>
      );
    }

    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    const combined =
      /(\b(?:import|from|export|default|const|let|function|async|await|return|interface|type|if|else|for|try|catch|new|create|table|select|where|order|using|and|or)\b|'[^']*'|"[^"]*"|`[^`]*`)/g;

    let match: RegExpExecArray | null;
    while ((match = combined.exec(line)) !== null) {
      if (match.index > lastIndex) {
        parts.push(line.slice(lastIndex, match.index));
      }
      const token = match[0];
      const isString =
        token.startsWith("'") || token.startsWith('"') || token.startsWith('`');
      parts.push(
        <span
          key={`${lineIdx}-${match.index}`}
          className={
            isString
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'font-medium text-indigo-600 dark:text-indigo-400'
          }
        >
          {token}
        </span>,
      );
      lastIndex = match.index + token.length;
    }

    if (lastIndex < line.length) {
      parts.push(line.slice(lastIndex));
    }

    return (
      <span key={lineIdx} className="block">
        {parts.length > 0 ? parts : ' '}
      </span>
    );
  });
}

void KEYWORD_REGEX;

function CodeBlock({ language, code }: CodeBlockProps) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  return (
    <div className="group relative my-5 overflow-hidden rounded-xl border border-border bg-muted/40 dark:bg-zinc-950/90">
      <div className="flex items-center justify-between border-b border-border bg-muted/60 px-4 py-2 text-xs text-muted-foreground dark:bg-zinc-900/80">
        <span className="inline-flex items-center gap-1.5 font-mono uppercase tracking-wider">
          <Terminal className="size-3.5 text-indigo-500" />
          {language || 'code'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy code snippet"
          className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-xs font-medium text-foreground transition-colors hover:bg-muted"
        >
          {copied ? (
            <>
              <Check className="size-3.5 text-emerald-500" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="size-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-6 text-foreground">
        <code>{highlightTokens(code)}</code>
      </pre>
    </div>
  );
}

function getTextFromChildren(children: React.ReactNode): string {
  if (typeof children === 'string') return children;
  if (Array.isArray(children)) return children.map(getTextFromChildren).join('');
  if (React.isValidElement<{ children?: React.ReactNode }>(children)) {
    return getTextFromChildren(children.props.children);
  }
  return '';
}

export function DocRenderer({ markdown }: { markdown: string }) {
  const slugger = new GithubSlugger();

  return (
    <div className="prose-docs max-w-none text-foreground">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h2: ({ children }) => {
            const text = getTextFromChildren(children);
            const id = slugger.slug(text);
            return (
              <h2
                id={id}
                className="mt-10 mb-4 scroll-mt-24 border-b border-border pb-2 text-xl font-semibold tracking-tight text-foreground first:mt-0"
              >
                <a href={`#${id}`} className="no-underline hover:text-indigo-500">
                  {children}
                </a>
              </h2>
            );
          },
          h3: ({ children }) => {
            const text = getTextFromChildren(children);
            const id = slugger.slug(text);
            return (
              <h3
                id={id}
                className="mt-7 mb-3 scroll-mt-24 text-lg font-semibold tracking-tight text-foreground"
              >
                <a href={`#${id}`} className="no-underline hover:text-indigo-500">
                  {children}
                </a>
              </h3>
            );
          },
          p: ({ children }) => (
            <p className="my-4 leading-7 text-muted-foreground">{children}</p>
          ),
          ul: ({ children }) => (
            <ul className="my-4 list-disc space-y-2 pl-6 text-muted-foreground">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="my-4 list-decimal space-y-2 pl-6 text-muted-foreground">
              {children}
            </ol>
          ),
          li: ({ children }) => <li className="leading-7">{children}</li>,
          blockquote: ({ children }) => (
            <blockquote className="my-5 rounded-r-xl border-l-4 border-indigo-500 bg-indigo-500/5 px-4 py-3 text-sm text-foreground [&>p]:my-0 [&>p]:text-foreground">
              {children}
            </blockquote>
          ),
          table: ({ children }) => (
            <div className="my-6 overflow-x-auto rounded-xl border border-border">
              <table className="w-full border-collapse text-left text-sm">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="border-b border-border bg-muted/60 text-xs uppercase tracking-wider text-muted-foreground">
              {children}
            </thead>
          ),
          th: ({ children }) => (
            <th className="px-4 py-3 font-semibold text-foreground">{children}</th>
          ),
          td: ({ children }) => (
            <td className="border-t border-border px-4 py-3 text-muted-foreground">
              {children}
            </td>
          ),
          a: ({ href, children }) => (
            <a
              href={href}
              className="font-medium text-indigo-600 underline decoration-indigo-500/40 underline-offset-4 hover:text-indigo-500 dark:text-indigo-400"
            >
              {children}
            </a>
          ),
          code: ({ className, children }) => {
            const match = /language-([\w-]+)/.exec(className || '');
            const codeString = String(children).replace(/\n$/, '');
            if (match || codeString.includes('\n')) {
              return <CodeBlock language={match?.[1]} code={codeString} />;
            }
            return (
              <code className="rounded-md border border-border bg-muted px-1.5 py-0.5 font-mono text-[13px] font-medium text-foreground">
                {children}
              </code>
            );
          },
          pre: ({ children }) => <>{children}</>,
        }}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
