import React from 'react';

interface RichTextViewerProps {
  text?: string;
  className?: string;
}

/**
 * Safely renders lightweight Word-like formatting into React nodes (no dangerouslySetInnerHTML).
 * Supported syntax:
 * - Headings: "# Title", "## Title", "### Title"
 * - Bullet lists: "- item", "• item", "* item"
 * - Bold: "**text**"
 * - Strikethrough: "~~text~~"
 * - Larger text: "<lg>text</lg>"
 * - Smaller text: "<sm>text</sm>"
 * - Spacing: blank lines render visible vertical gaps
 */
function renderInlineTokens(line: string, keyPrefix: string): React.ReactNode[] {
  const tokenRegex = /(\*\*[^*]+\*\*|~~[^~]+~~|<lg>[\s\S]*?<\/lg>|<sm>[\s\S]*?<\/sm>)/g;
  const parts = line.split(tokenRegex);

  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={key} className="font-black text-stone-950">
          {renderInlineTokens(part.slice(2, -2), key)}
        </strong>
      );
    }
    if (part.startsWith('~~') && part.endsWith('~~') && part.length > 4) {
      return (
        <span key={key} className="line-through text-stone-400">
          {renderInlineTokens(part.slice(2, -2), key)}
        </span>
      );
    }
    if (part.startsWith('<lg>') && part.endsWith('</lg>') && part.length > 9) {
      return (
        <span key={key} className="text-[1.2em] font-bold leading-snug">
          {renderInlineTokens(part.slice(4, -5), key)}
        </span>
      );
    }
    if (part.startsWith('<sm>') && part.endsWith('</sm>') && part.length > 9) {
      return (
        <span key={key} className="text-[0.85em] text-stone-500">
          {renderInlineTokens(part.slice(4, -5), key)}
        </span>
      );
    }
    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

export const RichTextViewer: React.FC<RichTextViewerProps> = ({ text = '', className = '' }) => {
  const lines = String(text || '').replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let bulletBuffer: string[] = [];

  const flushBullets = (keySeed: number) => {
    if (bulletBuffer.length === 0) return;
    blocks.push(
      <ul key={`ul-${keySeed}`} className="list-disc pr-5 space-y-1.5 text-stone-700">
        {bulletBuffer.map((item, idx) => (
          <li key={`li-${keySeed}-${idx}`} className="leading-relaxed">
            {renderInlineTokens(item, `li-${keySeed}-${idx}`)}
          </li>
        ))}
      </ul>
    );
    bulletBuffer = [];
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();

    if (!line) {
      flushBullets(index);
      blocks.push(<div key={`sp-${index}`} className="h-2.5" aria-hidden="true" />);
      return;
    }

    if (line.startsWith('- ') || line.startsWith('• ') || line.startsWith('* ')) {
      bulletBuffer.push(line.slice(2).trim());
      return;
    }

    flushBullets(index);

    if (line.startsWith('### ')) {
      blocks.push(
        <h5 key={`h3-${index}`} className="text-sm font-black text-stone-900 pt-1">
          {renderInlineTokens(line.slice(4).trim(), `h3-${index}`)}
        </h5>
      );
      return;
    }

    if (line.startsWith('## ')) {
      blocks.push(
        <h4 key={`h2-${index}`} className="text-base font-black text-stone-900 pt-1.5">
          {renderInlineTokens(line.slice(3).trim(), `h2-${index}`)}
        </h4>
      );
      return;
    }

    if (line.startsWith('# ')) {
      blocks.push(
        <h3 key={`h1-${index}`} className="text-lg font-black text-red-900 pt-2">
          {renderInlineTokens(line.slice(2).trim(), `h1-${index}`)}
        </h3>
      );
      return;
    }

    blocks.push(
      <p key={`p-${index}`} className="leading-relaxed text-stone-700">
        {renderInlineTokens(rawLine, `p-${index}`)}
      </p>
    );
  });

  flushBullets(lines.length);

  return <div className={`space-y-1.5 text-sm ${className}`}>{blocks}</div>;
};
