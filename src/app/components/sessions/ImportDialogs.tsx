import React, { useState } from 'react';
import { AlertCircle, Check, Copy } from 'lucide-react';
import { Dialog } from '../ui/Dialog';
import {
  IMPORT_JSON_EXAMPLE,
  IMPORT_JSON_MULTI_EXAMPLE,
  type ImportValidationResult,
} from '../../../utils/sessionImport';

interface ImportPreviewDialogProps {
  result: ImportValidationResult;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ImportPreviewDialog: React.FC<ImportPreviewDialogProps> = ({ result, onCancel, onConfirm }) => {
  const count = result.validSessions.length;
  const canImport = !result.parseError && count > 0;

  return (
    <Dialog
      title="Import sessions"
      onClose={onCancel}
      layer={2}
      footer={
        <>
          <span className="text-[13px] text-graphite">
            {canImport ? 'Imported sessions are added next to your existing ones.' : ''}
          </span>
          <div className="flex gap-2">
            <button type="button" className="btn-quiet" onClick={onCancel}>
              Cancel
            </button>
            {canImport && (
              <button type="button" className="btn-primary" onClick={onConfirm}>
                Import {count === 1 ? '1 session' : `${count} sessions`}
              </button>
            )}
          </div>
        </>
      }
    >
      <div className="space-y-5 px-5 py-4">
        {result.parseError && (
          <p className="flex gap-2 rounded-md border border-mark/40 bg-mark/10 px-3 py-2 text-sm text-ink">
            <AlertCircle className="mt-0.5 w-4 h-4 shrink-0 text-mark" />
            <span>
              This file could not be read as sessions: {result.parseError}
            </span>
          </p>
        )}
        {!result.parseError && result.versionWarning && (
          <p className="rounded-md border border-warn/40 bg-highlight/20 px-3 py-2 text-sm text-ink">{result.versionWarning}</p>
        )}

        {canImport && (
          <section>
            <h3 className="mb-2 text-sm font-semibold text-ink">Ready to import</h3>
            <ul className="divide-y divide-rule rounded-md border border-rule bg-raised">
              {result.validSessions.map(({ session, displayName }, i) => (
                <li key={i} className="flex items-baseline gap-3 px-3 py-2 text-sm">
                  <span className="min-w-0 flex-1 truncate font-medium text-ink">{displayName}</span>
                  {session.groupName && <span className="truncate text-[13px] text-graphite">in {session.groupName}</span>}
                  <span className="shrink-0 text-[13px] text-graphite">
                    {session.segments.filter((s) => s.kind === 'gap').length} gaps
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {result.errors.length > 0 && (
          <section>
            <h3 className="mb-2 text-sm font-semibold text-mark">
              {result.errors.length === 1 ? '1 item was skipped' : `${result.errors.length} items were skipped`}
            </h3>
            <ul className="space-y-2">
              {result.errors.map((err, i) => (
                <li key={i} className="rounded-md border border-rule bg-raised px-3 py-2 text-sm">
                  <span className="font-medium text-ink">
                    Item {err.index + 1}
                    {err.name ? `, “${err.name}”` : ''}
                  </span>
                  <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[13px] text-ink-soft">
                    {err.errors.map((msg, j) => (
                      <li key={j}>{msg}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </section>
        )}

        {!result.parseError && count === 0 && result.errors.length === 0 && (
          <p className="text-sm text-graphite">The file has no sessions in it. Check it against the expected format.</p>
        )}
      </div>
    </Dialog>
  );
};

const Example: React.FC<{ title: string; json: string }> = ({ title, json }) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(json);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard unavailable
    }
  };
  return (
    <section>
      <div className="mb-1.5 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        <button type="button" className="btn-quiet" onClick={copy}>
          {copied ? <Check className="w-3.5 h-3.5 text-ok" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="max-h-64 overflow-auto rounded-md border border-rule bg-raised p-3 font-mono text-[12px] leading-relaxed text-ink">
        {json}
      </pre>
    </section>
  );
};

export const ImportFormatDialog: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const code = (s: string) => <code className="rounded-[3px] bg-hover px-1 font-mono text-[12.5px] text-ink">{s}</code>;
  return (
    <Dialog
      title="Import file format"
      onClose={onClose}
      size="lg"
      layer={2}
      footer={
        <>
          <span />
          <button type="button" className="btn-secondary" onClick={onClose}>
            Close
          </button>
        </>
      }
    >
      <div className="space-y-5 px-5 py-4">
        <div className="space-y-1.5 text-sm text-ink-soft leading-relaxed">
          <p>
            Each session needs {code('name')}, {code('inputCode')}, {code('segments')} and {code('answerKey')}. It can also have{' '}
            {code('groupName')}, {code('order')}, {code('notes')}, {code('userAnswers')} and {code('gapSettings')}.
          </p>
          <p>
            A file can hold one session, a list of sessions, or {code('{ "sessions": [...] }')} with an optional {code('version')}.
            Files from Export always work.
          </p>
        </div>
        <Example title="One session" json={IMPORT_JSON_EXAMPLE} />
        <Example title="Several sessions" json={IMPORT_JSON_MULTI_EXAMPLE} />
      </div>
    </Dialog>
  );
};
