import { useEffect, useState } from "react";
import type { DistrictId } from "../town-district/resolve.ts";
import { loadSchoolWalkData, loadedSchoolWalkData } from "./load.ts";
import type { SchoolWalk, SchoolWalkData } from "./walk.ts";

export type SchoolWalkState = { status: "loading" } | { status: "ready"; schools: readonly SchoolWalk[] } | { status: "failed" };

// 地区の小学校の歩く時間（053・059）。学校は半分の家の時間が短い順。
// もう読めていれば最初の描画から値を返す（印刷用の中身は作ったその場で印刷するので、読み込み中の骨組みを紙に出さない）
export function useSchoolWalk(district: DistrictId): SchoolWalkState {
  const [data, setData] = useState<SchoolWalkData | null>(loadedSchoolWalkData);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    loadSchoolWalkData().then(
      (loaded) => active && setData(loaded),
      (error: unknown) => {
        console.warn(error);
        if (active) setFailed(true);
      },
    );
    return () => {
      active = false;
    };
  }, []);
  if (data === null) return { status: failed ? "failed" : "loading" };
  return { status: "ready", schools: data.schools.filter((school) => school.district === district).sort((a, b) => a.medianMinutes - b.medianMinutes) };
}

// 読み終わったか（読めなかったときも true）。印刷を始めてよいかを決めるのに使う（060）
export function useSchoolWalkSettled(): boolean {
  const [settled, setSettled] = useState(() => loadedSchoolWalkData() !== null);
  useEffect(() => {
    let active = true;
    const settle = () => active && setSettled(true);
    // 読めなかったことの記録は、数字を出す useSchoolWalk の側でする
    loadSchoolWalkData().then(settle, settle);
    return () => {
      active = false;
    };
  }, []);
  return settled;
}
