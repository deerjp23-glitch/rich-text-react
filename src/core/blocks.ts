export interface MarkdownBlock {
  index: number;
  content: string;
  key: string;
  incomplete: boolean;
}

function hash(value: string): string {
  let result = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    result ^= value.charCodeAt(index);
    result = Math.imul(result, 16777619);
  }
  return (result >>> 0).toString(36);
}

function isFenceLine(line: string): boolean {
  return /^\s{0,3}(`{3,}|~{3,})(?:.*)?$/.test(line);
}

/** Split Markdown at blank lines while keeping fenced code in one block. */
export function splitMarkdownBlocks(source: string): MarkdownBlock[] {
  if (source === "") return [];
  const lines = source.split("\n");
  const blocks: string[] = [];
  let current: string[] = [];
  let fenced = false;
  const flush = () => {
    if (current.length > 0) blocks.push(current.join("\n"));
    current = [];
  };
  for (const line of lines) {
    if (line.trim() === "" && !fenced) { flush(); continue; }
    current.push(line);
    if (isFenceLine(line)) fenced = !fenced;
  }
  flush();
  const lastIsIncomplete = fenced && blocks.length > 0;
  return blocks.map((content, index) => ({ index, content, key: `${index}-${hash(content)}`, incomplete: lastIsIncomplete && index === blocks.length - 1 }));
}

export function isIncompleteMarkdownBlock(block: MarkdownBlock): boolean {
  return block.incomplete;
}