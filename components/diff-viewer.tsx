"use client";

import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

interface DiffLine {
  type: "unchanged" | "added" | "removed";
  content: string;
  lineNumber?: number;
}

interface DiffViewerProps {
  open: boolean;
  onClose: () => void;
  originalText: string;
  modifiedText: string;
  title?: string;
  description?: string;
  onAccept?: () => void;
  onReject?: () => void;
}

/**
 * Compute the diff between two texts using a simple line-by-line comparison
 */
function computeDiff(original: string, modified: string): DiffLine[] {
  const originalLines = original.split("\n");
  const modifiedLines = modified.split("\n");
  const diff: DiffLine[] = [];

  // Simple LCS-based diff
  const lcs = computeLCS(originalLines, modifiedLines);
  let origIdx = 0;
  let modIdx = 0;
  let lcsIdx = 0;

  while (origIdx < originalLines.length || modIdx < modifiedLines.length) {
    if (lcsIdx < lcs.length && origIdx < originalLines.length && originalLines[origIdx] === lcs[lcsIdx]) {
      // Line is unchanged
      if (modIdx < modifiedLines.length && modifiedLines[modIdx] === lcs[lcsIdx]) {
        diff.push({ type: "unchanged", content: originalLines[origIdx] });
        origIdx++;
        modIdx++;
        lcsIdx++;
      } else {
        // Added line in modified
        diff.push({ type: "added", content: modifiedLines[modIdx] });
        modIdx++;
      }
    } else if (origIdx < originalLines.length) {
      // Removed line from original
      diff.push({ type: "removed", content: originalLines[origIdx] });
      origIdx++;
    } else if (modIdx < modifiedLines.length) {
      // Added line in modified
      diff.push({ type: "added", content: modifiedLines[modIdx] });
      modIdx++;
    }
  }

  return diff;
}

/**
 * Compute Longest Common Subsequence of two string arrays
 */
function computeLCS(a: string[], b: string[]): string[] {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array(m + 1).fill(null).map(() => Array(n + 1).fill(0));

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  // Backtrack to find LCS
  const lcs: string[] = [];
  let i = m, j = n;
  while (i > 0 && j > 0) {
    if (a[i - 1] === b[j - 1]) {
      lcs.unshift(a[i - 1]);
      i--;
      j--;
    } else if (dp[i - 1][j] > dp[i][j - 1]) {
      i--;
    } else {
      j--;
    }
  }

  return lcs;
}

/**
 * Count changes in the diff
 */
function countChanges(diff: DiffLine[]): { added: number; removed: number } {
  return diff.reduce(
    (acc, line) => {
      if (line.type === "added") acc.added++;
      if (line.type === "removed") acc.removed++;
      return acc;
    },
    { added: 0, removed: 0 }
  );
}

export function DiffViewer({
  open,
  onClose,
  originalText,
  modifiedText,
  title = "Review Changes",
  description = "Review the suggested changes before applying them.",
  onAccept,
  onReject,
}: DiffViewerProps) {
  const diff = useMemo(
    () => computeDiff(originalText, modifiedText),
    [originalText, modifiedText]
  );

  const { added, removed } = useMemo(() => countChanges(diff), [diff]);

  const handleAccept = () => {
    onAccept?.();
    onClose();
  };

  const handleReject = () => {
    onReject?.();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-4xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
          <div className="flex gap-2 pt-2">
            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
              +{added} added
            </Badge>
            <Badge variant="outline" className="bg-primary/5 text-primary border-primary/30">
              -{removed} removed
            </Badge>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-auto border rounded-lg">
          <div className="grid grid-cols-2 divide-x">
            {/* Original (Before) */}
            <div>
              <div className="sticky top-0 bg-muted px-4 py-2 border-b font-medium text-sm text-muted-foreground">
                Before
              </div>
              <div className="font-mono text-sm">
                {diff.map((line, idx) => (
                  <DiffLineBefore key={idx} line={line} />
                ))}
              </div>
            </div>

            {/* Modified (After) */}
            <div>
              <div className="sticky top-0 bg-muted px-4 py-2 border-b font-medium text-sm text-muted-foreground">
                After
              </div>
              <div className="font-mono text-sm">
                {diff.map((line, idx) => (
                  <DiffLineAfter key={idx} line={line} />
                ))}
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={handleReject}>
            Reject Changes
          </Button>
          <Button onClick={handleAccept} className="bg-green-600 hover:bg-green-700">
            Accept Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DiffLineBefore({ line }: { line: DiffLine }) {
  if (line.type === "added") {
    // Empty placeholder for added lines
    return <div className="px-4 py-1 h-[28px] bg-secondary" />;
  }

  const bgColor = line.type === "removed" ? "bg-primary/10" : "";
  const textColor = line.type === "removed" ? "text-primary" : "text-foreground";

  return (
    <div className={`px-4 py-1 ${bgColor} ${textColor} whitespace-pre-wrap break-all`}>
      {line.type === "removed" && <span className="text-primary mr-2">-</span>}
      {line.content || "\u00A0"}
    </div>
  );
}

function DiffLineAfter({ line }: { line: DiffLine }) {
  if (line.type === "removed") {
    // Empty placeholder for removed lines
    return <div className="px-4 py-1 h-[28px] bg-secondary" />;
  }

  const bgColor = line.type === "added" ? "bg-green-100" : "";
  const textColor = line.type === "added" ? "text-emerald-400" : "text-foreground";

  return (
    <div className={`px-4 py-1 ${bgColor} ${textColor} whitespace-pre-wrap break-all`}>
      {line.type === "added" && <span className="text-green-500 mr-2">+</span>}
      {line.content || "\u00A0"}
    </div>
  );
}

/**
 * Inline diff viewer for smaller changes
 */
export function InlineDiffViewer({
  originalText,
  modifiedText,
}: {
  originalText: string;
  modifiedText: string;
}) {
  const diff = useMemo(
    () => computeDiff(originalText, modifiedText),
    [originalText, modifiedText]
  );

  return (
    <div className="font-mono text-sm border rounded-lg overflow-auto">
      {diff.map((line, idx) => {
        let bgColor = "";
        let textColor = "text-foreground";
        let prefix = " ";

        if (line.type === "added") {
          bgColor = "bg-green-100";
          textColor = "text-emerald-400";
          prefix = "+";
        } else if (line.type === "removed") {
          bgColor = "bg-primary/10";
          textColor = "text-primary";
          prefix = "-";
        }

        return (
          <div
            key={idx}
            className={`px-4 py-1 ${bgColor} ${textColor} whitespace-pre-wrap break-all`}
          >
            <span className="opacity-50 mr-2">{prefix}</span>
            {line.content || "\u00A0"}
          </div>
        );
      })}
    </div>
  );
}
