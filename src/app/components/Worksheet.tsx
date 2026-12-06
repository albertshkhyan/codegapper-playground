import React, { useEffect, useMemo, useState } from 'react';
import { useGapStore } from '../../store/useGapStore';
import type { Segment } from '../../shared/lib/gapEngine/types';
import { highlightCode } from '../../shared/utils/prismLoader';
import '../../shared/lib/prism-theme.css';
import { useGapStates, focusGap } from './worksheetState';
import { hintText } from '../../shared/lib/gapEngine/hints';

// Gaps start at a fixed width and grow with what is typed, so their size
// never hints at the length of the answer.
const MIN_GAP_CH = 7;
const MAX_GAP_CH = 40;

type GapSegment = Extract<Segment, { kind: 'gap' }>;

/** Split segments into lines so each code line sits on one ruled line. */
function toLines(segments: Segment[]): Segment[][] {
  const lines: Segment[][] = [];
  let current: Segment[] = [];
  for (const segment of segments) {
    if (segment.kind === 'gap') {
      current.push(segment);
      continue;
    }
    const parts = segment.value.split('\n');
    parts.forEach((part, i) => {
      if (part) current.push({ kind: 'text', value: part });
      if (i < parts.length - 1) {
        lines.push(current);
        current = [];
      }
    });
  }
  if (current.length > 0) lines.push(current);
  return lines;
}

/** Highlight each distinct text fragment once, off the render path. */
function useHighlighted(segments: Segment[], language: string): Map<string, string> {
  const [html, setHtml] = useState<Map<string, string>>(new Map());

  useEffect(() => {
    let cancelled = false;
    const texts = new Set<string>();
    for (const line of toLines(segments)) {
      for (const s of line) if (s.kind === 'text') texts.add(s.value);
    }
    Promise.all([...texts].map(async (t) => [t, await highlightCode(t, language)] as const)).then((entries) => {
      if (!cancelled) setHtml(new Map(entries));
    });
    return () => {
      cancelled = true;
    };
  }, [segments, language]);

  return html;
}

interface WorksheetProps {
  /** Prefix for input names so two worksheets (inline + fullscreen) don't collide */
  idPrefix: string;
  containerRef?: React.RefObject<HTMLDivElement | null>;
}

export const Worksheet: React.FC<WorksheetProps> = ({ idPrefix, containerRef }) => {
  const segments = useGapStore((s) => s.segments);
  const userAnswers = useGapStore((s) => s.userAnswers);
  const setUserAnswer = useGapStore((s) => s.setUserAnswer);
  const showAnswers = useGapStore((s) => s.showAnswers);
  const language = useGapStore((s) => s.selectedLanguage);
  const hints = useGapStore((s) => s.hints);
  const takeHint = useGapStore((s) => s.takeHint);
  const setActiveGapId = useGapStore((s) => s.setActiveGapId);

  const lines = useMemo(() => toLines(segments), [segments]);
  const highlighted = useHighlighted(segments, language);
  const states = useGapStates();
  const gapIds = useMemo(
    () => segments.filter((s): s is GapSegment => s.kind === 'gap').map((s) => s.id),
    [segments]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, gapId: number) => {
    if (e.key === '/' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      takeHint(gapId);
      return;
    }
    if (e.key !== 'Enter' || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    const index = gapIds.indexOf(gapId);
    const next = gapIds[index + (e.shiftKey ? -1 : 1)];
    if (next !== undefined) {
      focusGap(e.currentTarget.closest('[data-worksheet]') as HTMLElement, next);
    }
  };

  return (
    <div
      ref={containerRef}
      data-worksheet
      className="worksheet font-mono text-[14px] text-ink min-h-full py-4"
    >
      {lines.map((line, lineIndex) => (
        <div key={lineIndex} className="worksheet-line flex whitespace-pre">
          <span
            className="w-[3.25rem] shrink-0 pr-3 text-right text-[12px] text-faint select-none tabular-nums"
            aria-hidden="true"
          >
            {lineIndex + 1}
          </span>
          <span className="pl-4 pr-6">
            {line.map((segment, i) => {
              if (segment.kind === 'text') {
                const html = highlighted.get(segment.value);
                return html !== undefined ? (
                  <span key={i} dangerouslySetInnerHTML={{ __html: html }} />
                ) : (
                  <span key={i}>{segment.value}</span>
                );
              }

              const state = states[segment.id] ?? 'empty';
              const value = userAnswers[segment.id] ?? '';
              const width = Math.min(MAX_GAP_CH, Math.max(MIN_GAP_CH, value.length + 1));
              const revealCorrection = showAnswers && state !== 'correct';
              const hintLevel = hints[segment.id];
              const hint = !revealCorrection && hintLevel && state !== 'correct' ? hintText(segment.answer, hintLevel) : null;
              const label =
                state === 'correct'
                  ? `Gap ${segment.id}, correct`
                  : state === 'close'
                    ? `Gap ${segment.id}, almost: check the spelling`
                    : state === 'wrong'
                      ? `Gap ${segment.id}, incorrect`
                      : `Gap ${segment.id}`;

              return (
                <span key={`gap-${segment.id}`} className="gap" data-state={state}>
                  <span className="gap-num" aria-hidden="true">
                    {segment.id}
                  </span>
                  <input
                    type="text"
                    className="gap-input"
                    data-gap-id={segment.id}
                    name={`${idPrefix}-gap-${segment.id}`}
                    aria-label={label}
                    inputMode="text"
                    autoComplete="off"
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                    value={value}
                    onChange={(e) => setUserAnswer(segment.id, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(e, segment.id)}
                    onFocus={() => setActiveGapId(segment.id)}
                    style={{ width: `${width}ch` }}
                  />
                  {hint && (
                    <span className="gap-hint" aria-live="polite" aria-label={`Hint: ${hint}`}>
                      {hint}
                    </span>
                  )}
                  {revealCorrection && (
                    <span className="gap-correction" aria-label={`Answer: ${segment.answer}`}>
                      {segment.answer}
                    </span>
                  )}
                </span>
              );
            })}
          </span>
        </div>
      ))}
    </div>
  );
};
