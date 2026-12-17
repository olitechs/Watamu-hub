"use client";

import { useActionState } from "react";

import { updateAgent, type AdminActionResult } from "@/app/admin/actions";
import {
  AdminCheckbox,
  AdminField,
  AdminFormActions,
  fieldClass,
} from "@/components/admin/form-ui";
import type { AdminAgent } from "@/lib/admin/data";

export function AgentEditForm({ agent }: { agent: AdminAgent }) {
  const [state, formAction, pending] = useActionState<
    AdminActionResult | null,
    FormData
  >(updateAgent, null);
  const values = state?.values;
  const val = (key: string, fallback: string) =>
    values && key in values ? values[key] : fallback;
  const isActiveChecked =
    values && "isActive" in values ? values.isActive === "on" : agent.isActive;
  const err = (key: string) => state?.errors?.[key]?.[0];

  return (
    <form
      action={formAction}
      noValidate
      className="rounded-2xl border border-night/8 bg-white p-5 shadow-[0_4px_20px_rgb(11_42_60/0.04)] sm:p-8"
    >
      <input type="hidden" name="id" value={agent.id} />

      {state && !state.ok && state.message && (
        <p
          role="alert"
          className="mb-5 rounded-xl border border-coral/25 bg-coral/5 px-4 py-3 text-sm text-coral"
        >
          {state.message}
        </p>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <AdminField id="name" label="Name" required error={err("name")}>
          <input
            id="name"
            name="name"
            type="text"
            required
            defaultValue={val("name", agent.name)}
            aria-invalid={Boolean(err("name"))}
            aria-describedby={err("name") ? "name-error" : undefined}
            className={fieldClass(Boolean(err("name")))}
          />
        </AdminField>

        <AdminField
          id="initials"
          label="Initials"
          required
          error={err("initials")}
          hint="Monogram shown in the avatar, e.g. AM"
        >
          <input
            id="initials"
            name="initials"
            type="text"
            required
            maxLength={4}
            defaultValue={val("initials", agent.initials)}
            aria-invalid={Boolean(err("initials"))}
            aria-describedby={err("initials") ? "initials-error" : "initials-hint"}
            className={fieldClass(Boolean(err("initials")))}
          />
        </AdminField>

        <AdminField id="role" label="Role" required error={err("role")}>
          <input
            id="role"
            name="role"
            type="text"
            required
            defaultValue={val("role", agent.role)}
            aria-invalid={Boolean(err("role"))}
            aria-describedby={err("role") ? "role-error" : undefined}
            className={fieldClass(Boolean(err("role")))}
          />
        </AdminField>

        <AdminField
          id="whatsappNumber"
          label="WhatsApp number"
          required
          error={err("whatsappNumber")}
          hint="Kenyan mobile number. Stored as digits only for wa.me links."
        >
          <input
            id="whatsappNumber"
            name="whatsappNumber"
            type="tel"
            inputMode="tel"
            required
            defaultValue={val("whatsappNumber", agent.whatsappNumber)}
            aria-invalid={Boolean(err("whatsappNumber"))}
            aria-describedby={
              err("whatsappNumber") ? "whatsappNumber-error" : "whatsappNumber-hint"
            }
            className={fieldClass(Boolean(err("whatsappNumber")))}
          />
        </AdminField>

        <AdminField
          id="areas"
          label="Areas covered"
          required
          error={err("areas")}
          hint="Comma-separated, e.g. Watamu Beach, Turtle Bay"
        >
          <input
            id="areas"
            name="areas"
            type="text"
            required
            defaultValue={val("areas", agent.areas.join(", "))}
            aria-invalid={Boolean(err("areas"))}
            aria-describedby={err("areas") ? "areas-error" : "areas-hint"}
            className={fieldClass(Boolean(err("areas")))}
          />
        </AdminField>

        <AdminField
          id="languages"
          label="Languages"
          error={err("languages")}
          hint="Comma-separated, e.g. English, Kiswahili"
        >
          <input
            id="languages"
            name="languages"
            type="text"
            defaultValue={val("languages", agent.languages.join(", "))}
            aria-invalid={Boolean(err("languages"))}
            aria-describedby={err("languages") ? "languages-error" : "languages-hint"}
            className={fieldClass(Boolean(err("languages")))}
          />
        </AdminField>

        <AdminField
          id="blurb"
          label="Short blurb"
          error={err("blurb")}
          className="sm:col-span-2"
        >
          <textarea
            id="blurb"
            name="blurb"
            rows={3}
            defaultValue={val("blurb", agent.blurb)}
            aria-invalid={Boolean(err("blurb"))}
            aria-describedby={err("blurb") ? "blurb-error" : undefined}
            className={fieldClass(Boolean(err("blurb")))}
          />
        </AdminField>

        <div className="sm:col-span-2">
          <AdminCheckbox
            id="isActive"
            label="Active"
            defaultChecked={isActiveChecked}
            hint="Inactive agents are hidden from the public /properties page."
          />
        </div>
      </div>

      <div className="mt-6">
        <AdminFormActions
          pending={pending}
          submitLabel="Save changes"
          cancelHref="/admin/agents"
        />
      </div>
    </form>
  );
}
