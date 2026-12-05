import type { DocChunk } from '@/lib/types';

export interface ChunkOptions {
  minTokens?: number;
  targetTokens?: number;
  maxTokens?: number;
  overlapTokens?: number;
}

export interface ChunkDocumentInput {
  documentId: string;
  title: string;
  slug: string;
  category: string;
  markdown: string;
}

/**
 * Estimates subword token count (~1.3x whitespace-delimited words plus punctuation).
 */
export function estimateTokens(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  const words = cleaned.split(/\s+/).length;
  return Math.max(1, Math.ceil(words * 1.3));
}

function splitSectionsByHeading(
  markdown: string,
): Array<{ heading: string; text: string }> {
  const lines = markdown.split(/\r?\n/);
  const sections: Array<{ heading: string; text: string }> = [];

  let currentHeading = 'Overview';
  let buffer: string[] = [];
  let inCodeBlock = false;

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      inCodeBlock = !inCodeBlock;
      buffer.push(line);
      continue;
    }

    if (!inCodeBlock) {
      const match = /^#{1,3}\s+(.+)$/.exec(line.trim());
      if (match) {
        const flushed = buffer.join('\n').trim();
        if (flushed) {
          sections.push({ heading: currentHeading, text: flushed });
        }
        currentHeading = match[1]
          .replace(/`([^`]+)`/g, '$1')
          .replace(/\*\*([^*]+)\*\*/g, '$1')
          .trim();
        buffer = [];
        continue;
      }
    }

    buffer.push(line);
  }

  const tail = buffer.join('\n').trim();
  if (tail) {
    sections.push({ heading: currentHeading, text: tail });
  }

  return sections;
}

function splitParagraphsPreservingCode(sectionText: string): string[] {
  const blocks: string[] = [];
  const lines = sectionText.split(/\r?\n/);
  let current: string[] = [];
  let inCodeBlock = false;

  const flush = () => {
    const joined = current.join('\n').trim();
    if (joined) blocks.push(joined);
    current = [];
  };

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      inCodeBlock = !inCodeBlock;
      current.push(line);
      if (!inCodeBlock) flush();
      continue;
    }

    if (!inCodeBlock && line.trim() === '') {
      flush();
      continue;
    }

    current.push(line);
  }

  flush();
  return blocks;
}

function takeTrailingOverlap(text: string, overlapTokens: number): string {
  if (overlapTokens <= 0) return '';
  const words = text.trim().split(/\s+/);
  const wordCount = Math.max(1, Math.floor(overlapTokens / 1.3));
  if (words.length <= wordCount) return text.trim();
  return words.slice(-wordCount).join(' ');
}

/**
 * Splits documentation markdown into 500–800 token chunks with 100-token overlap
 * while preserving heading metadata for accurate UI citations.
 */
export function chunkDocument(
  input: ChunkDocumentInput,
  options: ChunkOptions = {},
): DocChunk[] {
  const targetTokens = options.targetTokens ?? 600;
  const maxTokens = options.maxTokens ?? 800;
  const overlapTokens = options.overlapTokens ?? 100;

  const sections = splitSectionsByHeading(input.markdown);
  if (sections.length === 0) return [];

  const chunks: DocChunk[] = [];
  let currentHeading = sections[0].heading;
  let currentText = '';
  let overlapPrefix = '';

  const commitChunk = (textToSave: string, headingForChunk: string) => {
    const normalized = textToSave.trim();
    if (!normalized) return;
    const chunkIndex = chunks.length;
    chunks.push({
      id: `${input.documentId}-chunk-${chunkIndex}`,
      documentId: input.documentId,
      title: input.title,
      slug: input.slug,
      category: input.category,
      heading: headingForChunk,
      content: normalized,
      chunkIndex,
      tokenEstimate: estimateTokens(normalized),
    });
    overlapPrefix = takeTrailingOverlap(normalized, overlapTokens);
  };

  for (const section of sections) {
    const units = splitParagraphsPreservingCode(section.text);

    for (const unit of units) {
      const unitWithHeading =
        currentText === '' && section.heading
          ? `## ${section.heading}\n\n${unit}`
          : unit;

      const candidate = currentText
        ? `${currentText}\n\n${unit}`
        : overlapPrefix
          ? `${overlapPrefix}\n\n${unitWithHeading}`
          : unitWithHeading;

      const candidateTokens = estimateTokens(candidate);

      if (candidateTokens <= maxTokens) {
        if (!currentText) {
          currentHeading = section.heading;
        }
        currentText = candidate;

        if (candidateTokens >= targetTokens) {
          commitChunk(currentText, currentHeading);
          currentText = '';
        }
      } else {
        if (currentText) {
          commitChunk(currentText, currentHeading);
        }

        // If a single unit itself exceeds maxTokens, split safely by sentences/words
        if (estimateTokens(unit) > maxTokens) {
          const words = unit.split(/\s+/);
          const maxWords = Math.max(40, Math.floor((maxTokens - 40) / 1.3));
          for (let i = 0; i < words.length; i += maxWords) {
            const sliceText = words.slice(i, i + maxWords).join(' ');
            const prefix = overlapPrefix && i > 0 ? `${overlapPrefix}\n\n` : '';
            commitChunk(`${prefix}${sliceText}`, section.heading);
          }
          currentText = '';
        } else {
          currentHeading = section.heading;
          currentText = overlapPrefix
            ? `${overlapPrefix}\n\n${unitWithHeading}`
            : unitWithHeading;
        }
      }
    }
  }

  if (currentText.trim()) {
    commitChunk(currentText, currentHeading);
  }

  return chunks;
}
