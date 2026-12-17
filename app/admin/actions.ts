"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { parseCsv } from "@/lib/csv";

export interface ActionState {
  ok: boolean;
  message: string | null;
  errors?: string[];
}

export async function updatePassPercentAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin();
  const admin = createAdminClient();

  const raw = Number(formData.get("pass_percent"));
  if (!Number.isInteger(raw) || raw < 1 || raw > 100) {
    return {
      ok: false,
      message: "Pass percentage must be a whole number between 1 and 100.",
    };
  }

  const { error } = await admin
    .from("settings")
    .update({ pass_percent: raw })
    .eq("id", 1);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/admin");
  revalidatePath("/dashboard");
  return { ok: true, message: `Pass mark updated to ${raw}%.` };
}

export async function createUserAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin();
  const admin = createAdminClient();

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const fullName = String(formData.get("full_name") ?? "").trim();
  const roleInput = String(formData.get("role") ?? "student");
  const role = roleInput === "admin" ? "admin" : "student";

  if (!email) {
    return { ok: false, message: "Email is required." };
  }
  if (password.length < 6) {
    return {
      ok: false,
      message: "Password must be at least 6 characters long.",
    };
  }

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (error || !data.user) {
    return {
      ok: false,
      message: error?.message ?? "Failed to create user.",
    };
  }

  const { error: profileError } = await admin
    .from("profiles")
    .update({
      full_name: fullName || null,
      role,
    })
    .eq("id", data.user.id);

  if (profileError) {
    return {
      ok: false,
      message: `User created, but failed to update profile: ${profileError.message}`,
    };
  }

  revalidatePath("/admin/users");
  revalidatePath("/admin");
  return { ok: true, message: `Created account for ${email}.` };
}

export async function resetUserPasswordAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin();
  const admin = createAdminClient();

  const userId = String(formData.get("user_id") ?? "").trim();
  const newPassword = String(formData.get("password") ?? "");

  if (!userId) {
    return { ok: false, message: "Missing user ID." };
  }
  if (newPassword.length < 6) {
    return {
      ok: false,
      message: "New password must be at least 6 characters.",
    };
  }

  const { error } = await admin.auth.admin.updateUserById(userId, {
    password: newPassword,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  return { ok: true, message: "Password updated." };
}

export async function deleteUserAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { user: currentUser } = await requireAdmin();
  const admin = createAdminClient();

  const userId = String(formData.get("user_id") ?? "").trim();
  if (!userId) {
    return { ok: false, message: "Missing user ID." };
  }
  if (userId === currentUser.id) {
    return { ok: false, message: "You cannot delete your own admin account." };
  }

  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/admin/users");
  revalidatePath("/admin");
  return { ok: true, message: "User deleted." };
}

export async function saveQuestionAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin();
  const admin = createAdminClient();

  const idRaw = String(formData.get("id") ?? "").trim();
  const topic = String(formData.get("topic") ?? "").trim();
  const stem = String(formData.get("stem") ?? "").trim();
  const option1 = String(formData.get("option1") ?? "").trim();
  const option2 = String(formData.get("option2") ?? "").trim();
  const option3 = String(formData.get("option3") ?? "").trim();
  const option4 = String(formData.get("option4") ?? "").trim();
  const correct = Number(formData.get("correct"));
  const explanation = String(formData.get("explanation") ?? "").trim();
  const active = formData.get("active") === "on" || formData.get("active") === "true";

  if (!topic || !stem || !option1 || !option2 || !option3 || !option4) {
    return {
      ok: false,
      message: "Topic, question stem, and all 4 options are required.",
    };
  }
  if (!Number.isInteger(correct) || correct < 1 || correct > 4) {
    return { ok: false, message: "Correct option must be between 1 and 4." };
  }

  const payload = {
    topic,
    stem,
    options: [option1, option2, option3, option4],
    correct,
    explanation: explanation || null,
    active,
  };

  if (idRaw) {
    const id = Number(idRaw);
    if (!Number.isInteger(id)) {
      return { ok: false, message: "Invalid question ID." };
    }
    const { error } = await admin.from("questions").update(payload).eq("id", id);
    if (error) return { ok: false, message: error.message };
    revalidatePath("/admin/questions");
    return { ok: true, message: `Updated question #${id}.` };
  }

  const { error } = await admin.from("questions").insert(payload);
  if (error) return { ok: false, message: error.message };

  revalidatePath("/admin/questions");
  revalidatePath("/admin");
  return { ok: true, message: "Question added." };
}

export async function toggleQuestionActiveAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin();
  const admin = createAdminClient();

  const id = Number(formData.get("id"));
  const nextActive = formData.get("next_active") === "true";

  if (!Number.isInteger(id)) {
    return { ok: false, message: "Invalid question ID." };
  }

  const { error } = await admin
    .from("questions")
    .update({ active: nextActive })
    .eq("id", id);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/admin/questions");
  return {
    ok: true,
    message: `Question #${id} ${nextActive ? "activated" : "deactivated"}.`,
  };
}

export async function deleteQuestionAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin();
  const admin = createAdminClient();

  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) {
    return { ok: false, message: "Invalid question ID." };
  }

  // Never hard-delete a question that has been used in any attempt.
  const { count, error: countError } = await admin
    .from("attempt_questions")
    .select("question_id", { count: "exact", head: true })
    .eq("question_id", id);

  if (countError) {
    return { ok: false, message: countError.message };
  }

  if ((count ?? 0) > 0) {
    return {
      ok: false,
      message: `Question #${id} has been used in ${count} attempt question(s) and cannot be deleted. Deactivate it instead.`,
    };
  }

  const { error } = await admin.from("questions").delete().eq("id", id);
  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/admin/questions");
  return { ok: true, message: `Question #${id} deleted.` };
}

const REQUIRED_CSV_COLUMNS = [
  "topic",
  "stem",
  "option1",
  "option2",
  "option3",
  "option4",
  "correct",
  "explanation",
] as const;

export async function importQuestionsCsvAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin();
  const admin = createAdminClient();

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, message: "Please select a non-empty CSV file." };
  }

  const content = await file.text();
  const rows = parseCsv(content);
  if (rows.length < 2) {
    return {
      ok: false,
      message: "CSV must include a header row and at least one question row.",
    };
  }

  const header = rows[0].map((col) => col.trim().toLowerCase());
  const colIndex = new Map<string, number>();
  header.forEach((col, idx) => colIndex.set(col, idx));

  const missingCols = REQUIRED_CSV_COLUMNS.filter((c) => !colIndex.has(c));
  if (missingCols.length > 0) {
    return {
      ok: false,
      message: `Missing required CSV column(s): ${missingCols.join(", ")}. Expected: ${REQUIRED_CSV_COLUMNS.join(",")}`,
    };
  }

  const lineErrors: string[] = [];
  const validRows: Array<{
    topic: string;
    stem: string;
    options: [string, string, string, string];
    correct: number;
    explanation: string | null;
    active: boolean;
  }> = [];

  for (let i = 1; i < rows.length; i++) {
    const lineNum = i + 1;
    const rawRow = rows[i];
    const get = (col: (typeof REQUIRED_CSV_COLUMNS)[number]) =>
      (rawRow[colIndex.get(col)!] ?? "").trim();

    const topic = get("topic");
    const stem = get("stem");
    const option1 = get("option1");
    const option2 = get("option2");
    const option3 = get("option3");
    const option4 = get("option4");
    const correctRaw = get("correct");
    const explanation = get("explanation");

    const rowErrs: string[] = [];
    if (!topic) rowErrs.push("topic is empty");
    if (!stem) rowErrs.push("stem is empty");
    if (!option1 || !option2 || !option3 || !option4) {
      rowErrs.push("all 4 options (option1-option4) must be non-empty");
    }
    const correct = Number(correctRaw);
    if (!/^[1-4]$/.test(correctRaw) || !Number.isInteger(correct)) {
      rowErrs.push(`correct must be 1, 2, 3, or 4 (got "${correctRaw}")`);
    }

    if (rowErrs.length > 0) {
      lineErrors.push(`Line ${lineNum}: ${rowErrs.join("; ")}`);
    } else {
      validRows.push({
        topic,
        stem,
        options: [option1, option2, option3, option4],
        correct,
        explanation: explanation || null,
        active: true,
      });
    }
  }

  if (lineErrors.length > 0) {
    return {
      ok: false,
      message: `Validation failed on ${lineErrors.length} line(s). No questions were imported.`,
      errors: lineErrors.slice(0, 50),
    };
  }

  // Insert in batches of 100
  for (let i = 0; i < validRows.length; i += 100) {
    const chunk = validRows.slice(i, i + 100);
    const { error } = await admin.from("questions").insert(chunk);
    if (error) {
      return {
        ok: false,
        message: `Import error at batch starting row ${i + 2}: ${error.message}`,
      };
    }
  }

  revalidatePath("/admin/questions");
  revalidatePath("/admin");
  return {
    ok: true,
    message: `Successfully imported ${validRows.length} question(s).`,
  };
}
