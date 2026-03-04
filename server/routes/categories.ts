import { Express } from "express";
import { randomUUID } from "crypto";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { categories } from "@shared/schema";

export function registerCategoriesRoutes(app: Express) {
    app.get("/api/categories", async (_req, res) => {
  try {
    const rows = await db.select().from(categories);
    res.json(rows);
  } catch (err) {
    console.error("Failed to fetch categories:", err);
    res.status(500).json({ message: "Failed to fetch categories" });
  }
});

app.post("/api/categories", async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) {
      return res.status(400).json({ message: "Name required" });
    }

    const id = randomUUID();
    const [row] = await db
      .insert(categories)
      .values({ id, name })
      .returning();

    res.status(201).json(row);
  } catch (err) {
    console.error("Failed to create category:", err);
    res.status(500).json({ message: "Failed to create category" });
  }
});

}