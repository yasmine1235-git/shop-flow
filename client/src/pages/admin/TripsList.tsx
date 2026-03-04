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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { MoreHorizontal, Plus, Pencil, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export interface DbTrip {
  id: string;
  name: string;
  supplierId?: string | null;
  hotelCost: number | null;
  flightCost: number | null;
  transportCost: number | null;
  customsCost: number | null;
  otherCost: number | null;
  totalTripCost: number;  // ← Changé
  totalStockPurchased: number;  // ← Changé
  tripDate: string | null;
  createdAt: string | null;
}

async function fetchTrips(): Promise<DbTrip[]> {
  const res = await fetch("/api/trips");
  if (!res.ok) throw new Error("Failed to fetch trips");
  return res.json();
}

const emptyForm = {
  name: "",
  hotelCost: 0,
  flightCost: 0,
  transportCost: 0,
  customsCost: 0,
  otherCost: 0,
};

function totalCost(form: typeof emptyForm) {
  return (
    (Number(form.hotelCost) || 0) +
    (Number(form.flightCost) || 0) +
    (Number(form.transportCost) || 0) +
    (Number(form.customsCost) || 0) +
    (Number(form.otherCost) || 0)
  );
}

export default function TripsList() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: trips, isLoading, error } = useQuery({
    queryKey: ["admin", "trips"],
    queryFn: fetchTrips,
  });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const createMutation = useMutation({
    mutationFn: async (data: typeof emptyForm) => {
      const res = await fetch("/api/trips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.name,
          hotelCost: Number(data.hotelCost) || 0,
          flightCost: Number(data.flightCost) || 0,
          transportCost: Number(data.transportCost) || 0,
          customsCost: Number(data.customsCost) || 0,
          otherCost: Number(data.otherCost) || 0,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Failed to create");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "trips"] });
      setDialogOpen(false);
      setForm(emptyForm);
      toast({ title: "Voyage créé" });
    },
    onError: (e: Error) =>
      toast({ title: "Erreur", description: e.message, variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: typeof emptyForm }) => {
      const res = await fetch(`/api/trips/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.name,
          hotelCost: Number(data.hotelCost) || 0,
          flightCost: Number(data.flightCost) || 0,
          transportCost: Number(data.transportCost) || 0,
          customsCost: Number(data.customsCost) || 0,
          otherCost: Number(data.otherCost) || 0,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Failed to update");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "trips"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] }); // ← Important: recalcule les produits
      setDialogOpen(false);
      setEditingId(null);
      setForm(emptyForm);
      toast({ title: "Voyage mis à jour" });
    },
    onError: (e: Error) =>
      toast({ title: "Erreur", description: e.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/trips/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Failed to delete");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "trips"] });
      setDeleteId(null);
      toast({ title: "Voyage supprimé" });
    },
    onError: (e: Error) =>
      toast({ title: "Erreur", description: e.message, variant: "destructive" }),
  });

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };
  
  const openEdit = (t: DbTrip) => {
    setEditingId(t.id);
    setForm({
      name: t.name,
      hotelCost: Number(t.hotelCost) ?? 0,
      flightCost: Number(t.flightCost) ?? 0,
      transportCost: Number(t.transportCost) ?? 0,
      customsCost: Number(t.customsCost) ?? 0,
      otherCost: Number(t.otherCost) ?? 0,
    });
    setDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      updateMutation.mutate({ id: editingId, data: form });
    } else {
      createMutation.mutate(form);
    }
  };

  if (error) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-destructive">
        Failed to load trips: {(error as Error).message}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="font-serif text-3xl tracking-tight">Voyages</h1>
          <p className="text-muted-foreground mt-1">
            Gérer les voyages d'achat à l'étranger
          </p>
        </div>
        <Button onClick={openAdd}>
          <Plus className="h-4 w-4 mr-2" />
          Ajouter
        </Button>
      </div>
      <div className="rounded-md border">
        {isLoading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : trips && trips.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nom</TableHead>
                <TableHead>Hôtel</TableHead>
                <TableHead>Vol</TableHead>
                <TableHead>Transport</TableHead>
                <TableHead>Douane</TableHead>
                <TableHead>Autres</TableHead>
                <TableHead>Total voyage</TableHead>
                <TableHead>Valeur stock</TableHead>
                <TableHead className="w-[50px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {trips.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="font-medium">{t.name}</TableCell>
                  <TableCell>€{Number(t.hotelCost ?? 0).toFixed(2)}</TableCell>
                  <TableCell>€{Number(t.flightCost ?? 0).toFixed(2)}</TableCell>
                  <TableCell>€{Number(t.transportCost ?? 0).toFixed(2)}</TableCell>
                  <TableCell>€{Number(t.customsCost ?? 0).toFixed(2)}</TableCell>
                  <TableCell>€{Number(t.otherCost ?? 0).toFixed(2)}</TableCell>
                  <TableCell>
                    <span className="font-semibold">
                      €{Number(t.totalTripCost).toFixed(2)}
                    </span>
                  </TableCell>
                  <TableCell>
                    {t.totalStockPurchased > 0 
                      ? `${Number(t.totalStockPurchased).toFixed(2)} DT`
                      : "—"
                    }
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEdit(t)}>
                          <Pencil className="h-4 w-4 mr-2" />
                          Modifier
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={() => setDeleteId(t.id)}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Supprimer
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <div className="p-12 text-center text-muted-foreground">
            Aucun voyage pour le moment.
          </div>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? "Modifier le voyage" : "Nouveau voyage"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="name">Nom</Label>
              <Input
                id="name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Ex: Voyage Turquie mars 2025"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="hotelCost">Hôtel (€)</Label>
                <Input
                  id="hotelCost"
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.hotelCost || ""}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, hotelCost: parseFloat(e.target.value) || 0 }))
                  }
                />
              </div>
              <div>
                <Label htmlFor="flightCost">Vol (€)</Label>
                <Input
                  id="flightCost"
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.flightCost || ""}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, flightCost: parseFloat(e.target.value) || 0 }))
                  }
                />
              </div>
              <div>
                <Label htmlFor="transportCost">Transport (€)</Label>
                <Input
                  id="transportCost"
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.transportCost || ""}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, transportCost: parseFloat(e.target.value) || 0 }))
                  }
                />
              </div>
              <div>
                <Label htmlFor="customsCost">Douane (€)</Label>
                <Input
                  id="customsCost"
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.customsCost || ""}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, customsCost: parseFloat(e.target.value) || 0 }))
                  }
                />
              </div>
              <div>
                <Label htmlFor="otherCost">Autres (€)</Label>
                <Input
                  id="otherCost"
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.otherCost || ""}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, otherCost: parseFloat(e.target.value) || 0 }))
                  }
                />
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              Total: €{totalCost(form).toFixed(2)}
            </p>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Annuler
              </Button>
              <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                {editingId ? "Enregistrer" : "Créer"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce voyage ?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action est irréversible. Les produits liés pourront perdre leur référence.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleteId && deleteMutation.mutate(deleteId)}
            >
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}