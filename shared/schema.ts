import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { relations, sql } from "drizzle-orm";

// ============================================
// CURRENCY RATES
// ============================================
export const currencyRates = sqliteTable("currency_rates", {
  id: text("id").primaryKey(),
  date: text("date").notNull().unique(), // "2025-03-15" - Une seule entrée par jour
  usdToTnd: real("usd_to_tnd").notNull(), // 1 USD = X TND ce jour-là
  eurToTnd: real("eur_to_tnd").notNull(), // 1 EUR = X TND ce jour-là
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
});

// ============================================
// SUPPLIERS
// ============================================
export const suppliers = sqliteTable("suppliers", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  location: text("location"), // "Istanbul, Turquie"
  contact: text("contact"), // Téléphone / email
  qualityRating: integer("quality_rating"), // 1 à 5 étoiles
  notes: text("notes"),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
});

// ============================================
// CATEGORIES
// ============================================
export const categories = sqliteTable("categories", {
  id: text("id").primaryKey(),
  name: text("name").notNull().unique(), // "Robes", "Pantalons", "Accessoires"
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
});

// ============================================
// CUSTOMERS
// ============================================
export const customers = sqliteTable("customers", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone"), // WhatsApp pour marketing
  email: text("email"),
  notes: text("notes"),
  lastSeenAt: text("last_seen_at"), // Mis à jour automatiquement à chaque achat
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
});

// ============================================
// TRIPS (Voyages d'achat)
// ============================================
export const trips = sqliteTable("trips", {
  id: text("id").primaryKey(),
  name: text("name").notNull(), // "Voyage Turquie Mars 2025"
  supplierId: text("supplier_id").references(() => suppliers.id),

  // Détail des charges du voyage
  hotelCost: real("hotel_cost").default(0),
  flightCost: real("flight_cost").default(0),
  transportCost: real("transport_cost").default(0),
  customsCost: real("customs_cost").default(0),
  otherCost: real("other_cost").default(0),

  // Somme des charges
  totalTripCost: real("total_trip_cost").notNull().default(0),
  // = hotelCost + flightCost + transportCost + customsCost + otherCost

  // Valeur totale du stock acheté pendant ce voyage
  totalStockPurchased: real("total_stock_purchased").notNull().default(0),
  // = SUM(purchasePriceTnd × totalQuantity) pour tous les produits de ce voyage
  // Recalculé automatiquement à chaque ajout/modification/suppression de produit

  tripDate: text("trip_date"), // Date du voyage (peut être différente de createdAt)
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
});

// ============================================
// PRODUCTS
// ============================================
export const products = sqliteTable("products", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  categoryId: text("category_id").references(() => categories.id),
  supplierId: text("supplier_id").references(() => suppliers.id),

  source: text("source").notNull().default("local"), // "local" | "voyage"
  tripId: text("trip_id").references(() => trips.id),

  // ========== PRIX D'ACHAT ==========
  purchaseDate: text("purchase_date").notNull(), // Date réelle d'achat (peut différer de createdAt)
  purchaseCurrency: text("purchase_currency").notNull().default("TND"), // "TND" | "USD" | "EUR"
  purchasePriceRaw: real("purchase_price_raw").notNull(),
  // Prix dans la devise d'origine (ex: 30 USD)

  purchasePriceTnd: real("purchase_price_tnd").notNull(),
  // Prix converti en TND au taux du jour d'achat (ex: 30 × 3.1 = 93 TND)

  currencyRateId: text("currency_rate_id").references(() => currencyRates.id),
  // Taux utilisé pour la conversion (pour traçabilité historique)

  // ========== COÛT VOYAGE ==========
  tripCostAllocated: real("trip_cost_allocated").notNull().default(0),
  // Part des charges voyage allouée à CE produit (par unité)
  // Formule: (stockValue / totalStockPurchased) × totalTripCost / totalQuantity
  // où stockValue = purchasePriceTnd × totalQuantity

  // ========== COÛT DE REVIENT ==========
  landedCost: real("landed_cost").notNull(),
  // = purchasePriceTnd + tripCostAllocated
  // NE contient PAS les charges fixes (loyer, salaires)
  // Les charges fixes sont calculées dans le dashboard

  // ========== PRIX DE VENTE ==========
  sellingPrice: real("selling_price").notNull(),
  // Prix de vente conseillé

  totalQuantity: integer("total_quantity").notNull().default(0),
  // Somme des quantités de toutes les variantes

  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
});

// ============================================
// VARIANTS (Couleurs + Tailles)
// ============================================
export const variants = sqliteTable("variants", {
  id: text("id").primaryKey(),
  productId: text("product_id")
    .references(() => products.id, { onDelete: "cascade" })
    .notNull(),
  color: text("color").notNull(), // Hex: "#FF0000"
  colorName: text("color_name").notNull(), // "Rouge"
  sizes: text("sizes").notNull(), // JSON: {"S": 2, "M": 5, "L": 3}
});

// ============================================
// PRODUCT IMAGES
// ============================================
// Ajouter un champ isDefault pour marquer l'image principale
export const productImages = sqliteTable("product_images", {
  id: text("id").primaryKey(),
  productId: text("product_id")
    .references(() => products.id, { onDelete: "cascade" })
    .notNull(),
  variantId: text("variant_id")
    .references(() => variants.id, { onDelete: "cascade" }),
  // null = image principale du produit
  // non-null = image spécifique à une couleur
  url: text("url").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  isDefault: integer("is_default").notNull().default(0), // ✅ NOUVEAU: 1 = image par défaut
});
// ============================================
// CHANNELS (Canaux de vente)
// ============================================
export const channels = sqliteTable("channels", {
  id: text("id").primaryKey(),
  name: text("name").notNull().unique(),
  // "Boutique", "Instagram", "Facebook", "WhatsApp"
});

// ============================================
// SALES (Ventes)
// ============================================
export const sales = sqliteTable("sales", {
  id: text("id").primaryKey(),
  productId: text("product_id").references(() => products.id),
  variantId: text("variant_id").references(() => variants.id),
  channelId: text("channel_id").references(() => channels.id),
  customerId: text("customer_id").references(() => customers.id),
  // Optionnel - pour le suivi des clients réguliers

  quantity: integer("quantity").notNull(),

  // ========== PRIX ==========
  unitPriceListed: real("unit_price_listed").notNull(),
  // Prix affiché/conseillé (= product.sellingPrice au moment de la vente)

  unitPriceSold: real("unit_price_sold").notNull(),
  // Prix réellement payé (peut être inférieur si remise)

  discountAmount: real("discount_amount").notNull().default(0),
  // = unitPriceListed - unitPriceSold

  discountReason: text("discount_reason"),
  // "Amie", "Fin de saison", "Négociation", "Client fidèle"

  saleDate: text("sale_date").notNull(),
  // Date de la vente

  // ========== RETOURS ==========
  isReturned: integer("is_returned").notNull().default(0),
  // 0 = non retourné, 1 = retourné (SQLite n'a pas de boolean natif)

  returnedAt: text("returned_at"),
  // Date du retour

  returnReason: text("return_reason"),
  // "Taille incorrecte", "Défaut qualité", "Client a changé d'avis"

  // ========== TAILLE VENDUE ==========
  sizeLabel: text("size_label"),
  // "S", "M", "L", etc.
  // Stocké pour référence même si le stock change après

  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
});

// ============================================
// EXPENSES (Charges)
// ============================================
export const expenses = sqliteTable("expenses", {
  id: text("id").primaryKey(),
  label: text("label").notNull(), // "Loyer boutique", "Salaire employée", "Taxi voyage"
  amount: real("amount").notNull(),

  type: text("type").notNull(),
  // "fixed" = charges fixes mensuelles (loyer, salaires) → utilisées dans dashboard uniquement
  // "variable" = charge ponctuelle locale (réparation, publicité)
  // "trip" = charge liée à un voyage spécifique (déjà dans trips, mais pour détail supplémentaire)

  frequency: text("frequency"),
  // "monthly" | "one-off" | null

  tripId: text("trip_id").references(() => trips.id),
  // Lien optionnel vers un voyage (si type = "trip")

  date: text("date").notNull(),
  // Date de la charge

  notes: text("notes"),

  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
});

// ============================================
// RELATIONS
// ============================================

export const currencyRatesRelations = relations(currencyRates, ({ many }) => ({
  products: many(products),
}));

export const suppliersRelations = relations(suppliers, ({ many }) => ({
  trips: many(trips),
  products: many(products),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const customersRelations = relations(customers, ({ many }) => ({
  sales: many(sales),
}));

export const tripsRelations = relations(trips, ({ one, many }) => ({
  supplier: one(suppliers, {
    fields: [trips.supplierId],
    references: [suppliers.id],
  }),
  products: many(products),
  expenses: many(expenses),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
  supplier: one(suppliers, {
    fields: [products.supplierId],
    references: [suppliers.id],
  }),
  trip: one(trips, {
    fields: [products.tripId],
    references: [trips.id],
  }),
  currencyRate: one(currencyRates, {
    fields: [products.currencyRateId],
    references: [currencyRates.id],
  }),
  variants: many(variants),
  images: many(productImages),
  sales: many(sales),
}));

export const variantsRelations = relations(variants, ({ one, many }) => ({
  product: one(products, {
    fields: [variants.productId],
    references: [products.id],
  }),
  images: many(productImages),
  sales: many(sales),
}));

export const productImagesRelations = relations(productImages, ({ one }) => ({
  product: one(products, {
    fields: [productImages.productId],
    references: [products.id],
  }),
  variant: one(variants, {
    fields: [productImages.variantId],
    references: [variants.id],
  }),
}));

export const channelsRelations = relations(channels, ({ many }) => ({
  sales: many(sales),
}));

export const salesRelations = relations(sales, ({ one }) => ({
  product: one(products, {
    fields: [sales.productId],
    references: [products.id],
  }),
  variant: one(variants, {
    fields: [sales.variantId],
    references: [variants.id],
  }),
  channel: one(channels, {
    fields: [sales.channelId],
    references: [channels.id],
  }),
  customer: one(customers, {
    fields: [sales.customerId],
    references: [customers.id],
  }),
}));

export const expensesRelations = relations(expenses, ({ one }) => ({
  trip: one(trips, {
    fields: [expenses.tripId],
    references: [trips.id],
  }),
}));