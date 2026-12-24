/* eslint-disable react/prop-types */
import { useState } from "react";
import { BadgeCheck, Loader2, MessageSquareText, Pencil, Star, Trash2 } from "lucide-react";
import { notify } from "@/lib/notify";
import axiosInstance from "@/config/axiosConfig";
import { cn } from "@/lib/utils";
import { formatDate } from "@/utils/format";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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

// The backend's limits (reviewController).
const MIN_LENGTH = 10;
const MAX_LENGTH = 1000;
const RATING_WORDS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

const plural = (count, word) => `${count} ${count === 1 ? word : `${word}s`}`;

// Five stars filled up to `value` (fractions allowed, e.g. 4.3).
export function Stars({ value, size = "h-4 w-4", className }) {
  const percent = Math.max(0, Math.min(100, (value / 5) * 100));
  const row = (extra) => (
    <span className={cn("flex gap-0.5", extra)}>
      {[0, 1, 2, 3, 4].map((i) => (
        <Star key={i} className={cn(size, "shrink-0 fill-current")} />
      ))}
    </span>
  );
  return (
    <span
      role="img"
      aria-label={`Rated ${value} out of 5`}
      className={cn("relative inline-flex", className)}
    >
      {row("text-neutral-200")}
      <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${percent}%` }}>
        {row("text-amber-500")}
      </span>
    </span>
  );
}

function StarPicker({ value, onChange }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <fieldset>
      <legend className="text-sm font-medium text-foreground">Your rating</legend>
      <div className="mt-2 flex items-center gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="cursor-pointer" onMouseEnter={() => setHover(n)}>
            <input
              type="radio"
              name="review-rating"
              value={n}
              checked={value === n}
              onChange={() => onChange(n)}
              className="peer sr-only"
            />
            <Star
              className={cn(
                "h-8 w-8 rounded transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2",
                shown >= n ? "fill-amber-500 text-amber-500" : "fill-transparent text-neutral-300"
              )}
              aria-hidden="true"
            />
            <span className="sr-only">
              {plural(n, "star")}, {RATING_WORDS[n]}
            </span>
          </label>
        ))}
        <span className="ml-2 text-sm text-muted-foreground" aria-hidden="true">
          {RATING_WORDS[shown] || "Choose a rating"}
        </span>
      </div>
    </fieldset>
  );
}

// Lives inside the dialog, so it starts fresh each time the dialog opens.
function ReviewForm({ productId, existing, onSaved, onCancel }) {
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [text, setText] = useState(existing?.description ?? "");
  const [saving, setSaving] = useState(false);
  const length = text.trim().length;
  const valid = rating > 0 && length >= MIN_LENGTH && length <= MAX_LENGTH;

  const submit = async (event) => {
    event.preventDefault();
    if (!valid || saving) return;
    setSaving(true);
    try {
      await axiosInstance.post(`/users/reviews/${productId}`, {
        rating,
        description: text.trim(),
      });
      notify.success(existing ? "Your review has been updated" : "Thanks for your review");
      onSaved();
    } catch (error) {
      console.error("Failed to save review:", error);
      notify.error(error.response?.data?.message ?? "Couldn't save your review. Please try again.");
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5">
        <StarPicker value={rating} onChange={setRating} />
        <div>
          <label htmlFor="review-text" className="text-sm font-medium text-foreground">
            Your review
          </label>
          <Textarea
            id="review-text"
            value={text}
            onChange={(event) => setText(event.target.value)}
            maxLength={MAX_LENGTH}
            rows={5}
            placeholder="How does it fit? How do the fabric and colour feel?"
            aria-describedby="review-text-hint"
            className="mt-1.5 resize-none rounded-lg"
          />
          <p
            id="review-text-hint"
            className="mt-1.5 flex justify-between gap-4 text-xs text-muted-foreground"
          >
            <span>
              {length < MIN_LENGTH
                ? `At least ${MIN_LENGTH} characters`
                : "Shown with your first name and last initial"}
            </span>
            <span className="tabular-nums">
              {text.length}/{MAX_LENGTH}
            </span>
          </p>
        </div>
      </div>
      <div className="flex flex-col-reverse gap-2 border-t bg-neutral-50 px-6 py-4 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" className="h-10 rounded-full px-5" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" className="h-10 rounded-full px-6" disabled={!valid || saving}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
          {existing ? "Save changes" : "Post review"}
        </Button>
      </div>
    </form>
  );
}

function ReviewItem({ review }) {
  const edited = new Date(review.updatedAt) - new Date(review.createdAt) > 60_000;
  return (
    <li className="py-5 first:pt-0">
      <div className="flex items-center justify-between gap-3">
        <Stars value={review.rating} size="h-3.5 w-3.5" />
        <time dateTime={review.createdAt} className="shrink-0 text-xs text-muted-foreground">
          {formatDate(review.createdAt)}
        </time>
      </div>
      <p className="mt-2.5 whitespace-pre-line break-words text-sm leading-relaxed text-foreground">
        {review.description}
      </p>
      <p className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span className="font-medium text-foreground">
          {review.name}
          {review.isMine && <span className="font-normal text-muted-foreground"> (you)</span>}
        </span>
        <span className="inline-flex items-center gap-1 text-success">
          <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Verified buyer
        </span>
        {edited && <span>Edited</span>}
      </p>
    </li>
  );
}

function ReviewsSkeleton() {
  return (
    <div className="grid gap-10 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-14" aria-hidden="true">
      <div>
        <div className="h-12 w-32 animate-pulse rounded bg-muted" />
        <div className="mt-5 space-y-2.5">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="h-2 animate-pulse rounded-full bg-muted" />
          ))}
        </div>
        <div className="mt-6 h-28 animate-pulse rounded-xl bg-muted" />
      </div>
      <div className="space-y-6">
        {[0, 1].map((i) => (
          <div key={i} className="space-y-2.5">
            <div className="h-3.5 w-24 animate-pulse rounded bg-muted" />
            <div className="h-4 w-full animate-pulse rounded bg-muted" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
          </div>
        ))}
      </div>
    </div>
  );
}

// The "Ratings & reviews" section of the product page. `reviews` comes from
// useProductReviews, which the page also uses for the rating under the name.
export default function ProductReviews({ productId, productName, reviews }) {
  const [formOpen, setFormOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { status, summary, hasMore, myReview, canReview, loadingMore, loadMore, reload } = reviews;
  const list = reviews.reviews;

  const deleteReview = async () => {
    setDeleting(true);
    try {
      await axiosInstance.delete(`/users/reviews/${productId}`);
      notify.success("Your review has been deleted");
      setConfirmDelete(false);
      reload();
    } catch (error) {
      console.error("Failed to delete review:", error);
      notify.error(error.response?.data?.message ?? "Couldn't delete your review. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  let body;
  if (status === "loading") {
    body = <ReviewsSkeleton />;
  } else if (status === "error" && !summary) {
    body = (
      <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
        Couldn&apos;t load the reviews.
        <Button variant="outline" className="h-9 rounded-full px-4" onClick={reload}>
          Try again
        </Button>
      </div>
    );
  } else {
    const count = summary?.count ?? 0;
    body = (
      <div className="grid gap-10 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-14">
        <div>
          {count > 0 ? (
            <>
              <div className="flex items-end gap-3">
                <p className="text-5xl font-semibold leading-none tracking-tight text-foreground">
                  {summary.average.toFixed(1)}
                </p>
                <div className="pb-0.5">
                  <Stars value={summary.average} />
                  <p className="mt-1 text-xs text-muted-foreground">{plural(count, "review")}</p>
                </div>
              </div>
              <ul className="mt-5 space-y-2" aria-label="Reviews by rating">
                {[5, 4, 3, 2, 1].map((star) => {
                  const n = summary.breakdown?.[star] ?? 0;
                  return (
                    <li key={star} className="flex items-center gap-3 text-xs">
                      <span className="flex w-7 shrink-0 items-center gap-0.5 text-foreground" aria-hidden="true">
                        {star}
                        <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                      </span>
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-100" aria-hidden="true">
                        <span
                          className="block h-full rounded-full bg-amber-500"
                          style={{ width: `${(n / count) * 100}%` }}
                        />
                      </span>
                      <span className="w-6 shrink-0 text-right tabular-nums text-muted-foreground" aria-hidden="true">
                        {n}
                      </span>
                      <span className="sr-only">
                        {star} stars: {plural(n, "review")}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">No ratings yet.</p>
          )}

          <div className="mt-6 rounded-xl bg-neutral-50 p-4">
            {myReview ? (
              <>
                <p className="text-sm font-medium text-foreground">You reviewed this shirt</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  You rated it {RATING_WORDS[myReview.rating].toLowerCase()} ({myReview.rating}/5).
                </p>
                <div className="mt-3 flex gap-2">
                  <Button variant="outline" className="h-9 rounded-full bg-white px-4" onClick={() => setFormOpen(true)}>
                    <Pencil className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    className="h-9 rounded-full px-4 text-muted-foreground hover:text-destructive"
                    onClick={() => setConfirmDelete(true)}
                  >
                    <Trash2 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    Delete
                  </Button>
                </div>
              </>
            ) : canReview ? (
              <>
                <p className="text-sm font-medium text-foreground">Got this shirt?</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Tell other customers how it fits and feels.
                </p>
                <Button className="mt-3 h-10 w-full rounded-full" onClick={() => setFormOpen(true)}>
                  Write a review
                </Button>
              </>
            ) : (
              <p className="flex gap-2 text-xs text-muted-foreground">
                <BadgeCheck className="h-4 w-4 shrink-0 text-foreground/60" aria-hidden="true" />
                Only customers who received this shirt can review it, so every review here is
                from a verified buyer.
              </p>
            )}
          </div>
        </div>

        <div className="min-w-0">
          {list.length === 0 ? (
            <div className="flex flex-col items-center rounded-xl border border-dashed px-4 py-10 text-center">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-100">
                <MessageSquareText className="h-5 w-5 text-foreground/70" aria-hidden="true" />
              </span>
              <p className="mt-3 text-sm font-medium text-foreground">No reviews yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Reviews from customers who received this shirt will show here.
              </p>
            </div>
          ) : (
            <>
              <ul className="divide-y">
                {list.map((review) => (
                  <ReviewItem key={review._id} review={review} />
                ))}
              </ul>
              {hasMore && (
                <Button
                  variant="outline"
                  className="mt-2 h-10 rounded-full px-5"
                  onClick={loadMore}
                  disabled={loadingMore}
                >
                  {loadingMore && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
                  Show more reviews
                </Button>
              )}
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <section id="reviews" aria-labelledby="reviews-heading" className="scroll-mt-24 border-t">
      <div className="container mx-auto px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
        <h2 id="reviews-heading" className="mb-6 text-xl font-semibold tracking-tight">
          Ratings &amp; reviews
        </h2>
        {body}
      </div>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="flex max-w-lg flex-col gap-0 overflow-hidden rounded-2xl p-0 sm:rounded-2xl">
          <DialogHeader className="border-b px-6 py-4 text-left">
            <DialogTitle className="text-base font-semibold">
              {myReview ? "Edit your review" : "Write a review"}
            </DialogTitle>
            <DialogDescription className="line-clamp-1 text-sm text-muted-foreground">
              {productName}
            </DialogDescription>
          </DialogHeader>
          <ReviewForm
            productId={productId}
            existing={myReview}
            onCancel={() => setFormOpen(false)}
            onSaved={() => {
              setFormOpen(false);
              reload();
            }}
          />
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent className="rounded-2xl sm:rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete your review?</AlertDialogTitle>
            <AlertDialogDescription>
              Your rating and review of {productName} will be removed. You can write a new one
              later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full" disabled={deleting}>
              Keep it
            </AlertDialogCancel>
            <AlertDialogAction
              className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleting}
              onClick={(event) => {
                event.preventDefault();
                deleteReview();
              }}
            >
              {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
              Delete review
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
