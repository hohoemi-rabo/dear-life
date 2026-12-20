"use client";

import { OPENING_ID, OPENING_SCRIPT, OPENING_WORDS } from "@/lib/top/opening";
import styles from "./TopOpening.module.css";

// トップを開いたときに、短い言葉をふわっと出して、さっと消す（056）。出すかどうかは OPENING_SCRIPT が決める。
// 飾りなので読み上げない（読み上げの人には、後ろのトップがはじめから読める）
export function TopOpening() {
  return (
    <>
      {/* data-opening は React より先にスクリプトが付けるので、サーバーの HTML との違いを見逃してもらう */}
      <div id={OPENING_ID} aria-hidden="true" suppressHydrationWarning className={`${styles.cover} bg-kinari font-sans text-ink print:hidden`}>
        <div className={styles.words}>
          <p className={styles.lead}>
            {Array.from(OPENING_WORDS.lead, (char, index) => (
              <span key={index} className={styles.char} style={{ "--index": index } as React.CSSProperties}>
                {char}
              </span>
            ))}
          </p>
          <div className={styles.body}>
            {OPENING_WORDS.body.map((line, index) => (
              <p key={line} className={styles.line} style={{ "--index": index } as React.CSSProperties}>
                {line}
              </p>
            ))}
          </div>
        </div>
      </div>
      {/* 画面の中で移ってきたときに React が作るスクリプトは動かない。動かす印を付けずに作り、開発中の警告も出さない */}
      <script
        type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: OPENING_SCRIPT }}
      />
    </>
  );
}
