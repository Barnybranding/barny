import { STAGES, humanize, stageIndex } from "@/lib/portal/format";
import type { DeliveryStatus, OrderStatus } from "@/lib/portal/types";

export function StageTracker({ orderStatus, deliveryStatus }: { orderStatus: OrderStatus; deliveryStatus: DeliveryStatus }) {
  const current = stageIndex(orderStatus, deliveryStatus);
  const special = current === -1;
  return (
    <div>
      {special && (
        <p className={`mb-4 rounded-xl px-4 py-3 text-sm font-semibold ring-1 ring-inset ${orderStatus === "cancelled" ? "bg-red-50 text-danger ring-red-200" : "bg-amber-50 text-amber-800 ring-amber-200"}`}>
          This order is {humanize(orderStatus).toLowerCase()}. Our team will be in touch in your order chat.
        </p>
      )}
      <ol className="grid grid-cols-6 gap-1" aria-label="Order progress">
        {STAGES.map((label, i) => {
          const done = !special && i < current;
          const active = !special && i === current;
          return (
            <li key={label} className="relative flex flex-col items-center text-center" aria-current={active ? "step" : undefined}>
              {i > 0 && <span aria-hidden className={`absolute right-1/2 top-3.5 h-0.5 w-full ${!special && i <= current ? "bg-plum" : "bg-line"}`} />}
              <span
                className={`relative z-10 grid size-7 place-items-center rounded-full text-xs font-bold ${
                  done ? "bg-plum text-white" : active ? "bg-brand text-white ring-4 ring-brand/20" : "bg-line text-muted"
                }`}
              >
                {done ? "✓" : i + 1}
              </span>
              <span className={`mt-2 text-[11px] font-semibold leading-tight sm:text-xs ${active ? "text-ink" : "text-muted"}`}>{label}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
