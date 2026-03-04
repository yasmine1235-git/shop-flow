
import { Express } from "express";
import { randomUUID } from "crypto";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { expenses } from "@shared/schema";

export function registerExpensesRoutes(app: Express) {

  app.get("/api/expenses", async (_req, res) => {
    try {
      const rows = await db.select().from(expenses);
      res.json(rows);
    } catch (err) {
      console.error("Failed to fetch expenses:", err);
      res.status(500).json({ message: "Failed to fetch expenses" });
    }
  });

  app.post("/api/expenses", async (req, res) => {
    try {
      const id = randomUUID();
      const body = req.body as { 
        label: string; 
        amount: number; 
        type: string; 
        frequency?: string | null; 
        tripId?: string | null; 
        date: string; 
        notes?: string | null 
      };
      
      const [row] = await db.insert(expenses).values({
        id,
        label: body.label,
        amount: body.amount,
        type: body.type,
        frequency: body.frequency ?? null,
        tripId: body.tripId ?? null,
        date: body.date,
        notes: body.notes ?? null,
      }).returning();
      
      res.status(201).json(row);
    } catch (err) {
      console.error("Failed to create expense:", err);
      res.status(500).json({ message: "Failed to create expense" });
    }
app.put("/api/expenses/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const body = req.body as {
      label?: string;
      amount?: number;
      type?: string;
      frequency?: string | null;
      tripId?: string | null;
      date?: string;
      notes?: string | null;
    };

    const [existing] = await db
      .select()
      .from(expenses)
      .where(eq(expenses.id, id));

    if (!existing) {
      return res.status(404).json({ message: "Expense not found" });
    }

    const updates: any = {};

    if (body.label !== undefined) updates.label = body.label;
    if (body.amount !== undefined) updates.amount = body.amount;
    if (body.type !== undefined) updates.type = body.type;
    if (body.frequency !== undefined) updates.frequency = body.frequency;
    if (body.tripId !== undefined) updates.tripId = body.tripId;
    if (body.date !== undefined) updates.date = body.date;
    if (body.notes !== undefined) updates.notes = body.notes;

    const [updated] = await db
      .update(expenses)
      .set(updates)
      .where(eq(expenses.id, id))
      .returning();

    res.json(updated);
  } catch (err) {
    console.error("Failed to update expense:", err);
    res.status(500).json({ message: "Failed to update expense" });
  }
});

  app.delete("/api/expenses/:id", async (req, res) => {
    try {
      const result = await db.delete(expenses).where(eq(expenses.id, req.params.id));
      res.status(204).send();
    } catch (err) {
      console.error("Failed to delete expense:", err);
      res.status(500).json({ message: "Failed to delete expense" });
    }
  });
});


}