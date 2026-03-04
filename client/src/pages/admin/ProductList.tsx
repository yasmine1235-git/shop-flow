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
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, MoreHorizontal, Trash2, Package, Eye } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import ProductForm from "./ProductForm";
import ImageUpload from "@/components/ui/ImageUpload";


// ✅ Interface corrigée - correspond exactement au backend
interface DbVariant {
  id: string;
  productId: string;
  color: string;
  colorName: string;
  sizes: string; // JSON string
}

interface DbTrip {
  id: string;
  name: string;
  totalTripCost: number;
  totalStockPurchased: number;
  supplierId?: string | null;
  hotelCost?: number | null;
  flightCost?: number | null;
  transportCost?: number | null;
  customsCost?: number | null;
  otherCost?: number | null;
  tripDate?: string | null;
  createdAt?: string | null;
}

interface DbCategory {
  id: string;
  name: string;
}

interface DbSupplier {
  id: string;
  name: string;
}

interface DbCurrencyRate {
  id: string;
  date: string;
  usdToTnd: number;
  eurToTnd: number;
}

interface DbProductImage {
  id: string;
  productId: string;
  variantId: string | null;
  url: string;
  sortOrder: number;
}

// ✅ Interface DbProduct corrigée
interface DbProduct {
  id: string;
  name: string;
  source: string;
  tripId: string | null;
  
  // Prix d'achat
  purchaseDate: string;
  purchaseCurrency: string;
  purchasePriceRaw: number;
  purchasePriceTnd: number;
  currencyRateId: string | null;
  
  // Coûts calculés
  tripCostAllocated: number;
  landedCost: number;
  sellingPrice: number;
  
  totalQuantity: number;
  categoryId: string | null;
  supplierId: string | null;
  createdAt: string;
  
  // Relations
  variants?: DbVariant[];
  trip?: DbTrip;
  category?: DbCategory;
  supplier?: DbSupplier;
  currencyRate?: DbCurrencyRate;
  images?: DbProductImage[];
}

async function fetchProducts(): Promise<DbProduct[]> {
  const res = await fetch("/api/products");
  if (!res.ok) throw new Error("Failed to fetch products");
  return res.json();
}

async function fetchTrips(): Promise<DbTrip[]> {
  const res = await fetch("/api/trips");
  if (!res.ok) throw new Error("Failed to fetch trips");
  return res.json();
}

async function fetchCategories(): Promise<DbCategory[]> {
  const res = await fetch("/api/categories");
  if (!res.ok) throw new Error("Failed to fetch categories");
  return res.json();
}

async function fetchSuppliers(): Promise<DbSupplier[]> {
  const res = await fetch("/api/suppliers");
  if (!res.ok) throw new Error("Failed to fetch suppliers");
  return res.json();
}

async function fetchCurrencyRates(): Promise<DbCurrencyRate[]> {
  const res = await fetch("/api/currency-rates");
  if (!res.ok) throw new Error("Failed to fetch currency rates");
  return res.json();
}

export default function ProductList() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [detailsProduct, setDetailsProduct] = useState<DbProduct | null>(null);

  const { data: products = [], isLoading: productsLoading } = useQuery({
    queryKey: ["admin", "products"],
    queryFn: fetchProducts,
  });

  const { data: trips = [] } = useQuery({
    queryKey: ["admin", "trips"],
    queryFn: fetchTrips,
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["admin", "categories"],
    queryFn: fetchCategories,
  });

  const { data: suppliers = [] } = useQuery({
    queryKey: ["admin", "suppliers"],
    queryFn: fetchSuppliers,
  });

  const { data: currencyRates = [] } = useQuery({
    queryKey: ["admin", "currency-rates"],
    queryFn: fetchCurrencyRates,
  });

  const createProductMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Failed to create product");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "trips"] });
      setDialogOpen(false);
      toast({ title: "Produit créé avec succès ✓" });
    },
    onError: (e: Error) => {
      toast({
        title: "Erreur",
        description: e.message,
        variant: "destructive",
      });
    },
  });

  const deleteProductMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Failed to delete product");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "trips"] });
      setDeleteId(null);
      toast({ title: "Produit supprimé" });
    },
    onError: (e: Error) => {
      toast({
        title: "Erreur",
        description: e.message,
        variant: "destructive",
      });
    },
  });

const handleSubmit = async (data: any) => {
  try {
    // Extract images from data before sending product JSON
    const { productImages, variantImages, ...productData } = data;

    const res = await fetch("/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(productData),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || "Failed to create product");
    }

    const createdProduct = await res.json();

    // 2. Upload images principales
    if (productImages?.length > 0) {
      for (const img of productImages) {
        if (!img.preview) continue;
        
        const blob = await fetch(img.preview).then(r => r.blob());
        const file = new File([blob], `product-${Date.now()}.jpg`, { type: 'image/jpeg' });
        
        const formData = new FormData();
        formData.append("image", file);
        formData.append("productId", createdProduct.id);
        formData.append("isDefault", img.isDefault ? "1" : "0");

        await fetch("/api/images/upload", {
          method: "POST",
          body: formData,
        });
      }
    }

    // 3. Upload images variantes
    if (variantImages?.length > 0) {
      for (const variantData of variantImages) {
        const createdVariant = createdProduct.variants.find(
          (v: any) => v.color === variantData.color
        );
        
        if (!createdVariant) continue;

        for (const img of variantData.images) {
          if (!img.preview) continue;
          
          const blob = await fetch(img.preview).then(r => r.blob());
          const file = new File([blob], `variant-${Date.now()}.jpg`, { type: 'image/jpeg' });
          
          const formData = new FormData();
          formData.append("image", file);
          formData.append("productId", createdProduct.id);
          formData.append("variantId", createdVariant.id);

          await fetch("/api/images/upload", {
            method: "POST",
            body: formData,
          });
        }
      }
    }

    queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
    queryClient.invalidateQueries({ queryKey: ["admin", "trips"] });
    setDialogOpen(false);
    toast({ title: "Produit créé avec succès ✓" });
  } catch (e: any) {
    toast({
      title: "Erreur",
      description: e.message,
      variant: "destructive",
    });
  }
};

  // Helper pour parser les tailles
  const parseSizes = (sizesJson: string) => {
    try {
      return JSON.parse(sizesJson);
    } catch {
      return {};
    }
  };

  // Calcul des statistiques
  const totalProducts = products.length;
  const totalStock = products.reduce((sum, p) => sum + p.totalQuantity, 0);
  const totalValue = products.reduce(
    (sum, p) => sum + p.landedCost * p.totalQuantity,
    0
  );

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="font-serif text-3xl tracking-tight">Produits</h1>
          <p className="text-muted-foreground mt-1">
            Gérer votre inventaire et vos coûts
          </p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Nouveau produit
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Total produits</p>
          <p className="text-2xl font-bold">{totalProducts}</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Stock total</p>
          <p className="text-2xl font-bold">{totalStock} pièces</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Valeur stock</p>
          <p className="text-2xl font-bold text-blue-600">
            {totalValue.toFixed(2)} DT
          </p>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-md border">
        {productsLoading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : products.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Produit</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead>Prix achat</TableHead>
                <TableHead>Coût voyage</TableHead>
                <TableHead>Coût revient</TableHead>
                <TableHead>Prix vente</TableHead>
                <TableHead>Profit</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((product) => {
                const profit = product.sellingPrice - product.landedCost;
                const margin =
                  product.sellingPrice > 0
                    ? (profit / product.sellingPrice) * 100
                    : 0;

                return (
                  <TableRow key={product.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{product.name}</p>
                        {product.category && (
                          <Badge variant="outline" className="mt-1">
                            {product.category.name}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {product.source === "voyage" && product.trip ? (
                        <Badge variant="secondary">{product.trip.name}</Badge>
                      ) : (
                        <Badge>Local</Badge>
                      )}
                    </TableCell>
                    <TableCell>{product.totalQuantity}</TableCell>
                    <TableCell>
                      {product.purchasePriceTnd.toFixed(2)} DT
                      {product.purchaseCurrency !== "TND" && (
                        <p className="text-xs text-muted-foreground">
                          ({product.purchasePriceRaw.toFixed(2)}{" "}
                          {product.purchaseCurrency})
                        </p>
                      )}
                    </TableCell>
                    <TableCell>
                      {product.tripCostAllocated > 0
                        ? `${product.tripCostAllocated.toFixed(2)} DT`
                        : "—"}
                    </TableCell>
                    <TableCell className="font-medium">
                      {product.landedCost.toFixed(2)} DT
                    </TableCell>
                    <TableCell>{product.sellingPrice.toFixed(2)} DT</TableCell>
                    <TableCell>
                      <div>
                        <span
                          className={
                            profit >= 0
                              ? "text-green-600 font-medium"
                              : "text-red-600 font-medium"
                          }
                        >
                          {profit >= 0 ? "+" : ""}
                          {profit.toFixed(2)} DT
                        </span>
                        <p className="text-xs text-muted-foreground">
                          {margin.toFixed(1)}%
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => setDetailsProduct(product)}
                          >
                            <Eye className="h-4 w-4 mr-2" />
                            Détails
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-destructive"
                            onClick={() => setDeleteId(product.id)}
                          >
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
            <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p className="text-lg font-medium">Aucun produit</p>
            <p className="text-sm">Créez votre premier produit</p>
          </div>
        )}
      </div>

      {/* Dialog: Nouveau produit */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Nouveau produit</DialogTitle>
          </DialogHeader>
          <ProductForm
            trips={trips}
            categories={categories}
            suppliers={suppliers}
            currencyRates={currencyRates}
            onSubmit={handleSubmit}
          />
        </DialogContent>
      </Dialog>

      {/* Dialog: Détails produit */}
      <Dialog
        open={!!detailsProduct}
        onOpenChange={(open) => !open && setDetailsProduct(null)}
      >
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{detailsProduct?.name}</DialogTitle>
          </DialogHeader>
          {detailsProduct && (
            <div className="space-y-6">
              {/* Infos générales */}
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Catégorie</p>
                  <p className="font-medium">
                    {detailsProduct.category?.name || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Fournisseur</p>
                  <p className="font-medium">
                    {detailsProduct.supplier?.name || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Source</p>
                  <p className="font-medium">
                    {detailsProduct.source === "voyage"
                      ? detailsProduct.trip?.name
                      : "Local"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Date d'achat</p>
                  <p className="font-medium">{detailsProduct.purchaseDate}</p>
                </div>
              </div>

              {/* Coûts */}
              <div className="rounded-lg border p-4 space-y-2 bg-muted/30">
                <h3 className="font-semibold mb-3">Analyse des coûts</h3>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <p>Prix d'achat ({detailsProduct.purchaseCurrency}):</p>
                  <p className="font-medium text-right">
                    {detailsProduct.purchasePriceRaw.toFixed(2)}{" "}
                    {detailsProduct.purchaseCurrency}
                  </p>

                  {detailsProduct.purchaseCurrency !== "TND" && (
                    <>
                      <p>Prix d'achat (TND):</p>
                      <p className="font-medium text-right">
                        {detailsProduct.purchasePriceTnd.toFixed(2)} DT
                      </p>
                    </>
                  )}

                  {detailsProduct.tripCostAllocated > 0 && (
                    <>
                      <p>Coût voyage / unité:</p>
                      <p className="font-medium text-right">
                        {detailsProduct.tripCostAllocated.toFixed(2)} DT
                      </p>
                    </>
                  )}

                  <p className="font-semibold border-t pt-2">Coût de revient:</p>
                  <p className="font-semibold text-right border-t pt-2 text-primary">
                    {detailsProduct.landedCost.toFixed(2)} DT
                  </p>

                  <p>Prix de vente:</p>
                  <p className="font-medium text-right">
                    {detailsProduct.sellingPrice.toFixed(2)} DT
                  </p>

                  <p className="font-semibold text-green-600">Profit / unité:</p>
                  <p className="font-semibold text-right text-green-600">
                    +
                    {(
                      detailsProduct.sellingPrice - detailsProduct.landedCost
                    ).toFixed(2)}{" "}
                    DT
                  </p>
                </div>
              </div>

              {/* Variantes */}
              <div>
                <h3 className="font-semibold mb-3">Variantes disponibles</h3>
                <div className="space-y-3">
                  {detailsProduct.variants?.map((variant) => {
                    const sizes = parseSizes(variant.sizes);
                    const totalQty = Object.values(sizes).reduce(
                      (sum: number, qty) => sum + (qty as number),
                      0
                    );

                    return (
                      <div
                        key={variant.id}
                        className="border rounded-lg p-3 space-y-2"
                      >
                        <div className="flex items-center gap-2">
                          <div
                            className="w-6 h-6 rounded-full border-2"
                            style={{ backgroundColor: variant.color }}
                          />
                          <span className="font-medium">{variant.colorName}</span>
                          <Badge variant="outline">{totalQty} pièces</Badge>
                        </div>
                        <div className="flex flex-wrap gap-2 text-sm">
                          {Object.entries(sizes).map(([size, qty]) => (
                            <div
                              key={size}
                              className="px-2 py-1 bg-muted rounded"
                            >
                              {size}: {qty as number}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Images */}
              <div>
                <h3 className="font-semibold mb-3">Images</h3>
                <ImageUpload
                  productId={detailsProduct.id}
                  onUploadComplete={() => {
                    queryClient.invalidateQueries({
                      queryKey: ["admin", "products"],
                    });
                  }}
                />

                {detailsProduct.images && detailsProduct.images.length > 0 && (
                  <div className="grid grid-cols-4 gap-2 mt-4">
                    {detailsProduct.images.map((img) => (
                      <img
                        key={img.id}
                        src={img.url}
                        alt="Product"
                        className="w-full h-32 object-cover rounded border"
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog: Confirmer suppression */}
      <AlertDialog
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce produit ?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action est irréversible. Toutes les variantes et images
              seront supprimées.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleteId && deleteProductMutation.mutate(deleteId)}
            >
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}