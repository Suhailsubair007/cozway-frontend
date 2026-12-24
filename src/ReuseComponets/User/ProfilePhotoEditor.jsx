import { useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Camera, Loader2 } from "lucide-react";
import { notify } from "@/lib/notify";
import axiosInstance from "@/config/axiosConfig";
import { getCroppedImg } from "@/config/cropImage";
import { updateUserDetails } from "@/redux/UserSlice";
import { Button } from "@/components/ui/button";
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
import ImageCropDialog from "@/ReuseComponets/Admin/common/ImageCropDialog";
import {
  IMAGE_TYPES,
  imageFileError,
  uploadImage,
} from "@/ReuseComponets/Admin/common/uploadImage";
import UserAvatar from "./UserAvatar";

// Photos are cropped square and saved at most this wide: plenty for an avatar.
const PHOTO_MAX_EDGE = 512;

// Profile photo: pick an image, crop it square, upload it, save it.
export default function ProfilePhotoEditor() {
  const dispatch = useDispatch();
  const userInfo = useSelector((state) => state.user.userInfo);
  const photo = userInfo?.profileImage ?? null;
  const inputRef = useRef(null);
  const [cropSource, setCropSource] = useState(null);
  const [fileError, setFileError] = useState(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);

  const handleFile = (event) => {
    const file = event.target.files?.[0];
    // Cleared so picking the same file again still opens the cropper.
    event.target.value = "";
    if (!file) return;
    const error = imageFileError(file);
    setFileError(error);
    if (!error) setCropSource(URL.createObjectURL(file));
  };

  const closeCropper = () => {
    if (cropSource) URL.revokeObjectURL(cropSource);
    setCropSource(null);
  };

  // Called by the crop dialog, which shows its own spinner meanwhile. On
  // failure the dialog stays open so the customer can try again.
  const savePhoto = async (areaPixels) => {
    try {
      const blob = await getCroppedImg(cropSource, areaPixels, { maxEdge: PHOTO_MAX_EDGE });
      const imageUrl = await uploadImage(blob);
      const { data } = await axiosInstance.put("/users/profile/photo", { imageUrl });
      dispatch(updateUserDetails({ profileImage: data.profileImage }));
      closeCropper();
      notify.success("Profile photo updated");
    } catch (error) {
      console.error("Error saving profile photo:", error);
      notify.error("Couldn't save your photo", {
        description:
          error.response?.data?.message ?? "Check your connection and try again.",
      });
    }
  };

  const removePhoto = async (event) => {
    // Keep the dialog open until the request finishes.
    event.preventDefault();
    if (isRemoving) return;
    setIsRemoving(true);
    try {
      await axiosInstance.delete("/users/profile/photo");
      dispatch(updateUserDetails({ profileImage: null }));
      setConfirmRemove(false);
      notify.success("Profile photo removed");
    } catch (error) {
      console.error("Error removing profile photo:", error);
      notify.error("Couldn't remove your photo", {
        description: "Check your connection and try again.",
      });
    } finally {
      setIsRemoving(false);
    }
  };

  return (
    <div className="flex items-center gap-5">
      <UserAvatar
        name={userInfo?.name}
        src={photo}
        size={80}
        alt={photo ? "Your profile photo" : ""}
      />
      <div className="min-w-0 space-y-2">
        <p className="text-sm font-medium text-foreground">Profile photo</p>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            className="h-9 rounded-full px-4"
            onClick={() => inputRef.current?.click()}
            aria-describedby="profile-photo-hint"
          >
            <Camera className="mr-2 h-4 w-4" aria-hidden="true" />
            {photo ? "Change photo" : "Upload photo"}
          </Button>
          {photo && (
            <Button
              type="button"
              variant="ghost"
              className="h-9 rounded-full px-4 text-muted-foreground hover:text-foreground"
              onClick={() => setConfirmRemove(true)}
            >
              Remove
            </Button>
          )}
        </div>
        <p
          id="profile-photo-hint"
          role={fileError ? "alert" : undefined}
          className={fileError ? "text-xs text-destructive" : "text-xs text-muted-foreground"}
        >
          {fileError ?? "JPG, PNG or WebP, up to 10 MB."}
        </p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_TYPES.join(",")}
        className="hidden"
        onChange={handleFile}
      />

      <ImageCropDialog
        source={cropSource}
        aspect={1}
        cropShape="round"
        title="Crop your photo"
        description="Drag to position your photo and zoom to fit the circle."
        confirmLabel="Save photo"
        onCancel={closeCropper}
        onConfirm={savePhoto}
      />

      <AlertDialog
        open={confirmRemove}
        onOpenChange={(open) => {
          if (!isRemoving) setConfirmRemove(open);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove your profile photo?</AlertDialogTitle>
            <AlertDialogDescription>
              Your initials will show in its place. You can add a new photo at any time.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isRemoving}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={removePhoto} disabled={isRemoving}>
              {isRemoving && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
              Remove photo
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
