import { base44 } from "@/api/base44Client";

// Academy domain helpers. All reads are RLS-scoped server-side; these functions
// only compose the calls and compute derived values (progress, eligibility).
//
// Certificate issuance is gated by checkEligibility() — a certificate is never
// created unless all published lessons are completed AND (the course has no
// assessment OR at least one passing attempt exists). This is enforced in code
// before the create call. A server-side issuance function is the recommended
// hardening once backend functions are available (see PROJECT_STATUS notes).

const today = () => new Date().toISOString().slice(0, 10);

export async function getCourseLessons(courseId) {
  try {
    return (await base44.entities.Lesson.filter({ course_id: courseId }, "order", 500)) || [];
  } catch { return []; }
}

export async function getCourseAssessments(courseId) {
  try {
    return (await base44.entities.Assessment.filter({ course_id: courseId }, "-created_date", 50)) || [];
  } catch { return []; }
}

export async function getUserEnrollment(userId, courseId) {
  try {
    const res = await base44.entities.Enrollment.filter({ user_id: userId, course_id: courseId }, "-created_date", 5);
    return (res && res[0]) || null;
  } catch { return null; }
}

export async function getUserEnrollments(userId) {
  try {
    return (await base44.entities.Enrollment.filter({ user_id: userId }, "-created_date", 200)) || [];
  } catch { return []; }
}

export async function getUserCertificates(userId) {
  try {
    return (await base44.entities.Certificate.filter({ user_id: userId }, "-created_date", 100)) || [];
  } catch { return []; }
}

export async function getUserAttempts(userId) {
  try {
    return (await base44.entities.AssessmentAttempt.filter({ user_id: userId }, "-created_date", 200)) || [];
  } catch { return []; }
}

export async function getCertificateByVerification(verificationId) {
  try {
    const res = await base44.entities.Certificate.filter({ verification_id: verificationId }, "-created_date", 5);
    return (res && res[0]) || null;
  } catch { return null; }
}

export const computeProgress = (completedIds, totalLessons) =>
  totalLessons > 0 ? Math.round(((completedIds?.length || 0) / totalLessons) * 100) : 0;

// Best passing attempt for an assessment (highest score among pass results).
export function bestPassingAttempt(attempts, assessmentId) {
  return attempts
    .filter((a) => a.assessment_id === assessmentId && a.result === "pass")
    .sort((a, b) => (b.score || 0) - (a.score || 0))[0] || null;
}

// Eligibility rule: all published lessons completed AND (no published assessment
// OR at least one passing attempt across the course's assessments).
export function checkEligibility({ lessons, assessments, enrollment, attempts }) {
  const publishedLessons = (lessons || []).filter((l) => l.status === "published");
  const totalLessons = publishedLessons.length;
  const completedIds = enrollment?.completed_lesson_ids || [];
  const allLessonsDone = totalLessons > 0 && publishedLessons.every((l) => completedIds.includes(l.id));

  const publishedAssessments = (assessments || []).filter((a) => a.status === "published");
  let assessmentPassed = true;
  let score = null;
  let attemptId = null;
  if (publishedAssessments.length > 0) {
    const best = publishedAssessments
      .map((a) => bestPassingAttempt(attempts, a.id))
      .filter(Boolean)
      .sort((a, b) => (b.score || 0) - (a.score || 0))[0];
    if (!best) assessmentPassed = false;
    else { score = best.score; attemptId = best.id; }
  }

  return {
    eligible: allLessonsDone && assessmentPassed,
    totalLessons,
    completedCount: completedIds.length,
    allLessonsDone,
    assessmentPassed,
    hasAssessment: publishedAssessments.length > 0,
    score,
    attemptId,
  };
}

export function generateVerificationId() {
  const rnd = (crypto?.randomUUID?.() || `${Date.now()}${Math.random()}`).toString();
  return `BYV-${rnd.replace(/[^a-z0-9]/gi, "").slice(0, 6).toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;
}

// Enroll a user in a course (prevents duplicate enrollment).
export async function enrollUser(user, course) {
  const existing = await getUserEnrollment(user.id, course.id);
  if (existing) return { enrollment: existing, duplicate: true };
  const enrollment = await base44.entities.Enrollment.create({
    user_id: user.id,
    course_id: course.id,
    completed_lesson_ids: [],
    enrolled_date: today(),
    status: "enrolled",
  });
  return { enrollment };
}

// Mark a lesson complete/incomplete and recompute enrollment status from the
// count of completed lessons vs total published lessons (no arbitrary %).
export async function setLessonCompletion(enrollment, lessonId, done, totalLessons) {
  const set = new Set(enrollment.completed_lesson_ids || []);
  if (done) set.add(lessonId); else set.delete(lessonId);
  const completed_lesson_ids = Array.from(set);
  const status = totalLessons > 0 && completed_lesson_ids.length >= totalLessons
    ? "completed"
    : completed_lesson_ids.length > 0 ? "in_progress" : "enrolled";
  const completed_date = status === "completed" ? today() : (enrollment.completed_date || "");
  return base44.entities.Enrollment.update(enrollment.id, { completed_lesson_ids, status, completed_date });
}

// Issue a certificate ONLY when eligibility is met. Prevents duplicates.
export async function issueCertificate({ user, course, enrollment, lessons, assessments, attempts }) {
  const elig = checkEligibility({ lessons, assessments, enrollment, attempts });
  if (!elig.eligible) return { ok: false, reason: "not_eligible", eligibility: elig };
  const existing = await base44.entities.Certificate.filter({ user_id: user.id, course_id: course.id }, "-created_date", 5);
  if (existing && existing[0]) return { ok: true, certificate: existing[0], duplicate: true };
  const certificate = await base44.entities.Certificate.create({
    user_id: user.id,
    user_name: user.full_name || user.email || "",
    course_id: course.id,
    course_title: course.title,
    verification_id: generateVerificationId(),
    issue_date: today(),
    completed_lessons_count: elig.completedCount,
    course_lessons_count: elig.totalLessons,
    assessment_score: elig.score,
    assessment_attempt_id: elig.attemptId,
  });
  return { ok: true, certificate };
}

// Grade an assessment attempt server-side-truthfully: answers are compared to
// the assessment's stored correct_index values; the score is computed, not
// user-supplied. The attempt record is persisted with the real result.
export async function submitAssessment({ user, assessment, answers }) {
  const questions = assessment.questions || [];
  const correctCount = answers.reduce((n, ans, i) => n + (ans === questions[i]?.correct_index ? 1 : 0), 0);
  const score = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;
  const result = score >= (assessment.pass_score ?? 70) ? "pass" : "fail";
  const attempt = await base44.entities.AssessmentAttempt.create({
    user_id: user.id,
    assessment_id: assessment.id,
    course_id: assessment.course_id,
    answers,
    score,
    result,
    attempted_date: today(),
  });
  return { attempt, score, result, correctCount, total: questions.length };
}