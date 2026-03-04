import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CalendarIcon, Info, AlertCircle } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { Alert, AlertDescription } from "@/components/ui/alert";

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

interface Props {
  products: Product[];
  channels: Channel[];
  customers: Customer[];
  onSubmit: (data: any) => void;
}

export default function SalesForm({ products, channels, customers, onSubmit }: Props) {
  const [productId, setProductId] = useState<string>("");
  const [variantId, setVariantId] = useState<string>("");
  const [selectedSize, setSelectedSize] = useState<string>("");
  const [channelId, setChannelId] = useState<string>("");
  const [customerId, setCustomerId] = useState<string>("");
  const [quantity, setQuantity] = useState<number>(1);
  const [unitPriceSold, setUnitPriceSold] = useState<number>(0);
  const [discountReason, setDiscountReason] = useState<string>("");
  const [saleDate, setSaleDate] = useState<Date>(new Date());

  // 🔥 États pour ajout dynamique
  const [addingChannel, setAddingChannel] = useState(false);
  const [newChannelName, setNewChannelName] = useState("");
  const [localChannels, setLocalChannels] = useState<Channel[]>(channels);

  const [addingCustomer, setAddingCustomer] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerPhone, setNewCustomerPhone] = useState("");
  const [localCustomers, setLocalCustomers] = useState<Customer[]>(customers);

  // Sync
  useEffect(() => {
    setLocalChannels(channels);
  }, [channels]);

  useEffect(() => {
    setLocalCustomers(customers);
  }, [customers]);

  // Ajouter canal
  const handleAddChannel = async () => {
    if (!newChannelName.trim()) return;

    try {
      const res = await fetch("/api/channels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newChannelName }),
      });

      if (!res.ok) throw new Error("Erreur création canal");

      const created = await res.json();
      setLocalChannels((prev) => [...prev, created]);
      setChannelId(created.id);
      setNewChannelName("");
      setAddingChannel(false);
    } catch (e) {
      alert("Impossible d'ajouter le canal");
    }
  };

  // Ajouter client
  const handleAddCustomer = async () => {
    if (!newCustomerName.trim()) return;

    try {
      const res = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newCustomerName,
          phone: newCustomerPhone || null,
        }),
      });

      if (!res.ok) throw new Error("Erreur création client");

      const created = await res.json();
      setLocalCustomers((prev) => [...prev, created]);
      setCustomerId(created.id);
      setNewCustomerName("");
      setNewCustomerPhone("");
      setAddingCustomer(false);
    } catch (e) {
      alert("Impossible d'ajouter le client");
    }
  };

  const selectedProduct = useMemo(() => {
    return products.find((p) => p.id === productId);
  }, [products, productId]);

  const selectedVariant = useMemo(() => {
    return selectedProduct?.variants?.find((v) => v.id === variantId);
  }, [selectedProduct, variantId]);

  const availableSizes = useMemo(() => {
    if (!selectedVariant) return [];
    try {
      const sizes = JSON.parse(selectedVariant.sizes);
      return Object.entries(sizes).map(([size, qty]) => ({
        size,
        quantity: qty as number,
      }));
    } catch {
      return [];
    }
  }, [selectedVariant]);

  const maxQuantity = useMemo(() => {
    if (!selectedSize || !selectedVariant) return 0;
    try {
      const sizes = JSON.parse(selectedVariant.sizes);
      return sizes[selectedSize] || 0;
    } catch {
      return 0;
    }
  }, [selectedVariant, selectedSize]);

  // Auto-set selling price when product changes
  useEffect(() => {
    if (selectedProduct) {
      setUnitPriceSold(selectedProduct.sellingPrice);
    }
  }, [selectedProduct]);

  // Reset variant when product changes
  useEffect(() => {
    setVariantId("");
    setSelectedSize("");
  }, [productId]);

  // Reset size when variant changes
  useEffect(() => {
    setSelectedSize("");
  }, [variantId]);

  // Calculs
  const unitPriceListed = selectedProduct?.sellingPrice || 0;
  const discountAmount = Math.max(0, unitPriceListed - unitPriceSold);
  const totalSale = unitPriceSold * quantity;
  const totalCost = selectedProduct ? selectedProduct.landedCost * quantity : 0;
  const profit = totalSale - totalCost;

  const handleSubmit = () => {
    if (!productId || !variantId || !channelId || !selectedSize) {
      alert("Veuillez remplir tous les champs obligatoires");
      return;
    }

    if (quantity <= 0 || quantity > maxQuantity) {
      alert(`Quantité invalide (max: ${maxQuantity})`);
      return;
    }

    onSubmit({
      productId,
      variantId,
      channelId,
      customerId: customerId || null,
      quantity,
      unitPrice: unitPriceSold, // ← Backend attend "unitPrice"
      discountReason: discountReason || null,
      saleDate: format(saleDate, "yyyy-MM-dd"),
      size: selectedSize,
    });
  };

  return (
    <div className="space-y-4">
      {/* Produit */}
      <div>
        <Label>Produit *</Label>
        <Select value={productId} onValueChange={setProductId}>
          <SelectTrigger>
            <SelectValue placeholder="Sélectionner un produit" />
          </SelectTrigger>
          <SelectContent>
            {products.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name} ({p.totalQuantity} pièces)
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Couleur */}
      {selectedProduct && selectedProduct.variants && (
        <div>
          <Label>Couleur *</Label>
          <Select value={variantId} onValueChange={setVariantId}>
            <SelectTrigger>
              <SelectValue placeholder="Sélectionner une couleur" />
            </SelectTrigger>
            <SelectContent>
              {selectedProduct.variants.map((v) => (
                <SelectItem key={v.id} value={v.id}>
                  <div className="flex items-center gap-2">
                    <div
                      className="w-4 h-4 rounded-full border"
                      style={{ backgroundColor: v.color }}
                    />
                    {v.colorName}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Taille */}
      {selectedVariant && availableSizes.length > 0 && (
        <div>
          <Label>Taille *</Label>
          <Select value={selectedSize} onValueChange={setSelectedSize}>
            <SelectTrigger>
              <SelectValue placeholder="Sélectionner une taille" />
            </SelectTrigger>
            <SelectContent>
              {availableSizes.map(({ size, quantity: qty }) => (
                <SelectItem key={size} value={size} disabled={qty === 0}>
                  {size} ({qty} disponible{qty > 1 ? "s" : ""})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Canal */}
      <div>
        <div className="flex justify-between items-center mb-1">
          <Label>Canal de vente *</Label>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setAddingChannel((prev) => !prev)}
          >
            + Ajouter
          </Button>
        </div>

        <Select value={channelId} onValueChange={setChannelId}>
          <SelectTrigger>
            <SelectValue placeholder="Sélectionner un canal" />
          </SelectTrigger>
          <SelectContent>
            {localChannels.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {addingChannel && (
          <div className="flex gap-2 mt-2">
            <Input
              placeholder="Nom du canal"
              value={newChannelName}
              onChange={(e) => setNewChannelName(e.target.value)}
            />
            <Button type="button" onClick={handleAddChannel} size="sm">
              OK
            </Button>
          </div>
        )}
      </div>

      {/* Client (optionnel) */}
      <div>
        <div className="flex justify-between items-center mb-1">
          <Label>Client (optionnel)</Label>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setAddingCustomer((prev) => !prev)}
          >
            + Ajouter
          </Button>
        </div>

        <Select 
          value={customerId || "anonymous"} // ✅ Valeur par défaut
          onValueChange={(value) => setCustomerId(value === "anonymous" ? "" : value)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Anonyme" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="anonymous">Anonyme</SelectItem> {/* ✅ Valeur non-vide */}
            {localCustomers.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name} {c.phone && `(${c.phone})`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {addingCustomer && (
          <div className="space-y-2 mt-2 border rounded p-3">
            <Input
              placeholder="Nom du client"
              value={newCustomerName}
              onChange={(e) => setNewCustomerName(e.target.value)}
            />
            <Input
              placeholder="Téléphone (optionnel)"
              value={newCustomerPhone}
              onChange={(e) => setNewCustomerPhone(e.target.value)}
            />
            <Button type="button" onClick={handleAddCustomer} size="sm" className="w-full">
              Créer client
            </Button>
          </div>
        )}
      </div>

      {/* Quantité */}
      <div>
        <Label>Quantité *</Label>
        <Input
          type="number"
          min="1"
          max={maxQuantity}
          value={quantity}
          onChange={(e) => setQuantity(Math.max(1, +e.target.value))}
        />
        {selectedSize && (
          <p className="text-xs text-muted-foreground mt-1">
            Maximum disponible : {maxQuantity}
          </p>
        )}
      </div>

      {/* Prix */}
      <div>
        <Label>Prix de vente unitaire (DT) *</Label>
        <Input
          type="number"
          step="0.01"
          min="0"
          value={unitPriceSold}
          onChange={(e) => setUnitPriceSold(+e.target.value)}
        />
        {selectedProduct && (
          <div className="text-xs text-muted-foreground mt-1 space-y-0.5">
            <p>Prix conseillé : {unitPriceListed.toFixed(2)} DT</p>
            {discountAmount > 0 && (
              <p className="text-orange-600 font-medium">
                Remise : {discountAmount.toFixed(2)} DT (-
                {((discountAmount / unitPriceListed) * 100).toFixed(0)}%)
              </p>
            )}
          </div>
        )}
      </div>

      {/* Raison remise (si applicable) */}
      {discountAmount > 0 && (
        <div>
          <Label>Raison de la remise (optionnel)</Label>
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
      )}

      {/* Date */}
      <div>
        <Label>Date de vente</Label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                "w-full justify-start text-left font-normal",
                !saleDate && "text-muted-foreground"
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {saleDate ? format(saleDate, "PPP", { locale: fr }) : <span>Choisir une date</span>}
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

      {/* Résumé */}
      {selectedProduct && quantity > 0 && (
        <>
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              <div className="space-y-1 text-sm">
                <p>
                  <b>Total vente :</b> {totalSale.toFixed(2)} DT
                </p>
                <p>
                  <b>Coût de revient :</b> {totalCost.toFixed(2)} DT
                </p>
                <p
                  className={
                    profit >= 0 ? "text-green-600 font-semibold" : "text-red-600 font-semibold"
                  }
                >
                  <b>Bénéfice :</b> {profit >= 0 ? "+" : ""}
                  {profit.toFixed(2)} DT
                </p>
              </div>
            </AlertDescription>
          </Alert>

          {/* Avertissement si perte */}
          {profit < 0 && (
            <Alert className="border-red-500 bg-red-50">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800">
                <b>⚠️ Attention !</b> Vous vendez à perte ! 
                <br />
                Prix minimum : {selectedProduct.landedCost.toFixed(2)} DT
              </AlertDescription>
            </Alert>
          )}
        </>
      )}

      <Button onClick={handleSubmit} className="w-full" disabled={!selectedSize}>
        Enregistrer la vente
      </Button>
    </div>
  );
}