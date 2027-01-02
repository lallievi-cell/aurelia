import { ChevronDown, ReceiptText } from "lucide-react";
import type { SaleReceipt } from "@/tycoon/engine/saleReceipt";
import { BALANCE } from "@/tycoon/balance";
import "./productReceipt.css";

const causes = {
  "no-analyst": "Il lotto aspettava i controlli. Nessun analista assegnato al laboratorio.",
  checks: "Il lotto doveva ancora superare i controlli.",
  queued: "Il lotto era ancora in coda.",
  making: "Il lotto era ancora in produzione.",
  scrap: "Il lotto è stato scartato ai controlli.",
  stock: "Le scorte disponibili non bastavano.",
};

function advice(reason: NonNullable<SaleReceipt["shortage"]>) {
  switch (reason) {
    case "no-analyst":
      return "Assegna un analista al Laboratorio QC.";
    case "checks":
      return "Verifica i tempi dei controlli o usa un terzista.";
    case "queued":
      return "Controlla la coda o affida le prossime vendite a un terzista.";
    case "making":
    case "scrap":
    case "stock":
      return "Per coprire le prossime richieste puoi usare un terzista.";
  }
}

export function ProductReceipt({ sale }: { sale: SaleReceipt }) {
  const lost = sale.requested - sale.fromStock - sale.external;
  const label = !sale.requested
    ? "Nessuna richiesta"
    : lost
      ? lost === 1
        ? "1 vendita persa"
        : lost + " vendite perse"
      : sale.external
        ? "Con il terzista"
        : "Tutte servite";
  const parts = [
    { id: "stock", label: "Da scorta", count: sale.fromStock },
    { id: "partner", label: "Terzista", count: sale.external },
    { id: "lost", label: "Perse", count: lost },
  ];
  return (
    <details className="product-receipt" data-testid="product-receipt" data-loss={lost > 0}>
      <summary>
        <ReceiptText size={19} aria-hidden />
        <span>
          S{sale.week} · {label}
        </span>
        <strong data-testid="last-product-revenue">{sale.revenue.toLocaleString("it-IT")} €</strong>
        <ChevronDown size={18} aria-hidden />
      </summary>
      <div className="receipt-body" data-testid="product-breakdown">
        <dl>
          <div>
            <dt>Interesse al prezzo base</dt>
            <dd>{sale.reference}</dd>
          </div>
          <div>
            <dt>Richieste al {sale.price}%</dt>
            <dd>{sale.requested}</dd>
          </div>
          <div>
            <dt>Scorte prima della vendita</dt>
            <dd>{sale.stockBefore}</dd>
          </div>
        </dl>
        {sale.requested > 0 ? (
          <>
            <div className="receipt-strip" aria-hidden>
              {parts.map((part) => (
                <i key={part.id} data-part={part.id} style={{ flex: part.count }} />
              ))}
            </div>
            <div className="receipt-counts">
              {parts.map((part) => (
                <span key={part.id} data-part={part.id}>
                  {part.label} <b>{part.count}</b>
                </span>
              ))}
            </div>
          </>
        ) : (
          <p>La quota era a zero. Uno sconto sotto il 90% può riportare clienti.</p>
        )}
        {sale.shortage && (
          <p>
            <b>{causes[sale.shortage]}</b> {advice(sale.shortage)}
          </p>
        )}
        {sale.external > 0 && (
          <p>
            Il terzista ha coperto le richieste rimaste. Su queste incassi il{" "}
            {Math.round(BALANCE.ownProduct.outsourceMarginMul * 100)}%.
          </p>
        )}
      </div>
    </details>
  );
}
