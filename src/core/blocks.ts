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

interface FenceMarker {
  character: string;
  length: number;
}

function getFenceMarker(line: string): FenceMarker | null {
  const match = /^\s{0,3}(`{3,}|~{3,})(?:.*)?$/.exec(line);
  if (!match) return null;
  const marker = match[1];
  return { character: marker[0], length: marker.length };
}

function closesFence(line: string, opening: FenceMarker): boolean {
  const marker = getFenceMarker(line);
  return marker !== null && marker.character === opening.character && marker.length >= opening.length;
}

/** Split Markdown at blank lines while keeping fenced code in one block. */
export function splitMarkdownBlocks(source: string): MarkdownBlock[] {
  if (source === "") return [];
  const lines = source.split("\n");
  const blocks: string[] = [];
  let current: string[] = [];
  let openingFence: FenceMarker | null = null;
  const flush = () => {
    if (current.length > 0) blocks.push(current.join("\n"));
    current = [];
  };
  for (const line of lines) {
    if (line.trim() === "" && openingFence === null) { flush(); continue; }
    current.push(line);
    const marker = getFenceMarker(line);
    if (openingFence === null && marker !== null) openingFence = marker;
    else if (openingFence !== null && closesFence(line, openingFence)) openingFence = null;
  }
  flush();
  const lastIsIncomplete = openingFence !== null && blocks.length > 0;
  return blocks.map((content, index) => ({ index, content, key: `${index}-${hash(content)}`, incomplete: lastIsIncomplete && index === blocks.length - 1 }));
}

export function isIncompleteMarkdownBlock(block: MarkdownBlock): boolean {
  return block.incomplete;
}