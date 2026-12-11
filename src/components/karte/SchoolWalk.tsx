"use client";

import { useEffect, useState } from "react";
import { DataStateMessage } from "@/components/data/DataStateMessage";
import { usePrintMode } from "@/components/print/PrintMode";
import { Skeleton } from "@/components/ui/Skeleton";
import { loadSchoolWalkData } from "@/lib/school-walk/load";
import {
  WALK_BANDS,
  WALK_METERS_PER_MINUTE,
  formatWalkKilometers,
  lookupWalk,
  shortSchoolName,
  type LngLat,
  type SchoolWalk,
  type SchoolWalkData,
} from "@/lib/school-walk/walk";
import type { DistrictId } from "@/lib/town-district/resolve";
import { NoticeBox, PanelTitle } from "./DetailCard";
import { WalkTimeMap } from "./WalkTimeMap";

// 小学校まで歩いて何分？（053。見本 karte-detail-childcare-walk-*.png）。カルテの子育て・学校の「通う学校（学区）」のタブの下に出す。
// 数字2つ（中心市街地は3校の表）→ 地図を押す → 押した場所の時間、の流れはどの地区も同じ（2026-12-11 まさゆきさん）

type LoadState = { status: "loading" } | { status: "ready"; data: SchoolWalkData } | { status: "failed" };

export function SchoolWalkPanel({ district, districtName }: { district: DistrictId; districtName: string }) {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  useEffect(() => {
    let active = true;
    loadSchoolWalkData().then(
      (data) => active && setState({ status: "ready", data }),
      (error: unknown) => {
        console.warn(error);
        if (active) setState({ status: "failed" });
      },
    );
    return () => {
      active = false;
    };
  }, []);

  if (state.status === "loading") return <Skeleton className="h-64 w-full" />;
  // 半分の家の時間が短い順（見本の中心市街地の表の順）
  const schools = state.status === "ready" ? [...state.data.schools.filter((school) => school.district === district)].sort((a, b) => a.medianMinutes - b.medianMinutes) : [];
  if (schools.length === 0) {
    return (
      <div className="flex flex-col gap-3">
        <PanelTitle prop="childcare-zone-map" title="小学校まで、歩いて何分？" />
        <DataStateMessage state={{ status: "unavailable" }} />
      </div>
    );
  }
  return <SchoolWalkBody schools={schools} districtName={districtName} />;
}

function SchoolWalkBody({ schools, districtName }: { schools: readonly SchoolWalk[]; districtName: string }) {
  const printing = usePrintMode();
  const [point, setPoint] = useState<LngLat | null>(null);
  const single = schools.length === 1;
  const short = shortSchoolName(schools[0].name);
  return (
    <div className="flex flex-col gap-3">
      <PanelTitle
        prop="childcare-zone-map"
        title={single ? `${short}まで、歩いて何分？` : "小学校まで、歩いて何分？"}
        description={
          single
            ? `家から${short}まで、子どもが道を歩いたときの時間です。`
            : `${districtName}は、住む町で通う小学校が${schools.length}つに分かれます。`
        }
      />
      {single ? <WalkFigures school={schools[0]} /> : <WalkTable schools={schools} />}
      {!printing && <p className="text-sm font-bold">候補の家のあたりを、地図で押してください</p>}
      <WalkTimeMap schools={schools} point={printing ? null : point} onPoint={setPoint} interactive={!printing} />
      {!printing && <WalkResult point={point} schools={schools} />}
      <WalkLegend />
      <NoticeBox
        title="歩く時間は目安です"
        body={`平らな道を子どもの足（1分に${WALK_METERS_PER_MINUTE}m）で歩いた目安です。坂道と信号待ちは入っていません。校区は国のデータの大まかな範囲で計算しています。`}
      />
    </div>
  );
}

// 大きい数字2つ（上郷・鼎・伊賀良）
function WalkFigures({ school }: { school: SchoolWalk }) {
  return (
    <div className="grid grid-cols-2 gap-2 md:gap-3">
      <WalkFigure label="半分の家が" minutes={school.medianMinutes} />
      <WalkFigure label="8割の家が" minutes={school.p80Minutes} />
    </div>
  );
}

function WalkFigure({ label, minutes }: { label: string; minutes: number }) {
  return (
    <div className="flex break-inside-avoid flex-col gap-1 rounded-button border border-line bg-surface px-4 py-3">
      <span className="text-sm font-bold">{label}</span>
      <p className="text-4xl font-extrabold tabular-nums md:text-5xl">
        {minutes}
        <span className="ml-1 text-lg md:text-xl">分以内</span>
      </p>
    </div>
  );
}

// 3校の表（中心市街地）
function WalkTable({ schools }: { schools: readonly SchoolWalk[] }) {
  return (
    <table className="w-full text-left">
      <caption className="sr-only">小学校ごとの歩く時間</caption>
      <thead className="text-xs text-ink-muted">
        <tr>
          <th scope="col" className="py-1 pr-3 font-normal">
            小学校
          </th>
          <th scope="col" className="py-1 pr-3 font-normal">
            半分の家が
          </th>
          <th scope="col" className="py-1 font-normal">
            8割の家が
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {schools.map((school) => (
          <tr key={school.name}>
            <th scope="row" className="py-2 pr-3 text-left font-bold">
              {shortSchoolName(school.name)}
            </th>
            <td className="py-2 pr-3">
              <Minutes minutes={school.medianMinutes} />
            </td>
            <td className="py-2">
              <Minutes minutes={school.p80Minutes} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Minutes({ minutes }: { minutes: number }) {
  return (
    <span className="whitespace-nowrap">
      <span className="text-2xl font-extrabold tabular-nums">{minutes}</span>
      <span className="text-sm">分以内</span>
    </span>
  );
}

// 押した場所の結果（薄い緑の箱）
function WalkResult({ point, schools }: { point: LngLat | null; schools: readonly SchoolWalk[] }) {
  const result = point === null ? null : lookupWalk(point, schools);
  return (
    <div aria-live="polite" className="rounded-card bg-primary-soft p-3 md:p-4">
      {result === null ? (
        <p className="py-3 text-center text-sm">地図を押すと、ここに時間が出ます</p>
      ) : result.status === "outside" ? (
        <p className="py-3 text-center text-sm">押した場所は、この地区の小学校の校区の外です</p>
      ) : result.status === "sparse" ? (
        <p className="py-3 text-center text-sm">このあたりは家が少なく、目安を出していません</p>
      ) : (
        <div className="flex flex-col gap-1">
          <p className="text-sm font-bold">押した場所から{shortSchoolName(result.school.name)}まで</p>
          <p className="flex flex-wrap items-baseline gap-x-3">
            <span>
              だいたい
              <span className="mx-1 text-4xl font-extrabold tabular-nums">{result.minutes}</span>
              <span className="text-lg font-bold">分</span>
            </span>
            <span className="text-sm">（道のりで{formatWalkKilometers(result.meters)}）</span>
          </p>
        </div>
      )}
    </div>
  );
}

// 色の見方（6段階）
function WalkLegend() {
  return (
    <ul aria-label="色の見方" className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
      {WALK_BANDS.map((band) => (
        <li key={band.label} className="flex items-center gap-1">
          <span aria-hidden="true" className="size-3 rounded-sm" style={{ backgroundColor: band.color }} />
          {band.label}
        </li>
      ))}
    </ul>
  );
}
