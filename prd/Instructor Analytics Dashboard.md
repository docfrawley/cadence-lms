# Instructor Analytics Dashboard

## Problem Statement

Instructors publishing courses on the platform have no way to understand how their courses are performing beyond a raw student roster. They cannot see revenue trends, identify which lessons cause students to disengage, understand course completion rates in aggregate, or compare performance across their catalog — leaving them unable to make informed decisions about course content, pricing, or marketing.

## Solution

A two-level analytics dashboard accessible from the instructor area. A top-level overview at `/instructor/analytics` surfaces revenue, enrollment, rating, and engagement trends across all of an instructor's courses for a selected time period. A per-course drill-down at `/instructor/:courseId/analytics` provides granular detail: snapshot sales metrics, rating distribution, lesson-by-lesson drop-off rates, and quiz pass rates — giving instructors precise signal about where students struggle or disengage.

## User Stories

1. As an instructor, I want to see total revenue across all my courses for a selected time period, so that I can track how my business is growing.
2. As an instructor, I want to see total new enrollments across all my courses for a selected time period, so that I can understand audience growth.
3. As an instructor, I want to see my average rating across all courses, so that I can gauge overall student satisfaction.
4. As an instructor, I want to see how many students were active (made lesson progress) in a given period, so that I can measure ongoing engagement beyond purchase counts.
5. As an instructor, I want to switch between 7-day, 30-day, 90-day, and all-time views with a single click, so that I can quickly compare short-term and long-term trends.
6. As an instructor, I want to see a trend chart showing revenue and enrollments over time, so that I can spot peaks, declines, and seasonal patterns.
7. As an instructor, I want a table comparing all my courses side by side (revenue, enrollments, completion rate, avg rating), so that I can identify which courses are underperforming at a glance.
8. As an instructor, I want each row in the course comparison table to link to that course's detailed analytics, so that I can drill into the details without navigating separately.
9. As an instructor, I want to navigate to per-course analytics via a tab on the course editor ("Edit | Students | Analytics"), so that I can move between course management and analytics fluidly.
10. As an instructor, I want to see total revenue, purchase count, and average sale price for a specific course, so that I can understand its commercial performance.
11. As an instructor, I want to see a course's average rating and total review count as a headline stat, so that I can quickly assess student sentiment.
12. As an instructor, I want to see a rating distribution histogram (how many 1–5 star ratings a course received), so that I can detect polarising content that a simple average would obscure.
13. As an instructor, I want to see a bar chart of lesson completion rates ordered by module and lesson position, so that I can identify exactly where students stop progressing.
14. As an instructor, I want module boundaries clearly labelled on the lesson drop-off chart, so that I can contextualise which module a problem lesson belongs to.
15. As an instructor, I want to see quiz pass rates displayed alongside each lesson in the drop-off chart, so that I can tell whether a quiz is causing the drop-off.
16. As an instructor, I want analytics data scoped only to my own courses, so that I cannot see another instructor's data.
17. As an instructor, I want the analytics pages to show a sensible empty state when a course has no purchases or student activity yet, so that the UI doesn't show confusing zeros or broken charts.

## Implementation Decisions

- **No schema changes.** All required data exists: `purchases` (revenue), `enrollments` (new students), `lessonProgress` (completion, active students), `courseReviews` (ratings), `quizAttempts` (pass rates), `videoWatchEvents` (watch depth). No new tables or columns are needed.
- **New `analyticsService` module.** All query logic lives in a single new service, consistent with the existing pattern of one service file per domain. Functions are pure (accept `instructorId` or `courseId` + optional `since` date), synchronous Drizzle calls, no side effects.
- **Key service functions:**
  - `getInstructorOverviewStats(instructorId, since?)` — revenue total, enrollment count, average rating, active student count
  - `getRevenueTrend(instructorId, since?)` — time-bucketed purchases for trend chart
  - `getEnrollmentTrend(instructorId, since?)` — time-bucketed enrollments for trend chart
  - `getCourseBreakdownTable(instructorId, since?)` — per-course row: revenue, enrollments, completion rate, avg rating
  - `getCourseRevenueSnapshot(courseId, since?)` — total revenue, purchase count, avg sale price
  - `getCourseRatingDistribution(courseId)` — count of ratings grouped by star value (1–5)
  - `getLessonDropoffStats(courseId)` — per-lesson completion rate ordered by module position then lesson position, with module title included
  - `getQuizPassRates(courseId)` — pass rate per quiz, keyed by lesson id for inline display
- **Time range filter** is a URL search param (`?period=7d|30d|90d|all`), read in the loader, passed to service functions as a `since` date. Segmented control in the UI updates the URL.
- **Charting library:** Recharts. Consistent with the shadcn/ui chart primitive (which is built on Recharts). Install as a production dependency.
- **Two new routes:**
  - `instructor.analytics.tsx` — top-level overview
  - `instructor.$courseId.analytics.tsx` — per-course drill-down
- **Navigation update:** The existing `instructor.$courseId.tsx` course editor gains a tab bar ("Edit | Students | Analytics"). The instructor course list at `instructor.tsx` gains an Analytics link on each course card.
- **Active student definition:** A student is "active" in a period if they have at least one `lessonProgress` record updated within that period for any lesson belonging to the instructor's courses.
- **Lesson drop-off metric:** Percentage of enrolled students who have a `completed` `lessonProgress` record for each lesson. Video watch depth from `videoWatchEvents` is out of scope for this PRD.
- **Per-course page does not include a trend chart.** Snapshot totals only — the trend chart belongs on the top-level overview.

## Testing Decisions

- **What makes a good test:** Test the return values of service functions against known seeded data. Do not test Drizzle internals or SQL structure — test that given specific enrollments, purchases, and progress records, the service returns the correct aggregated numbers. One assertion per behaviour.
- **Primary seam:** `analyticsService.test.ts`, following the exact pattern of `courseService.test.ts` — `createTestDb()` creates an in-memory SQLite instance with real migrations applied, `seedBaseData()` provides baseline fixtures, `vi.mock("~/db")` swaps the module-level db client for the test instance.
- **Modules under test:** `analyticsService` only. Route loaders are thin pass-throughs and do not require their own tests.
- **Representative test cases:**
  - Revenue total correctly sums `pricePaid` values within the time window and excludes purchases outside it
  - Active student count counts distinct users with `lessonProgress` activity in the period
  - Lesson drop-off returns lessons in module-position → lesson-position order
  - Rating distribution returns a count of 0 for star values with no reviews (not missing keys)
  - Quiz pass rate returns `null` for lessons with no quiz, not a divide-by-zero error

## Out of Scope

- Custom date range picker (fixed periods only: 7d / 30d / 90d / all time)
- Video watch depth on the per-course analytics page
- Comment activity or unread comment inbox
- Revenue/enrollment trend chart on the per-course page
- Country-level revenue breakdown (PPP vs full-price split)
- CSV/data export
- Admin-level analytics across all instructors
- Email/notification digests of analytics data
- Cohort analysis or student segmentation

## Further Notes

- The `purchases` table is the source of truth for revenue — it is separate from `enrollments` intentionally (free enrollments, team seat redemptions, and paid purchases are tracked independently).
- PPP pricing means `AVG(pricePaid)` will naturally be below list price for courses with international buyers — this is expected and surfaces naturally in the "avg sale price" metric without needing explicit PPP labelling.
- The `courseReviews` table enforces one review per student per course at the DB level (`unique(userId, courseId)`), so rating distribution counts are trustworthy.
