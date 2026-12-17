"use client";

import { useActionState, useState } from "react";
import type { Profile } from "@/lib/types";
import {
  createUserAction,
  deleteUserAction,
  resetUserPasswordAction,
  type ActionState,
} from "../actions";

const emptyState: ActionState = { ok: false, message: null };

function UserRowActions({
  user,
  isSelf,
}: {
  user: Profile & { attemptCount: number };
  isSelf: boolean;
}) {
  const [resetOpen, setResetOpen] = useState(false);
  const [resetState, resetAction, isResetting] = useActionState(
    resetUserPasswordAction,
    emptyState
  );
  const [deleteState, deleteAction, isDeleting] = useActionState(
    deleteUserAction,
    emptyState
  );

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        <button
          type="button"
          onClick={() => setResetOpen((v) => !v)}
          className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          {resetOpen ? "Cancel" : "Reset Password"}
        </button>

        <form
          action={deleteAction}
          onSubmit={(e) => {
            if (
              !window.confirm(
                `Delete user ${user.email ?? user.id}? This also deletes their exam attempts.`
              )
            ) {
              e.preventDefault();
            }
          }}
        >
          <input type="hidden" name="user_id" value={user.id} />
          <button
            type="submit"
            disabled={isSelf || isDeleting}
            title={isSelf ? "Cannot delete your own account" : "Delete user"}
            className="rounded border border-red-300 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            {isDeleting ? "Deleting…" : "Delete"}
          </button>
        </form>
      </div>

      {deleteState.message && !deleteState.ok ? (
        <div className="text-xs text-red-700 text-right">
          {deleteState.message}
        </div>
      ) : null}

      {resetOpen ? (
        <form
          action={resetAction}
          className="flex flex-wrap items-center justify-end gap-1.5 pt-1"
        >
          <input type="hidden" name="user_id" value={user.id} />
          <input
            name="password"
            type="password"
            required
            minLength={6}
            placeholder="New password (6+ chars)"
            className="w-44 rounded border border-slate-300 px-2.5 py-1 text-xs text-slate-900 focus:border-[#0f2c59] focus:outline-none"
          />
          <button
            type="submit"
            disabled={isResetting}
            className="rounded bg-[#0f2c59] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#163d7a] disabled:opacity-60 cursor-pointer"
          >
            {isResetting ? "Saving…" : "Save"}
          </button>
        </form>
      ) : null}

      {resetState.message ? (
        <div
          className={`text-xs text-right ${
            resetState.ok ? "text-emerald-700" : "text-red-700"
          }`}
        >
          {resetState.message}
        </div>
      ) : null}
    </div>
  );
}

export function UsersManager({
  users,
  currentUserId,
}: {
  users: Array<Profile & { attemptCount: number }>;
  currentUserId: string;
}) {
  const [createState, createAction, isCreating] = useActionState(
    createUserAction,
    emptyState
  );

  return (
    <div className="space-y-6">
      <section className="rounded border border-slate-300 bg-white p-5 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Create Candidate or Admin Account
          </h2>
          <p className="text-xs text-slate-600">
            Creates a pre-confirmed Supabase Auth user. Public sign-up is
            disabled.
          </p>
        </div>

        {createState.message ? (
          <div
            role="status"
            className={`rounded border px-3 py-2 text-xs ${
              createState.ok
                ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                : "border-red-300 bg-red-50 text-red-800"
            }`}
          >
            {createState.message}
          </div>
        ) : null}

        <form
          action={createAction}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
        >
          <div>
            <label
              htmlFor="create-email"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Email *
            </label>
            <input
              id="create-email"
              name="email"
              type="email"
              required
              placeholder="candidate@lab.example"
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0f2c59] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="create-name"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Full Name
            </label>
            <input
              id="create-name"
              name="full_name"
              type="text"
              placeholder="Candidate Name"
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0f2c59] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="create-password"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Password *
            </label>
            <input
              id="create-password"
              name="password"
              type="password"
              required
              minLength={6}
              placeholder="Min 6 characters"
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0f2c59] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="create-role"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Role
            </label>
            <select
              id="create-role"
              name="role"
              defaultValue="student"
              className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0f2c59] focus:outline-none"
            >
              <option value="student">Candidate (student)</option>
              <option value="admin">Administrator (admin)</option>
            </select>
          </div>

          <div>
            <button
              type="submit"
              disabled={isCreating}
              className="w-full rounded bg-[#0f2c59] px-4 py-2 text-sm font-semibold text-white hover:bg-[#163d7a] disabled:opacity-60 cursor-pointer"
            >
              {isCreating ? "Creating…" : "Create User"}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded border border-slate-300 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            Registered Users ({users.length})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
              <tr>
                <th className="px-5 py-2.5 font-semibold">Email</th>
                <th className="px-5 py-2.5 font-semibold">Full Name</th>
                <th className="px-5 py-2.5 font-semibold">Role</th>
                <th className="px-5 py-2.5 font-semibold text-right">
                  Attempts
                </th>
                <th className="px-5 py-2.5 font-semibold text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {users.map((u) => (
                <tr key={u.id} className="align-top hover:bg-slate-50/70">
                  <td className="px-5 py-3 font-medium text-slate-900">
                    {u.email ?? "—"}
                    {u.id === currentUserId ? (
                      <span className="ml-2 rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold text-blue-800">
                        You
                      </span>
                    ) : null}
                  </td>
                  <td className="px-5 py-3 text-slate-700">
                    {u.full_name || "—"}
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className={`inline-flex rounded px-2 py-0.5 text-xs font-semibold ${
                        u.role === "admin"
                          ? "bg-purple-100 text-purple-800"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right font-mono text-slate-800">
                    {u.attemptCount}
                  </td>
                  <td className="px-5 py-3">
                    <UserRowActions
                      user={u}
                      isSelf={u.id === currentUserId}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
