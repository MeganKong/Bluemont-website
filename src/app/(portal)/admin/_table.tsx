// Owner: Megan. The officer tables. They scroll sideways on small screens.
import { EmptyState, focusRing } from "@/components/volunteer/ui";

export function Table({ head, empty, children }: { head: string[]; empty: boolean; children: React.ReactNode }) {
  if (empty) return <EmptyState title="All caught up" text="Nothing here for this chapter." />;
  return (
    <div tabIndex={0} className={`overflow-x-auto rounded-2xl border border-portal-line bg-portal-surface ${focusRing}`}>
      <table className="w-full border-collapse text-sm whitespace-nowrap">
        <thead>
          <tr>{head.map((h) => <th key={h} scope="col" className="border-b border-portal-line px-3 py-2.5 text-left text-xs font-extrabold text-portal-muted">{h}</th>)}</tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function Cell({ children }: { children: React.ReactNode }) {
  return <td className="border-b border-portal-sand px-3 py-2.5">{children}</td>;
}
