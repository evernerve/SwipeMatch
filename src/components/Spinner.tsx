export default function Spinner() {
  return (
    <div className="grid flex-1 place-items-center" role="status" aria-label="Loading">
      <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-gray-200 border-t-ink" />
    </div>
  );
}
