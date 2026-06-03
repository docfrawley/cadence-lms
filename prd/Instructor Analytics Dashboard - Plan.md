# Instructor Analytics Dashboard — Implementation Plan

Reference PRD: [Instructor Analytics Dashboard](./Instructor%20Analytics%20Dashboard.md)

---

## Phase 1: Data Layer

Build and fully test the `analyticsService` before any UI work. All subsequent phases depend on this.

### Tasks

- Install `recharts` as a production dependency
- Create `app/services/analyticsService.ts` with the following functions:
  - `getInstructorOverviewStats(instructorId, since?)` — revenue total, enrollment count, avg rating, active student count
  - `getRevenueTrend(instructorId, since?)` — time-bucketed purchases array for chart
  - `getEnrollmentTrend(instructorId, since?)` — time-bucketed enrollments array for chart
  - `getCourseBreakdownTable(instructorId, since?)` — per-course rows: revenue, enrollments, completion rate, avg rating
  - `getCourseRevenueSnapshot(courseId, since?)` — total revenue, purchase count, avg sale price
  - `getCourseRatingDistribution(courseId)` — counts for each star value 1–5 (no missing keys)
  - `getLessonDropoffStats(courseId)` — per-lesson completion % ordered by module position → lesson position, with module title
  - `getQuizPassRates(courseId)` — pass rate per quiz keyed by lesson id; `null` for lessons with no quiz
- Create `app/services/analyticsService.test.ts` covering:
  - Revenue total sums correctly within time window and excludes outside it
  - Active student count is distinct users (not row count)
  - Lesson drop-off is ordered by module position then lesson position
  - Rating distribution always returns all 5 keys, zeros for missing values
  - Quiz pass rate returns `null` for lessons without a quiz (no divide-by-zero)

### Definition of Done

All tests pass. No UI changes.

---

## Phase 2: Top-Level Overview (`/instructor/analytics`)

Deliver the cross-course dashboard. Instructors can see their full business picture in one place.

### Tasks

- Add route `instructor.analytics.tsx`
- Register route in `routes.ts`
- Build time range selector as a segmented control (`?period=7d|30d|90d|all` URL param); loader reads param and passes `since` date to service calls
- Render 4 metric cards: Total Revenue, New Enrollments, Avg Rating, Active Students
- Render dual-line trend chart (revenue + enrollments over time) using Recharts, styled to match existing shadcn/ui design
- Render per-course breakdown table: Course | Revenue | Enrollments | Completion Rate | Avg Rating — each row links to `/instructor/:courseId/analytics`
- Add empty state when instructor has no courses or no data for the selected period
- Add "Analytics" link to each course card on the existing `/instructor` overview page

### Definition of Done

An instructor can navigate to `/instructor/analytics`, switch time periods, and see accurate aggregated stats and a working trend chart. The course table links correctly to per-course pages (which don't exist yet — a 404 is acceptable at this phase).

---

## Phase 3: Per-Course Drill-Down (`/instructor/:courseId/analytics`)

Deliver the granular per-course view. Instructors can identify exactly where students disengage.

### Tasks

- Add route `instructor.$courseId.analytics.tsx`
- Register route in `routes.ts`
- Reuse the same time range selector component from Phase 2 (period param scopes revenue/enrollment snapshots)
- Render 3 snapshot cards: Total Revenue, Purchase Count, Avg Sale Price
- Render rating section: avg + count headline, plus a 5-bar histogram (Recharts BarChart) for star distribution
- Render lesson drop-off bar chart: one bar per lesson, ordered by module → lesson position, with module name as a labelled section divider on the x-axis
- Render quiz pass rate inline alongside each lesson bar (small badge or stat label)
- Add empty state for courses with no enrollments or no lesson progress data
- Add tab bar to the existing `instructor.$courseId.tsx` course editor: **Edit | Students | Analytics** — Analytics tab links to this new route

### Definition of Done

An instructor can navigate from the course editor's Analytics tab to the per-course analytics page and see rating distribution, lesson drop-off chart, and quiz pass rates. The tab bar is present on all three course editor views (Edit, Students, Analytics).
