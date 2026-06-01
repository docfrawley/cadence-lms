import { useState } from "react";
import { useFetcher } from "react-router";
import { Star, StarHalf } from "lucide-react";
import { cn } from "~/lib/utils";

export function StarDisplay({
  avg,
  count,
  starSize = "size-4",
  className,
}: {
  avg: number | null;
  count: number;
  starSize?: string;
  className?: string;
}) {
  if (avg === null || count === 0) return null;

  // Round to nearest 0.5 for half-star display
  const rounded = Math.round(avg * 2) / 2;
  const fullStars = Math.floor(rounded);
  const hasHalf = rounded % 1 === 0.5;
  const emptyStars = 5 - fullStars - (hasHalf ? 1 : 0);
  const displayAvg = (Math.round(avg * 10) / 10).toFixed(1);

  return (
    <span className={cn("flex items-center gap-1.5", className)}>
      <span className="flex items-center gap-0.5">
        {Array.from({ length: fullStars }).map((_, i) => (
          <Star key={`full-${i}`} className={cn(starSize, "fill-yellow-400 text-yellow-400")} />
        ))}
        {hasHalf && (
          <StarHalf className={cn(starSize, "fill-yellow-400 text-yellow-400")} />
        )}
        {Array.from({ length: emptyStars }).map((_, i) => (
          <Star key={`empty-${i}`} className={cn(starSize, "text-muted-foreground/40")} />
        ))}
      </span>
      <span className="text-sm font-medium">{displayAvg}</span>
      <span className="text-sm text-muted-foreground">
        ({count} {count === 1 ? "rating" : "ratings"})
      </span>
    </span>
  );
}

export function StarRatingInput({
  courseId,
  courseSlug,
  initialRating,
}: {
  courseId: number;
  courseSlug: string;
  initialRating: number | null;
}) {
  const fetcher = useFetcher();
  const [hovered, setHovered] = useState(0);

  const submittedRating = fetcher.formData
    ? parseInt(fetcher.formData.get("rating") as string)
    : null;
  const currentRating = submittedRating ?? initialRating ?? 0;

  const handleRate = (star: number) => {
    fetcher.submit(
      { rating: String(star) },
      { method: "post", action: `/courses/${courseSlug}` }
    );
  };

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-muted-foreground">
        {currentRating > 0 ? "Your rating" : "Rate this course"}
      </p>
      <div
        className="flex gap-0.5"
        onMouseLeave={() => setHovered(0)}
      >
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => handleRate(star)}
            onMouseEnter={() => setHovered(star)}
            className="rounded transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
          >
            <Star
              className={cn(
                "size-7 transition-colors",
                (hovered || currentRating) >= star
                  ? "fill-yellow-400 text-yellow-400"
                  : "text-muted-foreground/40"
              )}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
