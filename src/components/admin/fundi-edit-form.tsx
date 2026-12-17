"use client";

import { useActionState } from "react";

import { updateFundi, type AdminActionResult } from "@/app/admin/actions";
import {
  AdminField,
  AdminFormActions,
  fieldClass,
} from "@/components/admin/form-ui";
import type { AdminFundi } from "@/lib/admin/data";

export function FundiEditForm({ fundi }: { fundi: AdminFundi }) {
  const [state, formAction, pending] = useActionState<
    AdminActionResult | null,
    FormData
  >(updateFundi, null);
  const values = state?.values;
  const val = (key: string, fallback: string) =>
    values && key in values ? values[key] : fallback;
  const err = (key: string) => state?.errors?.[key]?.[0];

  return (
    <form
      action={formAction}
      noValidate
      className="rounded-2xl border border-night/8 bg-white p-5 shadow-[0_4px_20px_rgb(11_42_60/0.04)] sm:p-8"
    >
      <input type="hidden" name="id" value={fundi.id} />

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
            defaultValue={val("name", fundi.name)}
            aria-invalid={Boolean(err("name"))}
            aria-describedby={err("name") ? "name-error" : undefined}
            className={fieldClass(Boolean(err("name")))}
          />
        </AdminField>

        <AdminField id="trade" label="Trade" required error={err("trade")}>
          <input
            id="trade"
            name="trade"
            type="text"
            required
            defaultValue={val("trade", fundi.trade)}
            aria-invalid={Boolean(err("trade"))}
            aria-describedby={err("trade") ? "trade-error" : undefined}
            className={fieldClass(Boolean(err("trade")))}
          />
        </AdminField>

        <AdminField
          id="phone"
          label="Phone"
          required
          error={err("phone")}
          hint="Saved as +254 format. Used only for the WhatsApp button — never shown publicly."
        >
          <input
            id="phone"
            name="phone"
            type="tel"
            inputMode="tel"
            required
            defaultValue={val("phone", fundi.phone)}
            aria-invalid={Boolean(err("phone"))}
            aria-describedby={err("phone") ? "phone-error" : "phone-hint"}
            className={fieldClass(Boolean(err("phone")))}
          />
        </AdminField>

        <AdminField
          id="areas"
          label="Areas covered"
          required
          error={err("areas")}
          hint="Comma-separated, e.g. Watamu town, Turtle Bay"
        >
          <input
            id="areas"
            name="areas"
            type="text"
            required
            defaultValue={val("areas", fundi.areas.join(", "))}
            aria-invalid={Boolean(err("areas"))}
            aria-describedby={err("areas") ? "areas-error" : "areas-hint"}
            className={fieldClass(Boolean(err("areas")))}
          />
        </AdminField>

        <AdminField
          id="languages"
          label="Languages"
          error={err("languages")}
          hint="Comma-separated. Leave blank if unknown."
          className="sm:col-span-2"
        >
          <input
            id="languages"
            name="languages"
            type="text"
            defaultValue={val("languages", fundi.languages.join(", "))}
            aria-invalid={Boolean(err("languages"))}
            aria-describedby={err("languages") ? "languages-error" : "languages-hint"}
            className={fieldClass(Boolean(err("languages")))}
          />
        </AdminField>

        <AdminField
          id="bio"
          label="Bio"
          required
          error={err("bio")}
          className="sm:col-span-2"
        >
          <textarea
            id="bio"
            name="bio"
            rows={5}
            required
            defaultValue={val("bio", fundi.bio)}
            aria-invalid={Boolean(err("bio"))}
            aria-describedby={err("bio") ? "bio-error" : undefined}
            className={fieldClass(Boolean(err("bio")))}
          />
        </AdminField>
      </div>

      <div className="mt-6">
        <AdminFormActions
          pending={pending}
          submitLabel="Save changes"
          cancelHref="/admin/fundis"
        />
      </div>
    </form>
  );
}
