import { useEffect, useState } from "react";

export interface UseStreamingMarkdownOptions {
  throttleMs?: number;
  streaming?: boolean;
}
export interface UseStreamingMarkdownResult { content: string; pending: boolean; }

export function useStreamingMarkdown(source: string, options: UseStreamingMarkdownOptions = {}): UseStreamingMarkdownResult {
  const { throttleMs = 60, streaming = true } = options;
  const [content, setContent] = useState(() => source);
  const [pending, setPending] = useState(false);
  useEffect(() => {
    if (!streaming) { setContent(source); setPending(false); return; }
    if (source === content) { setPending(false); return; }
    setPending(true);
    const timer = setTimeout(() => { setContent(source); setPending(false); }, Math.max(0, throttleMs));
    return () => clearTimeout(timer);
  }, [content, source, streaming, throttleMs]);
  return { content, pending };
}