import { Express } from "express";
import { randomUUID } from "crypto";
import { eq, sql } from "drizzle-orm";
import { db } from "../db";
import { currencyRates } from "@shared/schema";

export function registerCurrencyRatesRoutes(app: Express) {
  
  // GET tous les taux
  app.get("/api/currency-rates", async (_req, res) => {
    try {
      const rows = await db
        .select()
        .from(currencyRates)
        .orderBy(sql`${currencyRates.date} DESC`);
      res.json(rows);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch currency rates" });
    }
  });

 app.post("/api/currency-rates/fetch-by-date", async (req, res) => {
  try {
    const { date } = req.body;

    if (!date) {
      return res.status(400).json({ message: "Date requise" });
    }

    // Vérifier si existe déjà
    const [existing] = await db
      .select()
      .from(currencyRates)
      .where(eq(currencyRates.date, date));

    if (existing) {
      return res.json({
        message: "Taux déjà existant pour cette date",
        rate: existing,
      });
    }

    // 🔥 Appel API historique
    const response = await fetch(
      `https://api.exchangerate.host/${date}?base=TND`
    );

    if (!response.ok) {
      throw new Error("Erreur API taux");
    }

    const data = await response.json();

    const usdToTnd = 1 / data.rates.USD;
    const eurToTnd = 1 / data.rates.EUR;

    const id = randomUUID();

    const [row] = await db
      .insert(currencyRates)
      .values({
        id,
        date,
        usdToTnd: parseFloat(usdToTnd.toFixed(3)),
        eurToTnd: parseFloat(eurToTnd.toFixed(3)),
      })
      .returning();

    res.status(201).json(row);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur récupération taux" });
  }
});
    
}