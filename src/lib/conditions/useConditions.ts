"use client";

import { useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { latestSearchParams, replaceSearchParams } from "../navigation/search-params.ts";
import type { Conditions } from "./model.ts";
import { parseConditions, writeConditions } from "./url.ts";

// 条件の変更。今の値をもとに決めるもの（人数の増減・大切にしたいことの追加と解除）は、最新の条件を受け取る関数で渡す
export type ConditionsUpdate = Partial<Conditions> | ((latest: Conditions) => Partial<Conditions>);

// 最新の URL の条件に変更を足した URL パラメータ。条件以外のパラメータは残す。押したときに呼ぶ（描画中には呼ばない）
export function updatedConditionParams(update: ConditionsUpdate): URLSearchParams {
  const params = latestSearchParams();
  const latest = parseConditions(params);
  return writeConditions({ ...latest, ...(typeof update === "function" ? update(latest) : update) }, params);
}

function setConditions(update: ConditionsUpdate): void {
  replaceSearchParams(updatedConditionParams(update));
}

// URL パラメータの条件を読み書きする（F-02）。静的書き出しではページの searchParams がビルド時に空なので、
// これを使う Client Component は必ず <Suspense> で囲む（CLAUDE.md）。
// 書きかえは履歴を増やさず、通信を待たずにすぐ反映する（057）
export function useConditions(): {
  conditions: Conditions;
  setConditions: (update: ConditionsUpdate) => void;
} {
  const searchParams = useSearchParams();
  const conditions = useMemo(() => parseConditions(searchParams), [searchParams]);
  return { conditions, setConditions };
}
