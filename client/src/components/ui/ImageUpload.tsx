// client/src/components/ImageUpload.tsx
import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";

export interface ImageUploadProps {
  productId: string; // the product ID to associate the image with
  onUploadComplete?: () => void; // callback after successful upload
}

const ImageUpload: React.FC<ImageUploadProps> = ({ productId, onUploadComplete }) => {
  const { toast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      toast({ title: "Erreur", description: "Veuillez choisir un fichier", variant: "destructive" });
      return;
    }

    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("image", file);
      formData.append("productId", productId);

      const res = await fetch("/api/images/upload", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        throw new Error("Erreur lors de l'upload");
      }

      toast({ title: "Upload réussi ✓" });
      setFile(null);
      if (onUploadComplete) onUploadComplete();
    } catch (err: any) {
      toast({ title: "Erreur", description: err.message || "Upload échoué", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <Label>Image produit</Label>
      <Input type="file" accept="image/*" onChange={handleFileChange} />
      <Button onClick={handleUpload} disabled={uploading || !file}>
        {uploading ? "Uploading..." : "Upload"}
      </Button>
      {file && <p className="text-sm text-muted-foreground">{file.name}</p>}
    </div>
  );
};

export default ImageUpload;