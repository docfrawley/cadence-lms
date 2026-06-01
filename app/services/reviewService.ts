import { eq, and, sql } from "drizzle-orm";
import { db } from "~/db";
import { courseReviews } from "~/db/schema";

export function getCourseReview(userId: number, courseId: number) {
  return db
    .select()
    .from(courseReviews)
    .where(and(eq(courseReviews.userId, userId), eq(courseReviews.courseId, courseId)))
    .get();
}

export function upsertCourseReview(userId: number, courseId: number, rating: number) {
  const existing = getCourseReview(userId, courseId);
  if (existing) {
    return db
      .update(courseReviews)
      .set({ rating })
      .where(eq(courseReviews.id, existing.id))
      .returning()
      .get();
  }
  return db
    .insert(courseReviews)
    .values({ userId, courseId, rating })
    .returning()
    .get();
}

export function getCourseRatingStats(courseId: number): { avg: number | null; count: number } {
  const result = db
    .select({
      avg: sql<number | null>`CAST(AVG(${courseReviews.rating}) AS REAL)`,
      count: sql<number>`COUNT(*)`,
    })
    .from(courseReviews)
    .where(eq(courseReviews.courseId, courseId))
    .get();

  return { avg: result?.avg ?? null, count: result?.count ?? 0 };
}
