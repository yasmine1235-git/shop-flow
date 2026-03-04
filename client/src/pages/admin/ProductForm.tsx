import { useState, useMemo, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Plus, Trash2, AlertCircle, CalendarIcon, X, Image as ImageIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { format } from "date-fns"
import { fr } from "date-fns/locale"
import { useToast } from "@/hooks/use-toast"

const COLORS = [
  { name: "Noir", hex: "#000000" },
  { name: "Blanc", hex: "#FFFFFF" },
  { name: "Rouge", hex: "#EF4444" },
  { name: "Bleu", hex: "#3B82F6" },
  { name: "Vert", hex: "#10B981" },
  { name: "Jaune", hex: "#F59E0B" },
  { name: "Rose", hex: "#EC4899" },
  { name: "Violet", hex: "#8B5CF6" },
  { name: "Orange", hex: "#F97316" },
  { name: "Marron", hex: "#92400E" },
  { name: "Gris", hex: "#6B7280" },
  { name: "Beige", hex: "#D4A574" },
]

const SIZES = ["XS", "S", "M", "L", "XL", "XXL"]

type SizeQuantities = Record<string, number>

type UploadedImage = {
  id: string
  url: string
  preview: string
  isDefault: boolean
}

type Variant = {
  id: string
  color: string
  colorName: string
  sizes: SizeQuantities
  images: UploadedImage[] // ✅ Images par variante
}

type CurrencyRate = {
  id: string
  date: string
  usdToTnd: number
  eurToTnd: number
}

type Trip = {
  id: string
  name: string
  totalTripCost: number
  totalStockPurchased: number
}

type Category = {
  id: string
  name: string
}

type Supplier = {
  id: string
  name: string
}

interface Props {
  trips: Trip[]
  categories: Category[]
  suppliers: Supplier[]
  currencyRates: CurrencyRate[]
  onSubmit: (data: any) => void
}

export default function ProductForm({ 
  trips, 
  categories, 
  suppliers, 
  currencyRates, 
  onSubmit 
}: Props) {
  const { toast } = useToast()
  const [name, setName] = useState("")
  const [categoryId, setCategoryId] = useState<string>("")
  const [supplierId, setSupplierId] = useState<string>("")
  const [source, setSource] = useState<"local" | "voyage">("local")
  const [tripId, setTripId] = useState<string | null>(null)
  const [purchaseDate, setPurchaseDate] = useState<Date>(new Date())
  const [purchaseCurrency, setPurchaseCurrency] = useState<"TND" | "USD" | "EUR">("TND")
  const [purchasePriceRaw, setPurchasePriceRaw] = useState<number>(0)
  const [sellingPrice, setSellingPrice] = useState(0)

  // 🔥 États pour ajouter catégories
  const [addingCategory, setAddingCategory] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState("")
  const [localCategories, setLocalCategories] = useState<Category[]>(categories)

  // 🔥 États pour ajouter fournisseurs
  const [addingSupplier, setAddingSupplier] = useState(false)
  const [newSupplierName, setNewSupplierName] = useState("")
  const [localSuppliers, setLocalSuppliers] = useState<Supplier[]>(suppliers)

  // 🔥 Images principales du produit
  const [productImages, setProductImages] = useState<UploadedImage[]>([])
  const [uploadingMain, setUploadingMain] = useState(false)

  const [variants, setVariants] = useState<Variant[]>([])

  // Sync categories
  useEffect(() => {
    setLocalCategories(categories)
  }, [categories])

  // Sync suppliers
  useEffect(() => {
    setLocalSuppliers(suppliers)
  }, [suppliers])

  // 🔥 Fonction pour créer une catégorie
  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) {
      toast({ title: "Veuillez entrer un nom", variant: "destructive" })
      return
    }

    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCategoryName }),
      })

      if (!res.ok) throw new Error("Erreur création catégorie")

      const created = await res.json()
      setLocalCategories((prev) => [...prev, created])
      setCategoryId(created.id)
      setNewCategoryName("")
      setAddingCategory(false)
      toast({ title: "Catégorie créée ✓" })
    } catch (e) {
      toast({ title: "Erreur", variant: "destructive" })
    }
  }

  // 🔥 Fonction pour créer un fournisseur
  const handleAddSupplier = async () => {
    if (!newSupplierName.trim()) {
      toast({ title: "Veuillez entrer un nom", variant: "destructive" })
      return
    }

    try {
      const res = await fetch("/api/suppliers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newSupplierName }),
      })

      if (!res.ok) throw new Error("Erreur création fournisseur")

      const created = await res.json()
      setLocalSuppliers((prev) => [...prev, created])
      setSupplierId(created.id)
      setNewSupplierName("")
      setAddingSupplier(false)
      toast({ title: "Fournisseur créé ✓" })
    } catch (e) {
      toast({ title: "Erreur", variant: "destructive" })
    }
  }

  /* =======================
     UPLOAD IMAGES PRODUIT
  ======================= */

  const handleProductImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    setUploadingMain(true)

    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      const reader = new FileReader()
      
      reader.onloadend = () => {
        const preview = reader.result as string
        const tempId = crypto.randomUUID()
        setProductImages((prev) => [
          ...prev,
          {
            id: tempId,
            url: "", // Sera rempli après upload
            preview,
            isDefault: prev.length === 0, // Premier = default
          },
        ])
      }
      
      reader.readAsDataURL(file)
    }

    setUploadingMain(false)
  }

  const removeProductImage = (id: string) => {
    setProductImages((prev) => prev.filter((img) => img.id !== id))
  }

  const setDefaultImage = (id: string) => {
    setProductImages((prev) =>
      prev.map((img) => ({ ...img, isDefault: img.id === id }))
    )
  }

  /* =======================
     CURRENCY RATE SELECTION
  ======================= */

  const selectedCurrencyRate = useMemo(() => {
    const dateStr = format(purchaseDate, "yyyy-MM-dd")
    return currencyRates.find(r => r.date === dateStr)
  }, [purchaseDate, currencyRates])

  const purchasePriceTnd = useMemo(() => {
    if (purchaseCurrency === "TND") return purchasePriceRaw
    if (!selectedCurrencyRate) return 0

    if (purchaseCurrency === "USD") {
      return purchasePriceRaw * selectedCurrencyRate.usdToTnd
    } else if (purchaseCurrency === "EUR") {
      return purchasePriceRaw * selectedCurrencyRate.eurToTnd
    }
    return 0
  }, [purchaseCurrency, purchasePriceRaw, selectedCurrencyRate])

  /* =======================
     DERIVED VALUES
  ======================= */

  const totalQuantity = useMemo(() => {
    return variants.reduce((total, variant) => {
      const variantTotal = Object.values(variant.sizes).reduce((sum, qty) => sum + qty, 0)
      return total + variantTotal
    }, 0)
  }, [variants])

  const selectedTrip = useMemo(() => {
    return trips.find(t => t.id === tripId)
  }, [trips, tripId])

  const tripCostAllocated = useMemo(() => {
    if (source !== "voyage" || !tripId || totalQuantity === 0 || purchasePriceTnd === 0) return 0
    
    const trip = selectedTrip
    if (!trip) return 0
    
    const thisProductStockValue = purchasePriceTnd * totalQuantity
    const newTotalStockValue = (trip.totalStockPurchased || 0) + thisProductStockValue
    
    if (newTotalStockValue === 0) return 0
    
    const share = thisProductStockValue / newTotalStockValue
    const tripCostTotal = share * trip.totalTripCost
    
    return tripCostTotal / totalQuantity
  }, [source, tripId, selectedTrip, totalQuantity, purchasePriceTnd])

  const landedCost = useMemo(() => {
    return purchasePriceTnd + tripCostAllocated
  }, [purchasePriceTnd, tripCostAllocated])

  const profitPerUnit = sellingPrice - landedCost
  const totalProfit = profitPerUnit * totalQuantity
  const margin = sellingPrice > 0 ? (profitPerUnit / sellingPrice) * 100 : 0

  /* =======================
     VARIANT HANDLERS
  ======================= */

  const addVariant = () => {
    setVariants(v => [
      ...v,
      { 
        id: crypto.randomUUID(), 
        color: COLORS[0].hex,
        colorName: COLORS[0].name,
        sizes: {},
        images: [] // ✅ Images vides au départ
      },
    ])
  }

  const updateVariantColor = (id: string, colorHex: string, colorName: string) => {
    setVariants(v =>
      v.map(va => (va.id === id ? { ...va, color: colorHex, colorName } : va))
    )
  }

  const updateVariantSize = (id: string, size: string, quantity: number) => {
    setVariants(v =>
      v.map(va => {
        if (va.id === id) {
          const newSizes = { ...va.sizes }
          if (quantity > 0) {
            newSizes[size] = quantity
          } else {
            delete newSizes[size]
          }
          return { ...va, sizes: newSizes }
        }
        return va
      })
    )
  }

  const removeVariant = (id: string) => {
    setVariants(v => v.filter(va => va.id !== id))
  }

  // 🔥 Upload images pour une variante spécifique
  const handleVariantImageUpload = async (
    variantId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      const reader = new FileReader()
      
      reader.onloadend = () => {
        const preview = reader.result as string
        const tempId = crypto.randomUUID()
        
        setVariants((prev) =>
          prev.map((v) =>
            v.id === variantId
              ? {
                  ...v,
                  images: [
                    ...v.images,
                    { id: tempId, url: "", preview, isDefault: v.images.length === 0 },
                  ],
                }
              : v
          )
        )
      }
      
      reader.readAsDataURL(file)
    }
  }

  const removeVariantImage = (variantId: string, imageId: string) => {
    setVariants((prev) =>
      prev.map((v) =>
        v.id === variantId
          ? { ...v, images: v.images.filter((img) => img.id !== imageId) }
          : v
      )
    )
  }

  /* =======================
     SUBMIT
  ======================= */

  const handleSave = () => {
    if (!name.trim()) {
      toast({ title: "Veuillez entrer un nom de produit", variant: "destructive" })
      return
    }
    if (variants.length === 0) {
      toast({ title: "Veuillez ajouter au moins une variante", variant: "destructive" })
      return
    }
    if (totalQuantity === 0) {
      toast({ title: "Veuillez ajouter des quantités", variant: "destructive" })
      return
    }
    if (purchaseCurrency !== "TND" && !selectedCurrencyRate) {
      toast({ 
        title: "Aucun taux de change disponible pour cette date", 
        variant: "destructive" 
      })
      return
    }
      const productData = {
    name,
    categoryId: categoryId || null,
    supplierId: supplierId || null,
    source,
    tripId: source === "voyage" ? tripId : null,
    purchaseDate: format(purchaseDate, "yyyy-MM-dd"),
    purchaseCurrency,
    purchasePriceRaw,
    currencyRateId: selectedCurrencyRate?.id || null,
    sellingPrice,
    totalQuantity,
    variants: variants.map(v => ({
      color: v.color,
      colorName: v.colorName,
      sizes: v.sizes,
      // ✅ NE PAS inclure les images ici
    })),
  }

    onSubmit({
      name,
      categoryId: categoryId || null,
      supplierId: supplierId || null,
      source,
      tripId: source === "voyage" ? tripId : null,
      purchaseDate: format(purchaseDate, "yyyy-MM-dd"),
      purchaseCurrency,
      purchasePriceRaw,
      currencyRateId: selectedCurrencyRate?.id || null,
      sellingPrice,
      totalQuantity,
      variants,
      productImages,
          variantImages: variants.map(v => ({
      variantId: v.id,
      images: v.images,
    })), 
    })
  }

  /* =======================
     UI
  ======================= */

  return (
    <div className="space-y-6">
      {/* BASIC INFO */}
      <div>
        <Label>Nom du produit</Label>
        <Input 
          value={name} 
          onChange={e => setName(e.target.value)} 
          placeholder="Ex: Robe fleurie turque" 
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* 🔥 CATÉGORIE AVEC AJOUT */}
        <div>
          <div className="flex justify-between items-center mb-1">
            <Label>Catégorie</Label>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setAddingCategory((prev) => !prev)}
            >
              + Ajouter
            </Button>
          </div>

          <Select value={categoryId} onValueChange={setCategoryId}>
            <SelectTrigger>
              <SelectValue placeholder="Optionnel" />
            </SelectTrigger>
            <SelectContent>
              {localCategories.map(c => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {addingCategory && (
            <div className="flex gap-2 mt-2">
              <Input
                placeholder="Nom de la catégorie"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault()
                    handleAddCategory()
                  }
                }}
              />
              <Button type="button" onClick={handleAddCategory} size="sm">
                OK
              </Button>
            </div>
          )}
        </div>

        {/* 🔥 FOURNISSEUR AVEC AJOUT */}
        <div>
          <div className="flex justify-between items-center mb-1">
            <Label>Fournisseur</Label>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setAddingSupplier((prev) => !prev)}
            >
              + Ajouter
            </Button>
          </div>

          <Select value={supplierId} onValueChange={setSupplierId}>
            <SelectTrigger>
              <SelectValue placeholder="Optionnel" />
            </SelectTrigger>
            <SelectContent>
              {localSuppliers.map(s => (
                <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {addingSupplier && (
            <div className="flex gap-2 mt-2">
              <Input
                placeholder="Nom du fournisseur"
                value={newSupplierName}
                onChange={(e) => setNewSupplierName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault()
                    handleAddSupplier()
                  }
                }}
              />
              <Button type="button" onClick={handleAddSupplier} size="sm">
                OK
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* SOURCE */}
      <div>
        <Label>Source</Label>
        <Select value={source} onValueChange={v => setSource(v as any)}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="local">Local</SelectItem>
            <SelectItem value="voyage">Voyage</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {source === "voyage" && (
        <div>
          <Label>Voyage</Label>
          <Select value={tripId ?? ""} onValueChange={setTripId}>
            <SelectTrigger>
              <SelectValue placeholder="Choisir un voyage" />
            </SelectTrigger>
            <SelectContent>
              {trips?.length > 0 ? (
                trips.map(t => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name} - {t.totalTripCost.toFixed(2)} DT
                  </SelectItem>
                ))
              ) : (
                <SelectItem value="" disabled>Aucun voyage disponible</SelectItem>
              )}
            </SelectContent>
          </Select>
          
          {selectedTrip && totalQuantity > 0 && (
            <Alert className="mt-2">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-xs">
                Coût voyage : <b>{selectedTrip.totalTripCost.toFixed(2)} DT</b><br/>
                Stock actuel : <b>{selectedTrip.totalStockPurchased.toFixed(2)} DT</b><br/>
                Après ajout : <b>{(selectedTrip.totalStockPurchased + purchasePriceTnd * totalQuantity).toFixed(2)} DT</b><br/>
                <b>Part voyage/pièce : {tripCostAllocated.toFixed(2)} DT</b>
              </AlertDescription>
            </Alert>
          )}
        </div>
      )}

      {/* PURCHASE DATE & CURRENCY */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Date d'achat</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal",
                  !purchaseDate && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {purchaseDate ? (
                  format(purchaseDate, "PPP", { locale: fr })
                ) : (
                  <span>Choisir une date</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={purchaseDate}
                onSelect={(date) => date && setPurchaseDate(date)}
                initialFocus
                locale={fr}
              />
            </PopoverContent>
          </Popover>
        </div>

        <div>
          <Label>Devise d'achat</Label>
          <Select value={purchaseCurrency} onValueChange={(v: any) => setPurchaseCurrency(v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="TND">TND (Dinar)</SelectItem>
              <SelectItem value="USD">USD (Dollar)</SelectItem>
              <SelectItem value="EUR">EUR (Euro)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* PRICES */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Prix d'achat unitaire ({purchaseCurrency})</Label>
          <Input
            type="number"
            step="0.01"
            min="0"
            value={purchasePriceRaw || ""}
            onChange={e => setPurchasePriceRaw(+e.target.value)}
            placeholder="50.00"
          />
          {purchaseCurrency !== "TND" && (
            <p className="text-xs text-muted-foreground mt-1">
              {selectedCurrencyRate ? (
                <>= {purchasePriceTnd.toFixed(2)} TND (taux: {
                  purchaseCurrency === "USD" 
                    ? selectedCurrencyRate.usdToTnd.toFixed(3)
                    : selectedCurrencyRate.eurToTnd.toFixed(3)
                })</>
              ) : (
                <span className="text-destructive">⚠️ Aucun taux pour cette date</span>
              )}
            </p>
          )}
        </div>
        <div>
          <Label>Prix de vente unitaire (TND)</Label>
          <Input
            type="number"
            step="0.01"
            min="0"
            value={sellingPrice || ""}
            onChange={e => setSellingPrice(+e.target.value)}
            placeholder="150.00"
          />
        </div>
      </div>

      {/* 🔥 IMAGES PRINCIPALES DU PRODUIT */}
      <div className="space-y-3">
        <Label>Images du produit</Label>
        <div className="border-2 border-dashed rounded-lg p-4">
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={handleProductImageUpload}
            className="hidden"
            id="product-images"
            disabled={uploadingMain}
          />
          <label
            htmlFor="product-images"
            className="flex flex-col items-center justify-center cursor-pointer"
          >
            <ImageIcon className="h-12 w-12 text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground">
              Cliquez pour ajouter des images
            </p>
          </label>
        </div>

        {productImages.length > 0 && (
          <div className="grid grid-cols-4 gap-2">
            {productImages.map((img) => (
              <div key={img.id} className="relative group">
                <img
                  src={img.preview}
                  alt="Product"
                  className={cn(
                    "w-full h-32 object-cover rounded border-2",
                    img.isDefault && "border-primary"
                  )}
                />
                <div className="absolute top-1 right-1 flex gap-1">
                  <Button
                    size="icon"
                    variant="destructive"
                    className="h-6 w-6 opacity-0 group-hover:opacity-100 transition"
                    onClick={() => removeProductImage(img.id)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                {img.isDefault && (
                  <div className="absolute bottom-1 left-1 bg-primary text-primary-foreground text-xs px-2 py-0.5 rounded">
                    Par défaut
                  </div>
                )}
                {!img.isDefault && (
                  <Button
                    size="sm"
                    variant="secondary"
                    className="absolute bottom-1 left-1 h-6 text-xs opacity-0 group-hover:opacity-100 transition"
                    onClick={() => setDefaultImage(img.id)}
                  >
                    Définir par défaut
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* VARIANTS */}
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <Label>Couleurs & Tailles</Label>
          <Button size="sm" onClick={addVariant} type="button">
            <Plus className="w-4 h-4 mr-1" /> Ajouter une couleur
          </Button>
        </div>

        {variants.length === 0 && (
          <div className="border-2 border-dashed rounded-lg p-8 text-center text-muted-foreground">
            Cliquez sur "Ajouter une couleur" pour commencer
          </div>
        )}

        {variants.map(variant => (
          <div key={variant.id} className="border rounded-lg p-4 space-y-3 bg-muted/30">
            <div>
              <Label className="text-sm mb-2 block">Couleur</Label>
              <div className="flex flex-wrap gap-2">
                {COLORS.map(color => (
                  <button
                    key={color.hex}
                    type="button"
                    onClick={() => updateVariantColor(variant.id, color.hex, color.name)}
                    className={cn(
                      "w-10 h-10 rounded-full border-2 transition-all",
                      variant.color === color.hex
                        ? "border-primary ring-2 ring-primary ring-offset-2"
                        : "border-gray-300 hover:border-gray-400",
                      color.hex === "#FFFFFF" && "border-gray-400"
                    )}
                    style={{ backgroundColor: color.hex }}
                    title={color.name}
                  />
                ))}
              </div>
              <p className="text-sm font-medium mt-2">{variant.colorName}</p>
            </div>

            <div>
              <Label className="text-sm mb-2 block">Quantités par taille</Label>
              <div className="grid grid-cols-3 gap-2">
                {SIZES.map(size => (
                  <div key={size} className="flex items-center gap-2">
                    <Label className="text-sm font-medium w-8">{size}</Label>
                    <Input
                      type="number"
                      min="0"
                      placeholder="0"
                      value={variant.sizes[size] || ""}
                      onChange={e => updateVariantSize(variant.id, size, +e.target.value)}
                      className="h-9"
                    />
                  </div>
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Total: <b>{Object.values(variant.sizes).reduce((sum, qty) => sum + qty, 0)} pièces</b>
              </p>
            </div>

            {/* 🔥 IMAGES SPÉCIFIQUES À CETTE VARIANTE */}
            <div>
              <Label className="text-sm mb-2 block">Images pour {variant.colorName}</Label>
              <div className="border-2 border-dashed rounded-lg p-2">
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => handleVariantImageUpload(variant.id, e)}
                  className="hidden"
                  id={`variant-images-${variant.id}`}
                />
                <label
                  htmlFor={`variant-images-${variant.id}`}
                  className="flex items-center justify-center cursor-pointer py-2"
                >
                  <ImageIcon className="h-6 w-6 text-muted-foreground mr-2" />
                  <span className="text-sm text-muted-foreground">
                    Ajouter images
                  </span>
                </label>
              </div>

              {variant.images.length > 0 && (
                <div className="grid grid-cols-3 gap-2 mt-2">
                  {variant.images.map((img) => (
                    <div key={img.id} className="relative group">
                      <img
                        src={img.preview}
                        alt="Variant"
                        className="w-full h-20 object-cover rounded border"
                      />
                      <Button
                        size="icon"
                        variant="destructive"
                        className="absolute top-1 right-1 h-5 w-5 opacity-0 group-hover:opacity-100 transition"
                        onClick={() => removeVariantImage(variant.id, img.id)}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <Button
              size="sm"
              variant="destructive"
              onClick={() => removeVariant(variant.id)}
              type="button"
              className="w-full"
            >
              <Trash2 className="w-4 h-4 mr-1" />
              Supprimer cette couleur
            </Button>
          </div>
        ))}
      </div>

      {/* PRICE ANALYSIS */}
      {totalQuantity > 0 && purchasePriceTnd > 0 && (
        <div className="rounded-lg border-2 border-primary/20 bg-primary/5 p-4 space-y-2 text-sm">
          <h3 className="font-semibold text-base mb-3">Analyse des coûts</h3>
          
          <div className="space-y-1">
            <p className="flex justify-between">
              <span>Prix d'achat (TND) :</span>
              <b>{purchasePriceTnd.toFixed(2)} DT</b>
            </p>
            {source === "voyage" && (
              <p className="flex justify-between">
                <span>Part voyage / unité :</span>
                <b>{tripCostAllocated.toFixed(2)} DT</b>
              </p>
            )}
            <div className="border-t pt-2 mt-2">
              <p className="flex justify-between text-base">
                <span className="font-semibold">Coût de revient :</span>
                <b className="text-primary">{landedCost.toFixed(2)} DT</b>
              </p>
              <p className="text-xs text-muted-foreground">
                (hors charges fixes mensuelles)
              </p>
            </div>
          </div>

          <div className="border-t pt-2 mt-2 space-y-1">
            <p className="flex justify-between">
              <span>Prix de vente :</span>
              <b>{sellingPrice.toFixed(2)} DT</b>
            </p>
            <p className="flex justify-between">
              {profitPerUnit >= 0 ? (
                <>
                  <span className="text-green-600">Bénéfice / pièce :</span>
                  <b className="text-green-600">+{profitPerUnit.toFixed(2)} DT</b>
                </>
              ) : (
                <>
                  <span className="text-red-600">Perte / pièce :</span>
                  <b className="text-red-600">{profitPerUnit.toFixed(2)} DT</b>
                </>
              )}
            </p>
            <p className="flex justify-between">
              <span>Marge :</span>
              <b className={margin < 30 ? "text-orange-600" : "text-green-600"}>
                {margin.toFixed(1)}%
              </b>
            </p>
          </div>

          <div className="border-t pt-2 mt-2 bg-white/50 rounded p-2">
            <p className="flex justify-between text-base">
              <span className="font-semibold">Bénéfice total :</span>
              <b className={totalProfit >= 0 ? "text-green-600" : "text-red-600"}>
                {totalProfit.toFixed(2)} DT
              </b>
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {totalQuantity} pièces × {profitPerUnit.toFixed(2)} DT
            </p>
          </div>

          <Alert className="mt-3">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-xs">
              <b>Prix minimum :</b> {landedCost.toFixed(2)} DT<br/>
              Les charges fixes (loyer, salaires) seront calculées dans le dashboard selon les ventes du mois.
            </AlertDescription>
          </Alert>
        </div>
      )}

      <Button 
        onClick={handleSave} 
        className="w-full" 
        type="button"
        disabled={totalQuantity === 0 || purchasePriceTnd === 0}
      >
        Enregistrer le produit
      </Button>
    </div>
  )
}