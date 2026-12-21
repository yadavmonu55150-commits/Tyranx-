import React from 'react';

interface SafeMarkdownProps {
  text: string;
}

function renderInline(line: string, keyPrefix: string): React.ReactNode[] {
  // Tokenize links, bold, inline code safely without innerHTML
  const pattern = /(\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|`([^`]+)`|\*\*([^*]+)\*\*|(https?:\/\/[^\s<>()]+))/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = pattern.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }

    if (match[2] && match[3]) {
      parts.push(
        <a
          key={`${keyPrefix}-lnk-${idx++}`}
          href={match[3]}
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-zinc-400 dark:decoration-zinc-500 underline-offset-2 hover:text-[#dc2626] dark:hover:text-[#ef4444] break-words"
        >
          {match[2]}
        </a>
      );
    } else if (match[4]) {
      parts.push(
        <code
          key={`${keyPrefix}-code-${idx++}`}
          className="px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-zinc-800 font-mono text-[0.85em]"
        >
          {match[4]}
        </code>
      );
    } else if (match[5]) {
      parts.push(
        <strong key={`${keyPrefix}-b-${idx++}`} className="font-semibold">
          {match[5]}
        </strong>
      );
    } else if (match[6]) {
      parts.push(
        <a
          key={`${keyPrefix}-url-${idx++}`}
          href={match[6]}
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-zinc-400 dark:decoration-zinc-500 underline-offset-2 hover:text-[#dc2626] dark:hover:text-[#ef4444] break-all"
        >
          {match[6]}
        </a>
      );
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }

  return parts;
}

export const SafeMarkdown: React.FC<SafeMarkdownProps> = ({ text }) => {
  const blocks = text.split(/```/);

  return (
    <div className="space-y-2 text-[15px] leading-relaxed break-words">
      {blocks.map((block, bIdx) => {
        if (bIdx % 2 === 1) {
          const firstNewline = block.indexOf('\n');
          const codeBody = firstNewline >= 0 ? block.slice(firstNewline + 1) : block;
          return (
            <pre
              key={`pre-${bIdx}`}
              className="overflow-x-auto rounded-xl bg-zinc-950 text-zinc-100 p-3.5 text-xs font-mono leading-relaxed border border-zinc-800"
            >
              <code>{codeBody.trimEnd()}</code>
            </pre>
          );
        }

        const lines = block.split('\n');
        return (
          <React.Fragment key={`blk-${bIdx}`}>
            {lines.map((line, lIdx) => {
              const trimmed = line.trim();
              if (!trimmed) {
                return lIdx > 0 && lIdx < lines.length - 1 ? <div key={`sp-${lIdx}`} className="h-1" /> : null;
              }

              if (/^#{1,3}\s+/.test(trimmed)) {
                const content = trimmed.replace(/^#{1,3}\s+/, '');
                return (
                  <p key={`h-${lIdx}`} className="font-semibold text-base pt-1">
                    {renderInline(content, `h-${bIdx}-${lIdx}`)}
                  </p>
                );
              }

              if (/^[-*•]\s+/.test(trimmed)) {
                const content = trimmed.replace(/^[-*•]\s+/, '');
                return (
                  <div key={`li-${lIdx}`} className="flex gap-2 pl-1">
                    <span className="text-zinc-400 select-none">•</span>
                    <span className="flex-1">{renderInline(content, `li-${bIdx}-${lIdx}`)}</span>
                  </div>
                );
              }

              const numMatch = trimmed.match(/^(\d+\.)\s+(.+)$/);
              if (numMatch) {
                return (
                  <div key={`ol-${lIdx}`} className="flex gap-2 pl-1">
                    <span className="font-mono text-xs text-zinc-500 pt-1 tabular-nums">{numMatch[1]}</span>
                    <span className="flex-1">{renderInline(numMatch[2], `ol-${bIdx}-${lIdx}`)}</span>
                  </div>
                );
              }

              return (
                <p key={`p-${lIdx}`}>{renderInline(line, `p-${bIdx}-${lIdx}`)}</p>
              );
            })}
          </React.Fragment>
        );
      })}
    </div>
  );
};
