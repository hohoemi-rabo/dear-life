import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ManualDataList, MarketCounts, SourceList } from "@/components/about/AboutDataLive";
import { CollapsibleSection } from "@/components/about/CollapsibleSection";
import { DataStateLegend } from "@/components/data/DataStateMessage";
import { InstallGuide } from "@/components/pwa/InstallGuide";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { SQUARE_METER } from "@/lib/format";
import { ILLUSTRATION_NOTE, PERSONAL_SERVICE_NOTE, REINFOLIB_API_CREDIT } from "@/lib/credits";
import { EXAMPLE_LAND_AREA } from "@/lib/karte/housing";
import { MASCOT_NAME } from "@/lib/mascot/assets";
import { NOTICES } from "@/lib/notices";
import { CONTACT_PATH, TARGET_DISTRICTS_LABEL } from "@/lib/site";

export const metadata: Metadata = {
  title: "データについて",
};

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <Card as="section" aria-labelledby={id} className="flex flex-col gap-3">
      <h2 id={id} className="text-lg font-bold">
        {title}
      </h2>
      {children}
    </Card>
  );
}

// 利用上の注意（要件 8章「表示の注意書き」）。各画面に出しているものを、ここにもまとめて出す
const USAGE_NOTICES = [NOTICES.market, NOTICES.mapPosition, NOTICES.schoolDistrict, NOTICES.support, NOTICES.events, NOTICES.carFree];

// データについて（022・F-08・7.3）。出典・対象時点・確認日・集計方法・クレジットをまとめる。
// 出典の一覧と件数はデータベースから読み、ほかの説明は読み込みを待たずに出す
export default function AboutDataPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-extrabold">データについて</h1>
      <p>このページでは、画面に出している情報の出典・対象時点・確認日と、相場の計算のしかたをまとめています。</p>

      <Section id="about-service" title="このサービスについて">
        <p className="font-bold">{PERSONAL_SERVICE_NOTE}</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>対象は飯田市の{TARGET_DISTRICTS_LABEL}の4地区だけです。点数やランキング、おすすめの地区は出しません。</li>
          <li>会員登録はありません。選んだ条件は、ページのアドレス（URL）に入ります。ページを開くときに、アドレスと一緒に配信元のサーバーへ届きますが、サーバーに条件を保存する機能はありません。</li>
          <li>
            この端末には、最後に見た画面とそのときの条件、「わが家の下見プラン」に入れた項目の種類（地区ごと）、{MASCOT_NAME}
            のエプロンの色を残します。圏外でも見られるように、画面の部品と公開データも残します。ブラウザのサイトのデータを消すと、すべて消えます。
          </li>
          {/* 独自ドメインの側（Cloudflare の設定）で入っていて、コードにはない（058） */}
          <li>
            見られた回数などを知って改善するために、アクセス解析（Cloudflare Web Analytics）を使っています。見られた画面・どのサイトから来たか・端末やブラウザの種類・国・表示の速さなどをまとめて見るもので、個人を特定するためには使いません。
          </li>
          <li>{ILLUSTRATION_NOTE}</li>
        </ul>
        <InstallGuide />
      </Section>

      <Section id="about-notices" title="利用上の注意">
        <ul className="list-disc space-y-1 pl-5">
          {USAGE_NOTICES.map((notice) => (
            <li key={notice}>{notice}</li>
          ))}
        </ul>
      </Section>

      <Section id="about-states" title="「該当なし」と「データ未取得」">
        <DataStateLegend place="その地区" />
      </Section>

      <CollapsibleSection id="about-market" title="住まいの相場の計算のしかた">
        <p>
          国土交通省 不動産情報ライブラリの取引価格情報（飯田市）を、地区ごとに集計しています。現在の売り出し価格ではなく、過去の取引の参考値です。
        </p>
        <MarketCounts />
        <ol className="list-decimal space-y-2 pl-5">
          <li>対象期間は、いちばん新しい四半期から20四半期前まで（両端を含む約5年分）です。新しい四半期が公開されたら、古い四半期を外して計算し直します。</li>
          <li>取引の町名を、町名と地区の対応表に当てはめて地区に振り分けます。</li>
          <li>「調停・競売等」「関係者間取引」「隣地の購入」の取引は、ふつうの売り買いと値段の決まり方が違うため除いています。</li>
          <li>
            土地は種類が「宅地(土地)」の取引で、1{SQUARE_METER}あたりの値段の中央値を出します。1{SQUARE_METER}あたりの値段がない取引は、総額を面積で割って補います。
            {EXAMPLE_LAND_AREA}
            {SQUARE_METER}のときの目安も添えます。地区くらべでは、下位25%〜上位25%の幅も出します。
          </li>
          <li>
            中古戸建ては種類が「宅地(土地と建物)」で、用途に住宅を含む（または空欄の）取引です。築年数（取引の年−建てた年）で「築20年以内」「築21年以上」に分け、総額の中央値を出します。建てた年がわからない取引はどちらにも入れません。
          </li>
          <li>「中央値」は、値段を安い順に並べたときにちょうど真ん中に来る値です。極端に高い・安い取引に引っぱられにくい値です。</li>
          <li>すべての値に、もとにした取引の件数を「取引〇件・参考値」の形で付けています。</li>
        </ol>
        <p>
          地区くらべの「いまの街と」で並べる都市（東京23区・横浜市・名古屋市・大阪市・長野市・松本市）の相場も、同じ不動産情報ライブラリの取引から、飯田の地区と同じ対象期間・同じ除外・同じ分け方で中央値を出しています。東京23区と政令市は、すべての区の取引を合わせた値です。すべての区の取引を取り込み終えるまでは「データ未取得」と出します。
        </p>
      </CollapsibleSection>

      <CollapsibleSection id="about-sources" title="出典">
        <p>{REINFOLIB_API_CREDIT}</p>
        <p className="text-sm text-ink-muted">
          自動で取り込むデータは取得日、手で確かめたデータは確認日を出しています。どのデータも、元のデータを地区ごとにまとめるなど加工して使っています。
        </p>
        <SourceList />
      </CollapsibleSection>

      <CollapsibleSection id="about-manual" title="手でまとめた情報">
        <ManualDataList />
        <section aria-labelledby="about-compare-cities" className="flex flex-col gap-2">
          <h3 id="about-compare-cities" className="font-bold">
            いまの街とくらべる値（気象・水害・人口）
          </h3>
          <p>
            地区くらべの「いまの街と」と防災カルテに出す気象の平年値（気象庁）、水害の被害額（国土交通省 水害統計調査）、人口密度と15歳未満の割合（令和2年国勢調査）は、それぞれの統計の表から運営者が手で書き写しています。値ごとに対象期間と確認日を付け、まだ書き写していない値は「データ未取得」と出します。
          </p>
        </section>
        <section aria-labelledby="about-scenes" className="flex flex-col gap-2">
          <h3 id="about-scenes" className="font-bold">
            くらしの場面の文章
          </h3>
          <p>
            季節と条件ごとのひな形に、上の出典のデータを差し込んで作っています。文には「データ」「地区の情報」「想定」の印を付けています。「想定」は場面をつなぐための作った文で、数字・施設名・地区の評価は入れていません。
          </p>
        </section>
      </CollapsibleSection>

      <Section id="about-map" title="地図">
        <p>地図の画面の背景の地図・航空写真・立体の建物は、Google マップを使っています。地図データの出典は、地図の右下に Google が表示しています。</p>
        <p className="text-sm text-ink-muted">{NOTICES.mapPosition}施設の位置は、上の出典の緯度経度や住所をもとにしています。</p>
      </Section>

      <Section id="about-contact" title="お問い合わせ">
        <p>データの誤りや、使い方の質問などを送れます。返信はできません。</p>
        <ButtonLink href={CONTACT_PATH} variant="secondary" className="self-start">
          お問い合わせへ
        </ButtonLink>
      </Section>
    </div>
  );
}
