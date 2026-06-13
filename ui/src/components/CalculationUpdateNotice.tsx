import { Calculator } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useCalculationStore } from "@/stores/calculation-store";
import { routes } from "@/app/routes";
import { useT } from "@/shared/i18n";

export function CalculationUpdateNotice() {
  const t = useT();
  const result = useCalculationStore((s) => s.result);

  if (result) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-warning/40 bg-warning/10 p-3 text-sm">
      <div>
        <p className="font-medium">{t.calculation.notCalculated}</p>
        <p className="text-xs text-muted-foreground">{t.calculation.noticeHint}</p>
      </div>
      <Button asChild size="sm" variant="outline">
        <Link to={routes.berechnung}>
          <Calculator className="size-4" />
          {t.calculation.recalculate}
        </Link>
      </Button>
    </div>
  );
}
