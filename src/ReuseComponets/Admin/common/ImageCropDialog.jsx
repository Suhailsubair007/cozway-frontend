/* eslint-disable react/prop-types */
import { useCallback, useEffect, useState } from "react";
import Cropper from "react-easy-crop";
import { Loader2, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

// Mount the cropper after the dialog's open animation (200ms): react-easy-crop
// measures its box once, and a box that is still scaling gives a wrong crop area.
const CROPPER_DELAY_MS = 220;

// Crop step for a picked image. `source` is an object URL (null = closed);
// onConfirm gets the crop area in pixels and may be async. cropShape "round"
// shows a circle (for profile photos); the saved image is still square.
export default function ImageCropDialog({
  source,
  aspect,
  cropShape = "rect",
  title = "Crop image",
  description,
  confirmLabel = "Use image",
  onCancel,
  onConfirm,
}) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [areaPixels, setAreaPixels] = useState(null);
  const [ready, setReady] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Every new image starts centred and unzoomed.
  useEffect(() => {
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setAreaPixels(null);
    setReady(false);
    if (!source) return undefined;
    const timer = setTimeout(() => setReady(true), CROPPER_DELAY_MS);
    return () => clearTimeout(timer);
  }, [source]);

  const handleCropComplete = useCallback((_area, pixels) => {
    setAreaPixels(pixels);
  }, []);

  const handleConfirm = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      await onConfirm(areaPixels);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      open={Boolean(source)}
      onOpenChange={(open) => {
        if (!open && !isSaving) onCancel();
      }}
    >
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <div className="relative h-80 w-full overflow-hidden rounded-md bg-muted sm:h-96">
          {source && ready ? (
            <Cropper
              image={source}
              crop={crop}
              zoom={zoom}
              aspect={aspect}
              cropShape={cropShape}
              showGrid={cropShape !== "round"}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={handleCropComplete}
            />
          ) : (
            <Skeleton className="h-full w-full" />
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="image-crop-zoom">Zoom</Label>
          <div className="flex items-center gap-3">
            <ZoomOut className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <Slider
              id="image-crop-zoom"
              min={1}
              max={3}
              step={0.05}
              value={[zoom]}
              onValueChange={(value) => setZoom(value[0])}
            />
            <ZoomIn className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </div>
        </div>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" onClick={onCancel} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="button" onClick={handleConfirm} disabled={isSaving || !areaPixels}>
            {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
