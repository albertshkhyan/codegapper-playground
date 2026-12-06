import React, { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Check, Copy } from 'lucide-react';
import { highlightCode } from '../../../shared/utils/prismLoader';
import '../../../shared/lib/prism-theme.css';

/** Fenced code block in notes. Shows plain text until the (escaped) highlight is ready. */
const CodeBlock: React.FC<{ language: string; code: string }> = ({ language, code }) => {
  const [html, setHtml] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    highlightCode(code, language).then((h) => !cancelled && setHtml(h));
    return () => {
      cancelled = true;
    };
  }, [code, language]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <div className="my-3 rounded-md border border-rule bg-raised">
      <div className="flex items-center justify-between border-b border-rule px-3 py-1">
        <span className="font-mono text-[11px] text-graphite">{language}</span>
        <button type="button" onClick={copy} className="icon-btn md:min-h-[26px] md:min-w-[26px]" aria-label="Copy code">
          {copied ? <Check className="w-3.5 h-3.5 text-ok" /> : <Copy className="w-3.5 h-3.5" />}
        </button>
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-[13px] leading-relaxed text-ink">
        {html === null ? <code>{code}</code> : <code dangerouslySetInnerHTML={{ __html: html }} />}
      </pre>
    </div>
  );
};

const MARKDOWN_COMPONENTS: React.ComponentProps<typeof ReactMarkdown>['components'] = {
  h1: ({ children }) => <h3 className="mt-4 mb-1.5 text-[17px] font-semibold text-ink">{children}</h3>,
  h2: ({ children }) => <h4 className="mt-4 mb-1.5 text-[15px] font-semibold text-ink">{children}</h4>,
  h3: ({ children }) => <h5 className="mt-3 mb-1 text-sm font-semibold text-ink">{children}</h5>,
  p: ({ children }) => <p className="my-2 text-sm leading-relaxed text-ink-soft">{children}</p>,
  ul: ({ children }) => <ul className="my-2 list-disc space-y-1 pl-5 text-sm text-ink-soft">{children}</ul>,
  ol: ({ children }) => <ol className="my-2 list-decimal space-y-1 pl-5 text-sm text-ink-soft">{children}</ol>,
  strong: ({ children }) => <strong className="font-semibold text-ink">{children}</strong>,
  blockquote: ({ children }) => (
    <blockquote className="my-2 border-l-2 border-margin pl-3 italic text-graphite">{children}</blockquote>
  ),
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-ink underline decoration-rule-strong underline-offset-2 hover:decoration-ink">
      {children}
    </a>
  ),
  pre: ({ children }) => <>{children}</>,
  code: ({ className, children }) => {
    const language = /language-(\w+)/.exec(className ?? '')?.[1];
    const code = String(children).replace(/\n$/, '');
    if (language) return <CodeBlock language={language} code={code} />;
    return <code className="rounded-[3px] bg-hover px-1 py-px font-mono text-[12.5px] text-ink">{children}</code>;
  },
};

interface SessionNotesProps {
  notes: string;
  onSave: (notes: string) => void;
}

/** Read view of a session's notes with an inline editor. */
export const SessionNotes: React.FC<SessionNotesProps> = ({ notes, onSave }) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(notes);

  const startEdit = () => {
    setDraft(notes);
    setEditing(true);
  };

  if (editing) {
    return (
      <div>
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="What is this exercise about? Markdown and ```code blocks``` are supported."
          className="field block w-full min-h-[120px] max-h-[320px] resize-y font-mono text-[13px] leading-relaxed"
          rows={6}
          autoFocus
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation();
              setEditing(false);
            }
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              onSave(draft);
              setEditing(false);
            }
          }}
        />
        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="text-[12px] text-graphite">Markdown supported.</p>
          <div className="flex gap-2">
            <button type="button" className="btn-quiet" onClick={() => setEditing(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                onSave(draft);
                setEditing(false);
              }}
            >
              Save notes
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!notes.trim()) {
    return (
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-graphite">No notes for this session.</p>
        <button type="button" className="btn-secondary" onClick={startEdit}>
          Add notes
        </button>
      </div>
    );
  }

  return (
    <div>
      <ReactMarkdown components={MARKDOWN_COMPONENTS}>{notes}</ReactMarkdown>
      <div className="mt-2 flex justify-end">
        <button type="button" className="btn-quiet" onClick={startEdit}>
          Edit notes
        </button>
      </div>
    </div>
  );
};
