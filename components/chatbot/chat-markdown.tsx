import { Inline } from "@/components/user-guide/inline";
import { parseBlocks } from "@/lib/chatbot-text";

/** The assistant's reply as paragraphs and lists. Links are checked first and no HTML is ever injected. */
export function ChatMarkdown({ text }: { text: string }) {
  return <>
    {parseBlocks(text).map((block, index) => {
      if (block.kind === "p") return <p key={index} className="chat-p"><Inline text={block.text} /></p>;
      const Tag = block.kind === "ul" ? "ul" : "ol";
      return <Tag key={index} className={block.kind === "ul" ? "chat-list list-disc" : "chat-list list-decimal"}>
        {block.items.map((item, i) => <li key={i}><Inline text={item} /></li>)}
      </Tag>;
    })}
  </>;
}
