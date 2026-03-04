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
import { Input } from "@/components/ui/input"; // ✅ AJOUTÉ
import { Label } from "@/components/ui/label"; // ✅ AJOUTÉ
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"; // ✅ AJOUTÉ
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Plus, 
  MoreHorizontal, 
  Trash2, 
  ShoppingCart, 
  CalendarIcon, 
  Eye, 
  Pencil 
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { cn } from "@/lib/utils";
import SalesForm from "./SalesForm";


interface Variant {
  id: string;
  productId: string;
  color: string;
  colorName: string;
  sizes: string;
}

interface Product {
  id: string;
  name: string;
  sellingPrice: number;
  landedCost: number;
  totalQuantity: number;
  variants?: Variant[];
}

interface Channel {
  id: string;
  name: string;
}

interface Customer {
  id: string;
  name: string;
  phone?: string;
}

interface Sale {
  id: string;
  productId: string;
  variantId: string;
  channelId: string;
  customerId?: string | null;
  quantity: number;
  unitPriceListed: number;
  unitPriceSold: number;
  discountAmount: number;
  discountReason?: string | null;
  isReturned: number;
  saleDate: string;
  sizeLabel?: string;
  createdAt: string;
  product?: Product;
  variant?: Variant;
  channel?: Channel;
  customer?: Customer;
}

async function fetchSales(): Promise<Sale[]> {
  const res = await fetch("/api/sales");
  if (!res.ok) throw new Error("Échec du chargement des ventes");
  return res.json();
}

async function fetchProducts(): Promise<Product[]> {
  const res = await fetch("/api/products");
  if (!res.ok) throw new Error("Échec du chargement des produits");
  return res.json();
}

async function fetchChannels(): Promise<Channel[]> {
  const res = await fetch("/api/channels");
  if (!res.ok) throw new Error("Échec du chargement des canaux");
  return res.json();
}

async function fetchCustomers(): Promise<Customer[]> {
  const res = await fetch("/api/customers");
  if (!res.ok) throw new Error("Échec du chargement des clients");
  return res.json();
}

export default function SalesList() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [detailsSale, setDetailsSale] = useState<Sale | null>(null);
  const [editSale, setEditSale] = useState<Sale | null>(null);

  const { data: sales = [], isLoading: salesLoading, error } = useQuery({
    queryKey: ["admin", "sales"],
    queryFn: fetchSales,
  });

  const { data: products = [] } = useQuery({
    queryKey: ["admin", "products"],
    queryFn: fetchProducts,
  });

  const { data: channels = [] } = useQuery({
    queryKey: ["admin", "channels"],
    queryFn: fetchChannels,
  });

  const { data: customers = [] } = useQuery({
    queryKey: ["admin", "customers"],
    queryFn: fetchCustomers,
  });

  const createSaleMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Échec de la création");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "sales"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
      setDialogOpen(false);
      toast({ title: "Vente enregistrée avec succès ✓" });
    },
    onError: (e: Error) => {
      toast({ title: "Erreur", description: e.message, variant: "destructive" });
    },
  });

  const deleteSaleMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/sales/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Échec de la suppression");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "sales"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
      setDeleteId(null);
      toast({ title: "Vente supprimée" });
    },
    onError: (e: Error) => {
      toast({ title: "Erreur", description: e.message, variant: "destructive" });
    },
  });

  const handleSubmit = (data: any) => createSaleMutation.mutate(data);

  const updateSaleMutation = useMutation({
    mutationFn: async (payload: { id: string; data: any }) => {
      const res = await fetch(`/api/sales/${payload.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload.data),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Échec de la mise à jour");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "sales"] });
      toast({ title: "Vente mise à jour ✓" });
      setEditSale(null);
    },
    onError: (e: Error) => {
      toast({
        title: "Erreur",
        description: e.message,
        variant: "destructive",
      });
    },
  });

  const totalRevenue = sales.reduce(
    (sum, sale) => sum + sale.unitPriceSold * sale.quantity,
    0
  );

  const totalProfit = sales.reduce((sum, sale) => {
    const product = sale.product;
    if (!product) return sum;
    return sum + (sale.unitPriceSold - product.landedCost) * sale.quantity;
  }, 0);

  if (error) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-destructive">
        Erreur de chargement: {(error as Error).message}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="font-serif text-3xl tracking-tight">Ventes</h1>
          <p className="text-muted-foreground mt-1">
            Gérer les ventes et suivre les performances
          </p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Nouvelle vente
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Total ventes</p>
          <p className="text-2xl font-bold">{sales.length}</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Chiffre d'affaires</p>
          <p className="text-2xl font-bold text-blue-600">
            {totalRevenue.toFixed(2)} DT
          </p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Bénéfice total</p>
          <p
            className={`text-2xl font-bold ${
              totalProfit >= 0 ? "text-green-600" : "text-red-600"
            }`}
          >
            {totalProfit >= 0 ? "+" : ""}
            {totalProfit.toFixed(2)} DT
          </p>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-md border">
        {salesLoading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : sales.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Produit</TableHead>
                <TableHead>Couleur</TableHead>
                <TableHead>Taille</TableHead>
                <TableHead>Canal</TableHead>
                <TableHead>Prix vendu</TableHead>
                <TableHead>Remise</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Bénéfice</TableHead>
                <TableHead>Client</TableHead>
                <TableHead className="w-[80px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sales.map((sale) => {
                const total = sale.unitPriceSold * sale.quantity;
                const profit = sale.product
                  ? (sale.unitPriceSold - sale.product.landedCost) * sale.quantity
                  : 0;

                return (
                  <TableRow key={sale.id}>
                    <TableCell>
                      {format(new Date(sale.saleDate), "dd MMM yyyy", { locale: fr })}
                    </TableCell>
                    <TableCell className="font-medium">{sale.product?.name || "N/A"}</TableCell>
                    <TableCell>
                      {sale.variant && (
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 rounded-full border" style={{ backgroundColor: sale.variant.color }} />
                          {sale.variant.colorName}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>{sale.sizeLabel || "—"}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{sale.channel?.name || "N/A"}</Badge>
                    </TableCell>
                    <TableCell>
                      {sale.unitPriceSold.toFixed(2)} DT
                      {sale.discountAmount > 0 && (
                        <p className="text-xs text-orange-600">
                          -{sale.discountAmount.toFixed(2)} DT
                        </p>
                      )}
                    </TableCell>
                    <TableCell>
                      {sale.discountAmount > 0 ? (
                        <div>
                          <Badge variant="outline" className="text-orange-600">
                            -{((sale.discountAmount / sale.unitPriceListed) * 100).toFixed(0)}%
                          </Badge>
                          {sale.discountReason && (
                            <p className="text-xs text-muted-foreground mt-1">{sale.discountReason}</p>
                          )}
                        </div>
                      ) : "—"}
                    </TableCell>
                    <TableCell className="font-medium">{total.toFixed(2)} DT</TableCell>
                    <TableCell>
                      <span className={profit >= 0 ? "text-green-600 font-medium" : "text-red-600 font-medium"}>
                        {profit >= 0 ? "+" : ""}
                        {profit.toFixed(2)} DT
                      </span>
                      {sale.isReturned === 1 && (
                        <Badge variant="destructive" className="ml-2">Retourné</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {sale.customer ? (
                        <div>
                          <p className="font-medium">{sale.customer.name}</p>
                          {sale.customer.phone && (
                            <p className="text-xs text-muted-foreground">{sale.customer.phone}</p>
                          )}
                        </div>
                      ) : "Anonyme"}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setDetailsSale(sale)}>
                            <Eye className="h-4 w-4 mr-2" />
                            Voir
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => setEditSale(sale)}>
                            <Pencil className="h-4 w-4 mr-2" />
                            Modifier
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-destructive" onClick={() => setDeleteId(sale.id)}>
                            <Trash2 className="h-4 w-4 mr-2" />
                            Supprimer
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        ) : (
          <div className="p-12 text-center text-muted-foreground">
            <ShoppingCart className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p className="text-lg font-medium">Aucune vente</p>
            <p className="text-sm">Enregistrez votre première vente</p>
          </div>
        )}
      </div>

      {/* Dialog: Nouvelle vente */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Nouvelle vente</DialogTitle>
          </DialogHeader>
          <SalesForm products={products} channels={channels} customers={customers} onSubmit={handleSubmit} />
        </DialogContent>
      </Dialog>

      {/* Dialog: Détails vente */}
      <Dialog
        open={!!detailsSale}
        onOpenChange={(open) => !open && setDetailsSale(null)}
      >
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Détails de la vente</DialogTitle>
          </DialogHeader>
          {detailsSale && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-muted-foreground">Date</p>
                  <p className="font-medium">
                    {format(new Date(detailsSale.saleDate), "dd MMM yyyy", {
                      locale: fr,
                    })}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Canal</p>
                  <p className="font-medium">
                    {detailsSale.channel?.name || "N/A"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Produit</p>
                  <p className="font-medium">
                    {detailsSale.product?.name || "N/A"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Client</p>
                  <p className="font-medium">
                    {detailsSale.customer?.name || "Anonyme"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Couleur</p>
                  {detailsSale.variant ? (
                    <div className="flex items-center gap-2">
                      <div
                        className="w-4 h-4 rounded-full border"
                        style={{ backgroundColor: detailsSale.variant.color }}
                      />
                      <span className="font-medium">
                        {detailsSale.variant.colorName}
                      </span>
                    </div>
                  ) : (
                    <p className="font-medium">—</p>
                  )}
                </div>
                <div>
                  <p className="text-muted-foreground">Taille</p>
                  <p className="font-medium">
                    {detailsSale.sizeLabel || "—"}
                  </p>
                </div>
              </div>

              <div className="border rounded-lg p-3 space-y-1">
                <p>
                  <span className="text-muted-foreground">Quantité :</span>{" "}
                  <span className="font-medium">{detailsSale.quantity}</span>
                </p>
                <p>
                  <span className="text-muted-foreground">
                    Prix unitaire vendu :
                  </span>{" "}
                  <span className="font-medium">
                    {detailsSale.unitPriceSold.toFixed(2)} DT
                  </span>
                </p>
                <p>
                  <span className="text-muted-foreground">
                    Prix conseillé :
                  </span>{" "}
                  <span className="font-medium">
                    {detailsSale.unitPriceListed.toFixed(2)} DT
                  </span>
                </p>
                <p>
                  <span className="text-muted-foreground">Remise :</span>{" "}
                  <span className="font-medium">
                    {detailsSale.discountAmount.toFixed(2)} DT
                  </span>
                </p>
                <p>
                  <span className="text-muted-foreground">Total :</span>{" "}
                  <span className="font-medium">
                    {(detailsSale.unitPriceSold * detailsSale.quantity).toFixed(
                      2,
                    )}{" "}
                    DT
                  </span>
                </p>
                {detailsSale.product && (
                  <p>
                    <span className="text-muted-foreground">
                      Bénéfice estimé :
                    </span>{" "}
                    <span className="font-medium">
                      {(
                        (detailsSale.unitPriceSold -
                          detailsSale.product.landedCost) *
                        detailsSale.quantity
                      ).toFixed(2)}{" "}
                      DT
                    </span>
                  </p>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog: Modifier vente (prix, canal, client, date) */}
      <Dialog
        open={!!editSale}
        onOpenChange={(open) => !open && setEditSale(null)}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Modifier la vente</DialogTitle>
          </DialogHeader>
          {editSale && (
            <EditSaleForm
              sale={editSale}
              channels={channels}
              customers={customers}
              onSubmit={(data) =>
                updateSaleMutation.mutate({ id: editSale.id, data })
              }
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog: Confirmer suppression */}
      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer cette vente ?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action est irréversible. Le stock sera restauré.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleteId && deleteSaleMutation.mutate(deleteId)}
            >
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

interface EditSaleFormProps {
  sale: Sale;
  channels: Channel[];
  customers: Customer[];
  onSubmit: (data: any) => void;
}

function EditSaleForm({ sale, channels, customers, onSubmit }: EditSaleFormProps) {
  const [channelId, setChannelId] = useState<string>(sale.channelId);
  const [customerId, setCustomerId] = useState<string>(sale.customerId || ""); // ← Garde tel quel
  const [unitPriceSold, setUnitPriceSold] = useState<number>(sale.unitPriceSold);
  const [discountReason, setDiscountReason] = useState<string>(sale.discountReason || "");
  const [saleDate, setSaleDate] = useState<Date>(new Date(sale.saleDate));

  const handleSave = () => {
    onSubmit({
      channelId,
      customerId: customerId === "anonymous" ? null : (customerId || null), // ✅ Convertir
      unitPrice: unitPriceSold,
      discountReason: discountReason || null,
      saleDate: format(saleDate, "yyyy-MM-dd"),
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs text-muted-foreground mb-1">
          Produit et quantité ne peuvent pas être modifiés ici.
        </p>
        <p className="font-medium">{sale.product?.name}</p>
      </div>

      <div>
        <Label>Canal</Label>
        <Select value={channelId} onValueChange={setChannelId}>
          <SelectTrigger>
            <SelectValue placeholder="Sélectionner un canal" />
          </SelectTrigger>
          <SelectContent>
            {channels.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label>Client</Label>
        <Select 
          value={customerId || "anonymous"} // ✅ Valeur par défaut
          onValueChange={(value) => setCustomerId(value === "anonymous" ? "" : value)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Anonyme" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="anonymous">Anonyme</SelectItem> {/* ✅ Valeur non-vide */}
            {customers.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name} {c.phone && `(${c.phone})`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>


      <div>
        <Label>Prix unitaire vendu (DT)</Label>
        <Input
          type="number"
          step="0.01"
          min="0"
          value={unitPriceSold}
          onChange={(e) => setUnitPriceSold(+e.target.value)}
        />
      </div>

      <div>
        <Label>Raison de la remise</Label>
        <Select 
          value={discountReason || "none"} // ✅ Valeur par défaut
          onValueChange={(value) => setDiscountReason(value === "none" ? "" : value)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Sélectionner une raison" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Aucune</SelectItem> {/* ✅ Changé de "" à "none" */}
            <SelectItem value="Amie">Amie</SelectItem>
            <SelectItem value="Famille">Famille</SelectItem>
            <SelectItem value="Fin de saison">Fin de saison</SelectItem>
            <SelectItem value="Négociation">Négociation</SelectItem>
            <SelectItem value="Client fidèle">Client fidèle</SelectItem>
            <SelectItem value="Défaut mineur">Défaut mineur</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label>Date de vente</Label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                "w-full justify-start text-left font-normal",
                !saleDate && "text-muted-foreground",
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {saleDate
                ? format(saleDate, "PPP", { locale: fr })
                : "Choisir une date"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0">
            <Calendar
              mode="single"
              selected={saleDate}
              onSelect={(date) => date && setSaleDate(date)}
              initialFocus
              locale={fr}
            />
          </PopoverContent>
        </Popover>
      </div>

      <Button className="w-full" onClick={handleSave}>
        Sauvegarder
      </Button>
    </div>
  );
}