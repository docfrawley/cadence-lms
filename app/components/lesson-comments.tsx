import { useState, useEffect } from "react";
import { useFetcher } from "react-router";
import { MessageSquare } from "lucide-react";
import { UserAvatar } from "~/components/user-avatar";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import { UserRole } from "~/db/schema";

export type CommentRow = {
  id: number;
  lessonId: number;
  userId: number;
  parentId: number | null;
  body: string;
  bodyHtml: string;
  deletedAt: string | null;
  createdAt: string;
  userName: string;
  userAvatarUrl: string | null;
  userRole: string;
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function canDelete(
  comment: CommentRow,
  currentUserId: number,
  currentUserRole: string,
  courseInstructorId: number
): boolean {
  return (
    comment.userId === currentUserId ||
    (currentUserRole === UserRole.Instructor &&
      courseInstructorId === currentUserId) ||
    currentUserRole === UserRole.Admin
  );
}

function AddCommentForm({
  parentId,
  onSuccess,
  placeholder = "Write a comment… (Markdown supported)",
  submitLabel = "Post Comment",
}: {
  parentId: number | null;
  onSuccess?: () => void;
  placeholder?: string;
  submitLabel?: string;
}) {
  const fetcher = useFetcher<{ success?: boolean; errors?: Record<string, string> }>();
  const [body, setBody] = useState("");

  useEffect(() => {
    if (fetcher.state === "idle" && fetcher.data?.success) {
      setBody("");
      onSuccess?.();
    }
  }, [fetcher.state, fetcher.data, onSuccess]);

  const isSubmitting = fetcher.state !== "idle";

  return (
    <fetcher.Form method="post">
      <input type="hidden" name="intent" value="add-comment" />
      {parentId !== null && (
        <input type="hidden" name="parentId" value={parentId} />
      )}
      <textarea
        name="body"
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder={placeholder}
        rows={3}
        maxLength={5000}
        className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      {fetcher.data?.errors?.body && (
        <p className="mt-1 text-sm text-destructive">{fetcher.data.errors.body}</p>
      )}
      <div className="mt-2">
        <Button type="submit" size="sm" disabled={!body.trim() || isSubmitting}>
          {isSubmitting ? "Posting…" : submitLabel}
        </Button>
      </div>
    </fetcher.Form>
  );
}

function CommentItem({
  comment,
  currentUserId,
  currentUserRole,
  courseInstructorId,
  isReply = false,
  onReply,
}: {
  comment: CommentRow;
  currentUserId: number;
  currentUserRole: string;
  courseInstructorId: number;
  isReply?: boolean;
  onReply?: () => void;
}) {
  const deleteFetcher = useFetcher();
  const isDeleting =
    deleteFetcher.state !== "idle" &&
    deleteFetcher.formData?.get("intent") === "delete-comment";

  if (comment.deletedAt || isDeleting) {
    return (
      <p className="text-sm italic text-muted-foreground">
        This comment was deleted.
      </p>
    );
  }

  const isDeletable = canDelete(
    comment,
    currentUserId,
    currentUserRole,
    courseInstructorId
  );
  const isStaff =
    comment.userRole === UserRole.Instructor ||
    comment.userRole === UserRole.Admin;

  return (
    <div className="flex gap-3">
      <UserAvatar
        name={comment.userName}
        avatarUrl={comment.userAvatarUrl}
        className="mt-0.5 size-8 shrink-0"
      />
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium">{comment.userName}</span>
          {isStaff && (
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
              {comment.userRole === UserRole.Admin ? "Admin" : "Instructor"}
            </span>
          )}
          <span className="text-xs text-muted-foreground">
            {formatDate(comment.createdAt)}
          </span>
        </div>
        <div
          className="prose prose-sm prose-neutral dark:prose-invert max-w-none"
          dangerouslySetInnerHTML={{ __html: comment.bodyHtml }}
        />
        <div className="mt-1.5 flex items-center gap-3">
          {!isReply && onReply && (
            <button
              type="button"
              onClick={onReply}
              className="text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              Reply
            </button>
          )}
          {isDeletable && (
            <deleteFetcher.Form method="post">
              <input type="hidden" name="intent" value="delete-comment" />
              <input type="hidden" name="commentId" value={comment.id} />
              <button
                type="submit"
                className="text-xs text-muted-foreground transition-colors hover:text-destructive"
              >
                Delete
              </button>
            </deleteFetcher.Form>
          )}
        </div>
      </div>
    </div>
  );
}

function CommentThread({
  comment,
  replies,
  currentUserId,
  currentUserRole,
  courseInstructorId,
}: {
  comment: CommentRow;
  replies: CommentRow[];
  currentUserId: number;
  currentUserRole: string;
  courseInstructorId: number;
}) {
  const [showReplyForm, setShowReplyForm] = useState(false);

  return (
    <div>
      <CommentItem
        comment={comment}
        currentUserId={currentUserId}
        currentUserRole={currentUserRole}
        courseInstructorId={courseInstructorId}
        onReply={() => setShowReplyForm(true)}
      />

      {replies.length > 0 && (
        <div className="ml-11 mt-4 space-y-4 border-l-2 border-border pl-4">
          {replies.map((reply) => (
            <CommentItem
              key={reply.id}
              comment={reply}
              currentUserId={currentUserId}
              currentUserRole={currentUserRole}
              courseInstructorId={courseInstructorId}
              isReply
            />
          ))}
        </div>
      )}

      {showReplyForm && (
        <div className="ml-11 mt-3 border-l-2 border-border pl-4">
          <AddCommentForm
            parentId={comment.id}
            onSuccess={() => setShowReplyForm(false)}
            placeholder="Write a reply… (Markdown supported)"
            submitLabel="Post Reply"
          />
          <button
            type="button"
            onClick={() => setShowReplyForm(false)}
            className="mt-2 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}

export function LessonComments({
  comments,
  currentUserId,
  currentUserRole,
  courseInstructorId,
}: {
  comments: CommentRow[];
  currentUserId: number;
  currentUserRole: string;
  courseInstructorId: number;
}) {
  const topLevel = comments.filter((c) => c.parentId === null);
  const visibleCount = comments.filter((c) => !c.deletedAt).length;

  return (
    <div className="mt-10 border-t pt-8">
      <div className="mb-6 flex items-center gap-2">
        <MessageSquare className="size-5" />
        <h2 className="text-xl font-semibold">
          {visibleCount === 0 ? "Comments" : `Comments (${visibleCount})`}
        </h2>
      </div>

      <AddCommentForm parentId={null} />

      {topLevel.length > 0 && (
        <div className="mt-8 space-y-6">
          {topLevel.map((comment) => (
            <CommentThread
              key={comment.id}
              comment={comment}
              replies={comments.filter((c) => c.parentId === comment.id)}
              currentUserId={currentUserId}
              currentUserRole={currentUserRole}
              courseInstructorId={courseInstructorId}
            />
          ))}
        </div>
      )}
    </div>
  );
}
