"use client";

import { DataStateLabel } from "@/components/data/DataStateMessage";
import { usePrintMode } from "@/components/print/PrintMode";
import { Skeleton } from "@/components/ui/Skeleton";
import type { DistrictData } from "@/lib/data/screen-data";
import { districtSchoolZones } from "@/lib/karte/school-zones";
import { useSchoolWalk } from "@/lib/school-walk/useSchoolWalk";
import { SPLIT_SCHOOL_DISTRICT, shortSchoolName, type SchoolWalk } from "@/lib/school-walk/walk";
import type { CellSize } from "./rows";

type WalkMinutes = Pick<SchoolWalk, "name" | "medianMinutes" | "p80Minutes">;

const NUMBER_SIZES: Readonly<Record<CellSize, string>> = { compact: "text-xl font-bold", large: "text-3xl font-extrabold", pair: "text-2xl font-extrabold" };

// 読み込み中に高さをとっておくための仮の値（画面には出さない）
const PLACEHOLDER: WalkMinutes = { name: "小学校", medianMinutes: 0, p80Minutes: 0 };

// 小学校まで歩く時間のマス（060）。数字はカルテの詳細（053）と同じファイルの値をそのまま出す。速い・遅いの色や順位は付けない
export function SchoolWalkCell({ district, size }: { district: DistrictData; size: CellSize }) {
  const state = useSchoolWalk(district.id);
  const printing = usePrintMode();
  if (state.status === "loading" && !printing) {
    return (
      <div className="relative">
        <div aria-hidden="true" className="invisible">
          <WalkList schools={district.id === SPLIT_SCHOOL_DISTRICT ? [PLACEHOLDER, PLACEHOLDER, PLACEHOLDER] : [PLACEHOLDER]} size={size} />
        </div>
        <Skeleton className="absolute inset-0" />
      </div>
    );
  }
  if (state.status !== "ready" || state.schools.length === 0) return <DataStateLabel state={{ status: "unavailable" }} />;
  return <WalkList schools={inZoneOrder(state.schools, district)} size={size} />;
}

// 学校の並びは、すぐ上の「通う小学校（学区）」の行にそろえる（時間の短い順にすると順位に見えるため）
function inZoneOrder(schools: readonly SchoolWalk[], district: DistrictData): readonly SchoolWalk[] {
  const zones = districtSchoolZones(district);
  if (zones.status !== "available") return schools;
  const order = zones.value.elementarySchools;
  const position = (school: SchoolWalk) => {
    const index = order.indexOf(school.name);
    return index === -1 ? order.length : index;
  };
  return [...schools].sort((a, b) => position(a) - position(b));
}

// 学校が1つの地区は数字2つだけ、町で分かれる地区（中心市街地）は学校ごとに名前を付けて分ける
function WalkList({ schools, size }: { schools: readonly WalkMinutes[]; size: CellSize }) {
  if (schools.length === 1) return <WalkFigures school={schools[0]} size={size} />;
  return (
    <ul className="flex flex-col gap-2">
      {schools.map((school, index) => (
        <li key={`${school.name}-${index}`} className="break-inside-avoid">
          <span className={`block font-bold ${size === "large" ? "text-base" : "text-sm"}`}>{shortSchoolName(school.name)}</span>
          <WalkFigures school={school} size={size} />
        </li>
      ))}
    </ul>
  );
}

function WalkFigures({ school, size }: { school: WalkMinutes; size: CellSize }) {
  return (
    <span className="flex flex-col">
      <WalkFigure label="半分の家が" minutes={school.medianMinutes} size={size} />
      <WalkFigure label="8割の家が" minutes={school.p80Minutes} size={size} />
    </span>
  );
}

function WalkFigure({ label, minutes, size }: { label: string; minutes: number; size: CellSize }) {
  return (
    <span className="flex flex-wrap items-baseline gap-x-1.5">
      <span className="min-w-[5em] text-sm text-ink-muted">{label}</span>
      <span className="whitespace-nowrap">
        <span className={`tabular-nums ${NUMBER_SIZES[size]}`}>{minutes}</span>
        <span className="ml-0.5 text-sm font-bold">分以内</span>
      </span>
    </span>
  );
}
