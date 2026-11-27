import React from "react";

function renderInlineFormatting(text: string): React.ReactNode[] {
  // Split by inline code (`...`) and bold (**...**)
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith("`") && token.endsWith("`") && token.length >= 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 mx-0.5 rounded-md bg-slate-100 border border-slate-200 font-mono text-[0.85em] text-indigo-900"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    if (token.startsWith("**") && token.endsWith("**") && token.length >= 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {token.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

export function MarkdownLite({ content }: { content: string }) {
  const blocks = content.split(/```([\s\S]*?)```/g);

  return (
    <div className="space-y-2.5 text-[15px] leading-[1.65] text-slate-800">
      {blocks.map((block, blockIdx) => {
        // Odd indices are fenced code blocks
        if (blockIdx % 2 === 1) {
          const lines = block.split("\n");
          const firstLine = lines[0]?.trim() || "";
          const hasLang = /^[a-zA-Z0-9_+-]+$/.test(firstLine);
          const codeBody = hasLang ? lines.slice(1).join("\n") : block;
          return (
            <pre
              key={blockIdx}
              className="overflow-x-auto rounded-xl bg-slate-900 text-slate-100 p-3.5 text-xs font-mono leading-relaxed border border-slate-800"
            >
              <code>{codeBody.trim()}</code>
            </pre>
          );
        }

        const paragraphs = block
          .split(/\n{2,}/)
          .map((p) => p.trim())
          .filter(Boolean);

        return paragraphs.map((para, pIdx) => {
          const lines = para.split("\n").map((l) => l.trimEnd());
          const isBulletList = lines.every((l) => /^[-*•]\s+/.test(l.trim()));
          const isNumberedList = lines.every((l) => /^\d+[.)]\s+/.test(l.trim()));

          if (isBulletList) {
            return (
              <ul key={`${blockIdx}-${pIdx}`} className="list-disc pl-5 space-y-1.5">
                {lines.map((line, lIdx) => (
                  <li key={lIdx}>{renderInlineFormatting(line.trim().replace(/^[-*•]\s+/, ""))}</li>
                ))}
              </ul>
            );
          }

          if (isNumberedList) {
            return (
              <ol key={`${blockIdx}-${pIdx}`} className="list-decimal pl-5 space-y-1.5">
                {lines.map((line, lIdx) => (
                  <li key={lIdx}>{renderInlineFormatting(line.trim().replace(/^\d+[.)]\s+/, ""))}</li>
                ))}
              </ol>
            );
          }

          if (para.startsWith("### ")) {
            return (
              <h4 key={`${blockIdx}-${pIdx}`} className="font-semibold text-slate-900 text-base pt-1">
                {renderInlineFormatting(para.slice(4))}
              </h4>
            );
          }
          if (para.startsWith("## ")) {
            return (
              <h3 key={`${blockIdx}-${pIdx}`} className="font-semibold text-slate-900 text-base pt-1">
                {renderInlineFormatting(para.slice(3))}
              </h3>
            );
          }

          return (
            <p key={`${blockIdx}-${pIdx}`} className="whitespace-pre-line">
              {renderInlineFormatting(para)}
            </p>
          );
        });
      })}
    </div>
  );
}
