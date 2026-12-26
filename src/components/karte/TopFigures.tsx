"use client";

import type { ReactNode } from "react";
import { DataStateMessage } from "@/components/data/DataStateMessage";
import { usePrintMode } from "@/components/print/PrintMode";
import { Skeleton } from "@/components/ui/Skeleton";
import { TradeCount } from "@/components/ui/TradeCount";
import type { Housing } from "@/lib/conditions/labels";
import { hasNoCar, type Conditions } from "@/lib/conditions/model";
import type { DataState, DistrictData, RentReference } from "@/lib/data/screen-data";
import { formatManYen } from "@/lib/format";
import { RENT_SHORT_TITLE, formatRentManYen } from "@/lib/housing/rent";
import { MARKET_CATEGORY_PHRASES } from "@/lib/karte/entries";
import { reachableErrandCount } from "@/lib/karte/errands";
import { marketCategoryOrder } from "@/lib/karte/housing";
import { useSchoolWalk } from "@/lib/school-walk/useSchoolWalk";
import { SPLIT_SCHOOL_DISTRICT, shortSchoolName } from "@/lib/school-walk/walk";
import type { DistrictId } from "@/lib/town-district/resolve";

// カルテの最初の画面の数字（059。2026-12-26 まさゆきさん）。「わが家の確認ポイント」（memo）と下のカード（card）に同じ数字を出す。
// 数え方は詳細・地区くらべと同じ関数を使い、くわしい出典は詳細で見せる。そばには「目安」「参考値」などの短い注記だけを付ける
export type FigureSize = "memo" | "card";

const NUMBER_SIZES: Readonly<Record<FigureSize, string>> = { memo: "text-3xl", card: "text-4xl" };
const UNIT_SIZES: Readonly<Record<FigureSize, string>> = { memo: "text-base", card: "text-lg" };
// 読み込み中の骨組み。数字の行と同じ高さにして、数字が出たときに下のボタンが動かないようにする
const SKELETON_HEIGHTS: Readonly<Record<FigureSize, string>> = { memo: "h-9", card: "h-10" };

function TopFigure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <p className="text-sm font-bold">{label}</p>
      {children}
    </div>
  );
}

function FigureRow({ note, children }: { note?: ReactNode; children: ReactNode }) {
  return (
    <p className="flex flex-wrap items-baseline gap-x-2">
      {children}
      {note && <span className="text-xs">{note}</span>}
    </p>
  );
}

function FigureNumber({ value, unit, size }: { value: number; unit: string; size: FigureSize }) {
  return (
    <span className={`whitespace-nowrap font-extrabold tabular-nums ${NUMBER_SIZES[size]}`}>
      {value.toLocaleString("ja-JP")}
      <span className={`ml-0.5 ${UNIT_SIZES[size]}`}>{unit}</span>
    </span>
  );
}

// 小学校まで歩く時間（半分の家）。中心市街地は通う学校が町で分かれるので、1つにまとめず学校ごとに出す
export function WalkFigure({ district, size }: { district: DistrictId; size: FigureSize }) {
  const state = useSchoolWalk(district);
  const printing = usePrintMode();
  const schools = state.status === "ready" ? state.schools : [];
  if (state.status === "loading") {
    // 読み終わる前に印刷したときは、紙に骨組みを出さない
    if (printing) return null;
    return (
      <TopFigure label={WALK_LABEL}>
        <Skeleton className={district === SPLIT_SCHOOL_DISTRICT ? "h-[3.25rem]" : SKELETON_HEIGHTS[size]} />
      </TopFigure>
    );
  }
  if (schools.length === 0) {
    return (
      <TopFigure label={WALK_LABEL}>
        <DataStateMessage state={{ status: "unavailable" }} />
      </TopFigure>
    );
  }
  if (schools.length === 1) {
    return (
      <TopFigure label={`${shortSchoolName(schools[0].name)}まで歩いて、半分の家が`}>
        <FigureRow note="目安">
          <FigureNumber value={schools[0].medianMinutes} unit="分以内" size={size} />
        </FigureRow>
      </TopFigure>
    );
  }
  return (
    <TopFigure label={`${WALK_LABEL}（目安）`}>
      <ul className="grid max-w-sm grid-cols-3 gap-2">
        {schools.map((school) => (
          <li key={school.name} className="flex flex-col">
            <span className="text-xs leading-5">{shortSchoolName(school.name)}</span>
            <span className="whitespace-nowrap text-2xl font-extrabold tabular-nums">
              {school.medianMinutes}
              <span className="ml-0.5 text-xs">分以内</span>
            </span>
          </li>
        ))}
      </ul>
    </TopFigure>
  );
}

const WALK_LABEL = "小学校まで歩いて、半分の家が";

// 車0台はバスで行ける施設の数（詳細の「バスで行ける場所」）、ほかは地区のバス停の数
export function TransportFigure({ district, car, size }: { district: DistrictData; car: Conditions["car"]; size: FigureSize }) {
  const label = transportFigureLabel(car);
  if (!hasNoCar({ car })) return <CountFigure label={label} state={district.busStops} unit="か所" size={size} />;
  const errands = district.busErrands;
  return (
    <TopFigure label={label}>
      {errands.status === "available" ? (
        <FigureRow note="主な行き先のうち">
          <FigureNumber value={reachableErrandCount(errands.value)} unit="か所" size={size} />
        </FigureRow>
      ) : (
        <DataStateMessage state={errands} />
      )}
    </TopFigure>
  );
}

function transportFigureLabel(car: Conditions["car"]): string {
  return hasNoCar({ car }) ? "バスで乗り換えなしで行ける施設" : "地区のバス停";
}

export function EvacuationFigure({ district }: { district: DistrictData }) {
  return <CountFigure label="地区の指定緊急避難場所" state={district.evacuationSites} unit="か所" size="card" />;
}

function CountFigure({ label, state, unit, size }: { label: string; state: DataState<readonly unknown[]>; unit: string; size: FigureSize }) {
  return (
    <TopFigure label={label}>
      {state.status === "available" ? (
        <FigureRow>
          <FigureNumber value={state.value.length} unit={unit} size={size} />
        </FigureRow>
      ) : (
        <DataStateMessage state={state} />
      )}
    </TopFigure>
  );
}

// 住まい（確認ポイントだけ。下のカードには前から出ている）。買うは選んだ築年の中央値と件数、借りるは飯田市の家賃の平均
export function HousingFigure({ district, rent, housing }: { district: DistrictData; rent: DataState<RentReference>; housing: Housing }) {
  const market = district.market[marketCategoryOrder(housing)[0]];
  const price = (text: string, note: ReactNode) => (
    <FigureRow note={note}>
      <span className="price-figure whitespace-nowrap text-[1.75rem] leading-9 md:text-3xl">{text}</span>
    </FigureRow>
  );
  return (
    <TopFigure label={housingFigureLabel(housing)}>
      {housing === "rent" ? (
        rent.status === "available" ? (
          price(formatRentManYen(rent.value.all), "参考値")
        ) : (
          <DataStateMessage state={rent} />
        )
      ) : market.status === "available" ? (
        price(formatManYen(market.value.median), <TradeCount count={market.value.sampleCount} size="sm" />)
      ) : (
        <DataStateMessage state={market} />
      )}
    </TopFigure>
  );
}

function housingFigureLabel(housing: Housing): string {
  if (housing === "rent") return `${RENT_SHORT_TITLE}（1か月）`;
  return `${MARKET_CATEGORY_PHRASES[marketCategoryOrder(housing)[0]]}の中央値`;
}

// 確認ポイントの、データを待つあいだの形。名前は条件だけで決まるので先に出す
export function MemoFigureSkeleton({ card, conditions }: { card: "transport" | "housing"; conditions: Pick<Conditions, "car" | "housing"> }) {
  return (
    <TopFigure label={card === "housing" ? housingFigureLabel(conditions.housing) : transportFigureLabel(conditions.car)}>
      <Skeleton className={SKELETON_HEIGHTS.memo} />
    </TopFigure>
  );
}
