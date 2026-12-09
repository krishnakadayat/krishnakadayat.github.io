import React, { useEffect, useState } from "react";

interface TypingEffectProps {
  text: string;
  speed?: number;
  className?: string;
}

export default function TypingEffect({ text, speed = 80, className = "" }: TypingEffectProps) {
  const [display, setDisplay] = useState("");

  useEffect(() => {
    let i = 0;
    setDisplay("");
    const id = setInterval(() => {
      setDisplay((prev) => prev + text.charAt(i));
      i += 1;
      if (i >= text.length) clearInterval(id);
    }, speed);

    return () => clearInterval(id);
  }, [text, speed]);

  return (
    <span className={className}>
      {display}
      <span className="inline-block w-[1px] h-4 align-middle bg-zinc-900 dark:bg-zinc-200 ml-1 animate-pulse" />
    </span>
  );
}
