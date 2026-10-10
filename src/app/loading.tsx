export default function Loading() {
  return (
    <div className="container-page flex flex-1 items-center justify-center py-24" aria-busy="true">
      <span className="size-10 animate-spin rounded-full border-4 border-brand-200 border-t-brand-500" />
    </div>
  );
}
