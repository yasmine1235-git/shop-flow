import { Express, Request } from "express";
import { randomUUID } from "crypto";
import multer, { StorageEngine } from "multer";
import path from "path";
import fs from "fs";
import { db } from "../db";
import { productImages } from "@shared/schema";
import { eq } from "drizzle-orm";

// Type pour les requêtes avec fichiers
interface MulterRequest extends Request {
  file?: Express.Multer.File;
}

// Configuration multer pour upload
const storage: StorageEngine = multer.diskStorage({
  destination: (_req, _file, cb) => {
    // Stocker dans public/uploads
    const uploadPath = path.join(process.cwd(), "public", "uploads");
    
    // Créer le dossier s'il n'existe pas
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    
    cb(null, uploadPath);
  },
  filename: (_req, file, cb) => {
    const uniqueName = `${Date.now()}-${randomUUID()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (_req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (extname && mimetype) {
      cb(null, true);
    } else {
      cb(new Error("Only images (jpeg, jpg, png, webp) allowed"));
    }
  },
});

export function registerImagesRoutes(app: Express) {
  
  // Upload une image
// Dans registerImagesRoutes
app.post("/api/images/upload", upload.single("image"), async (req: MulterRequest, res) => {
  try {
    if (!req.file) {
      console.log("❌ No file uploaded");
      return res.status(400).json({ message: "No file uploaded" });
    }
    
    const { productId, variantId, sortOrder, isDefault } = req.body;
    
    if (!productId) {
      console.log("❌ No productId in request");
      return res.status(400).json({ message: "productId required" });
    }
    
    const url = `/uploads/${req.file.filename}`;
    
    console.log("📥 Uploading image:", {
      productId,
      variantId: variantId || "main",
      filename: req.file.filename,
      isDefault,
    });
    
    const id = randomUUID();
    const [row] = await db
      .insert(productImages)
      .values({
        id,
        productId,
        variantId: variantId || null,
        url,
        sortOrder: sortOrder ? parseInt(sortOrder) : 0,
        isDefault: isDefault === "1" ? 1 : 0,
      })
      .returning();
    
    console.log("✅ Image saved to DB:", { id, url });
    
    res.status(201).json(row);
  } catch (err) {
    console.error("❌ Failed to upload image:", err);
    res.status(500).json({ message: "Failed to upload image" });
  }
});
  
  // Supprimer une image
  app.delete("/api/images/:id", async (req, res) => {
    try {
      const [image] = await db
        .select()
        .from(productImages)
        .where(eq(productImages.id, req.params.id));
      
      if (!image) {
        return res.status(404).json({ message: "Image not found" });
      }
      
      // Supprimer le fichier physique
      const filePath = path.join(process.cwd(), "public", image.url);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
      
      // Supprimer de la DB
      await db.delete(productImages).where(eq(productImages.id, req.params.id));
      
      res.status(204).send();
    } catch (err) {
      console.error("Failed to delete image:", err);
      res.status(500).json({ message: "Failed to delete image" });
    }
  });
  
  // Get images pour un produit
  app.get("/api/images/product/:productId", async (req, res) => {
    try {
      const images = await db
        .select()
        .from(productImages)
        .where(eq(productImages.productId, req.params.productId))
        .orderBy(productImages.sortOrder);
      
      res.json(images);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch images" });
    }
  });
}