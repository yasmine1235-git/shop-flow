import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, DollarSign, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export interface DbCurrencyRate {
  id: string;
  date: string;
  usdToTnd: number;
  eurToTnd: number;
  createdAt: string | null;
}

async function fetchCurrencyRates(): Promise<DbCurrencyRate[]> {
  const res = await fetch("/api/currency-rates");
  if (!res.ok) throw new Error("Failed to fetch currency rates");
  return res.json();
}

const emptyForm = {
  date: new Date().toISOString().slice(0, 10),
  usdToTnd: 3.1,
  eurToTnd: 3.35,
};

export default function CurrencyRatesList() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: rates, isLoading, error } = useQuery({
    queryKey: ["admin", "currency-rates"],
    queryFn: fetchCurrencyRates,
  });

  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().slice(0, 10)
  );

  // Mutation pour créer manuellement
  const createMutation = useMutation({
    mutationFn: async (data: typeof emptyForm) => {
      const res = await fetch("/api/currency-rates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Failed to create");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "currency-rates"] });
      setDialogOpen(false);
      setForm(emptyForm);
      toast({ title: "Taux de change ajouté ✓" });
    },
    onError: (e: Error) =>
      toast({ title: "Erreur", description: e.message, variant: "destructive" }),
  });

  // Mutation pour récupérer le taux du jour
  const fetchTodayMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/currency-rates/fetch-today", {
        method: "POST",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Échec récupération");
      }
      return res.json();
    },
      onSuccess: (data) => {
        console.log("FETCH TODAY RESPONSE:", data);
        queryClient.invalidateQueries({ queryKey: ["admin", "currency-rates"] });

        if (data.rate) {
          toast({
            title: "Taux déjà présent",
            description: `1 USD = ${data.rate.usdToTnd.toFixed(3)} TND, 1 EUR = ${data.rate.eurToTnd.toFixed(3)} TND`,
          });
        } else {
          toast({
            title: "Taux récupéré ✓",
            description: `1 USD = ${data.usdToTnd.toFixed(3)} TND, 1 EUR = ${data.eurToTnd.toFixed(3)} TND`,
          });
        }
      },
    onError: (e: Error) => {
      toast({
        title: "Échec récupération automatique",
        description: e.message,
        variant: "destructive",
      });
    },
  });

  // Mutation pour récupérer un taux historique par date
  const fetchByDateMutation = useMutation({
    mutationFn: async (date: string) => {
      const res = await fetch("/api/currency-rates/fetch-by-date", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Échec récupération");
      }
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "currency-rates"] });
      if (data.message?.includes("déjà existant")) {
        toast({
          title: "Taux déjà présent",
          description: "Le taux pour cette date existe déjà",
        });
      } else {
        toast({
          title: "Taux récupéré ✓",
          description: `1 USD = ${data.usdToTnd.toFixed(3)} TND, 1 EUR = ${data.eurToTnd.toFixed(3)} TND`,
        });
      }
    },
    onError: (e: Error) => {
      toast({
        title: "Erreur récupération",
        description: e.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate(form);
  };

  if (error) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-destructive">
        Erreur: {(error as Error).message}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="font-serif text-3xl tracking-tight">Taux de change</h1>
          <p className="text-muted-foreground mt-1">
            Gérer les taux USD et EUR → TND par jour
          </p>
        </div>

        {/* Actions */}
        <div className="flex gap-2 items-center">
          {/* Input pour date historique */}
          <Input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-[160px]"
          />
          <Button
            onClick={() => fetchByDateMutation.mutate(selectedDate)}
            variant="outline"
            disabled={fetchByDateMutation.isPending}
          >
            <RefreshCw
              className={`h-4 w-4 mr-2 ${
                fetchByDateMutation.isPending ? "animate-spin" : ""
              }`}
            />
            {fetchByDateMutation.isPending ? "Récupération..." : "Récupérer"}
          </Button>

          {/* Taux du jour */}
          <Button
            onClick={() => fetchTodayMutation.mutate()}
            variant="outline"
            disabled={fetchTodayMutation.isPending}
          >
            <RefreshCw
              className={`h-4 w-4 mr-2 ${
                fetchTodayMutation.isPending ? "animate-spin" : ""
              }`}
            />
            {fetchTodayMutation.isPending ? "Récupération..." : "Taux du jour"}
          </Button>

          {/* Ajouter manuel */}
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Ajouter manuellement
          </Button>
        </div>
      </div>

      {/* Table des taux */}
      <div className="rounded-md border">
        {isLoading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : rates && rates.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>1 USD =</TableHead>
                <TableHead>1 EUR =</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rates.map((rate) => (
                <TableRow key={rate.id}>
                  <TableCell className="font-medium">{rate.date}</TableCell>
                  <TableCell>{rate.usdToTnd.toFixed(3)} TND</TableCell>
                  <TableCell>{rate.eurToTnd.toFixed(3)} TND</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <div className="p-12 text-center text-muted-foreground">
            <DollarSign className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p className="text-lg font-medium">Aucun taux enregistré</p>
            <p className="text-sm">
              Cliquez sur "Récupérer taux" ou ajoutez manuellement
            </p>
          </div>
        )}
      </div>

      {/* Dialog Ajout manuel */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nouveau taux de change</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                type="date"
                value={form.date}
                onChange={(e) =>
                  setForm((f) => ({ ...f, date: e.target.value }))
                }
                required
              />
            </div>
            <div>
              <Label htmlFor="usdToTnd">1 USD = ? TND</Label>
              <Input
                id="usdToTnd"
                type="number"
                step="0.001"
                min="0"
                value={form.usdToTnd}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    usdToTnd: parseFloat(e.target.value) || 0,
                  }))
                }
                required
              />
            </div>
            <div>
              <Label htmlFor="eurToTnd">1 EUR = ? TND</Label>
              <Input
                id="eurToTnd"
                type="number"
                step="0.001"
                min="0"
                value={form.eurToTnd}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    eurToTnd: parseFloat(e.target.value) || 0,
                  }))
                }
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Annuler
              </Button>
              <Button type="submit" disabled={createMutation.isPending}>
                Enregistrer
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}