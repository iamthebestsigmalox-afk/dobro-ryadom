// Индикатор появляется только если страница грузится дольше ~0,35 с — быстрые переходы остаются «чистыми»
export default function Loading() {
  return (
    <div
      className="container-page flex flex-1 items-center justify-center py-24"
      style={{ animation: "loader-in 0.25s ease-out 0.35s both" }}
      aria-busy="true"
    >
      <span className="size-10 animate-spin rounded-full border-4 border-brand-200 border-t-brand-500" />
    </div>
  );
}
