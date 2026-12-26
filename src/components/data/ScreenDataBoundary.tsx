"use client";

import { Component, Suspense, use, useSyncExternalStore, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ScreenSkeleton } from "@/components/ui/Skeleton";
import { ScreenDataError } from "@/lib/data/fetch-screen-data";
import { clearScreenDataCache, loadScreenData } from "@/lib/data/load-screen-data";
import { ScreenDataFormatError, type ScreenData } from "@/lib/data/screen-data";

// 画面のデータを読む。ScreenDataBoundary の中でだけ使う（読み込み中は骨組みを出し、失敗したら再試行のボタンを出す）
export function useScreenData(): ScreenData {
  return use(loadScreenData());
}

function isLoadError(error: unknown): boolean {
  return error instanceof ScreenDataError || error instanceof ScreenDataFormatError;
}

type ErrorBoundaryProps = { children: ReactNode; clearCache: () => void; errorFallback?: ReactNode };
type ErrorBoundaryState = { error: unknown };

// 失敗を出している枠。同じデータを読む枠が1つの画面にいくつもあるので、1か所で「もう一度読み込む」を押したら全部をやり直す（059）
const failedBoundaries = new Set<LoadErrorBoundary>();

// データの読み込みの失敗だけを受け止める。ほかのエラー（画面の不具合）はそのまま上（error.tsx）に渡す
class LoadErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return { error };
  }

  componentDidUpdate() {
    if (this.state.error === null) failedBoundaries.delete(this);
    else failedBoundaries.add(this);
  }

  componentDidMount() {
    if (this.state.error !== null) failedBoundaries.add(this);
  }

  componentWillUnmount() {
    failedBoundaries.delete(this);
  }

  private retry = () => {
    const { clearCache } = this.props;
    clearCache();
    for (const boundary of [...failedBoundaries]) if (boundary.props.clearCache === clearCache) boundary.setState({ error: null });
  };

  render() {
    const { error } = this.state;
    if (error === null) return this.props.children;
    if (!isLoadError(error)) throw error;
    return this.props.errorFallback ?? <LoadErrorMessage onRetry={this.retry} />;
  }
}

export function LoadErrorMessage({ onRetry }: { onRetry: () => void }) {
  return (
    <Card as="section" role="alert" className="flex flex-col items-start gap-3">
      <h2 className="text-lg font-bold">データを読み込めませんでした</h2>
      <p>通信の状態を確かめて、もう一度読み込んでください。</p>
      <Button onClick={onRetry}>もう一度読み込む</Button>
    </Card>
  );
}

const clearScreenData = () => clearScreenDataCache();

const subscribeNothing = () => () => {};

// 静的書き出しのビルドではデータを読まない（ビルド時に読むと、そのときのデータが HTML に固まってしまう）。
// ビルドとハイドレーションのあいだは骨組みを出し、ブラウザで動き出してから読み込む
// errorFallback：狭い欄で、読めなかったときに再試行のボタンの代わりに出すもの（同じ画面のどこかにボタンがあるときだけ使う）
export function ScreenDataBoundary({
  children,
  fallback = <ScreenSkeleton />,
  errorFallback,
}: {
  children: ReactNode;
  fallback?: ReactNode;
  errorFallback?: ReactNode;
}) {
  return (
    <DataBoundary fallback={fallback} errorFallback={errorFallback} clearCache={clearScreenData}>
      {children}
    </DataBoundary>
  );
}

// 読み込み中の骨組みと、失敗したときの再試行。clearCache は「もう一度読み込む」で捨てるキャッシュ
// （画面のデータは ScreenDataBoundary、地図のデータは 021 の MapDataBoundary が渡す）
export function DataBoundary({
  children,
  fallback,
  clearCache,
  errorFallback,
}: {
  children: ReactNode;
  fallback: ReactNode;
  // 同じデータを読む枠には同じ関数を渡す（1か所の再試行で全部がやり直せるように）
  clearCache: () => void;
  errorFallback?: ReactNode;
}) {
  const inBrowser = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
  if (!inBrowser) return fallback;
  return (
    <LoadErrorBoundary clearCache={clearCache} errorFallback={errorFallback}>
      <Suspense fallback={fallback}>{children}</Suspense>
    </LoadErrorBoundary>
  );
}
