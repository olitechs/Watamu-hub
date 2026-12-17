"use client";

import { useActionState } from "react";

import { updateCatch, type AdminActionResult } from "@/app/admin/actions";
import {
  AdminCheckbox,
  AdminField,
  AdminFormActions,
  fieldClass,
} from "@/components/admin/form-ui";
import type { AdminCatchListing } from "@/lib/admin/data";
import { formatDateTime } from "@/lib/admin/format";

export function CatchEditForm({ listing }: { listing: AdminCatchListing }) {
  const [state, formAction, pending] = useActionState<
    AdminActionResult | null,
    FormData
  >(updateCatch, null);
  const values = state?.values;
  const val = (key: string, fallback: string) =>
    values && key in values ? values[key] : fallback;
  const err = (key: string) => state?.errors?.[key]?.[0];
  const renewChecked =
    values && "renewFor24h" in values ? values.renewFor24h === "on" : false;

  return (
    <form
      action={formAction}
      noValidate
      className="rounded-2xl border border-night/8 bg-white p-5 shadow-[0_4px_20px_rgb(11_42_60/0.04)] sm:p-8"
    >
      <input type="hidden" name="id" value={listing.id} />

      {state && !state.ok && state.message && (
        <p
          role="alert"
          className="mb-5 rounded-xl border border-coral/25 bg-coral/5 px-4 py-3 text-sm text-coral"
        >
          {state.message}
        </p>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <AdminField id="sellerName" label="Seller name" required error={err("sellerName")}>
          <input
            id="sellerName"
            name="sellerName"
            type="text"
            required
            defaultValue={val("sellerName", listing.sellerName)}
            aria-invalid={Boolean(err("sellerName"))}
            aria-describedby={err("sellerName") ? "sellerName-error" : undefined}
            className={fieldClass(Boolean(err("sellerName")))}
          />
        </AdminField>

        <AdminField
          id="phone"
          label="WhatsApp phone"
          required
          error={err("phone")}
          hint="Saved as +254 format. Never shown publicly; used for the wa.me link."
        >
          <input
            id="phone"
            name="phone"
            type="tel"
            inputMode="tel"
            required
            defaultValue={val("phone", listing.phone)}
            aria-invalid={Boolean(err("phone"))}
            aria-describedby={err("phone") ? "phone-error" : "phone-hint"}
            className={fieldClass(Boolean(err("phone")))}
          />
        </AdminField>

        <AdminField id="species" label="Species" required error={err("species")}>
          <input
            id="species"
            name="species"
            type="text"
            required
            defaultValue={val("species", listing.species)}
            aria-invalid={Boolean(err("species"))}
            aria-describedby={err("species") ? "species-error" : undefined}
            className={fieldClass(Boolean(err("species")))}
          />
        </AdminField>

        <AdminField id="landingSite" label="Landing site" required error={err("landingSite")}>
          <input
            id="landingSite"
            name="landingSite"
            type="text"
            required
            defaultValue={val("landingSite", listing.landingSite)}
            aria-invalid={Boolean(err("landingSite"))}
            aria-describedby={err("landingSite") ? "landingSite-error" : undefined}
            className={fieldClass(Boolean(err("landingSite")))}
          />
        </AdminField>

        <AdminField id="pricePerKg" label="Price per kg (KES)" required error={err("pricePerKg")}>
          <input
            id="pricePerKg"
            name="pricePerKg"
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            required
            defaultValue={val("pricePerKg", String(listing.pricePerKg))}
            aria-invalid={Boolean(err("pricePerKg"))}
            aria-describedby={err("pricePerKg") ? "pricePerKg-error" : undefined}
            className={fieldClass(Boolean(err("pricePerKg")))}
          />
        </AdminField>

        <AdminField
          id="quantityKg"
          label="Quantity (kg)"
          required
          error={err("quantityKg")}
          hint="Decimals up to 2 places, e.g. 2.5"
        >
          <input
            id="quantityKg"
            name="quantityKg"
            type="number"
            inputMode="decimal"
            min={0.01}
            step={0.01}
            required
            defaultValue={val("quantityKg", String(listing.quantityKg))}
            aria-invalid={Boolean(err("quantityKg"))}
            aria-describedby={err("quantityKg") ? "quantityKg-error" : "quantityKg-hint"}
            className={fieldClass(Boolean(err("quantityKg")))}
          />
        </AdminField>

        <AdminField id="status" label="Status" required error={err("status")}>
          <select
            id="status"
            name="status"
            defaultValue={val("status", listing.status)}
            aria-invalid={Boolean(err("status"))}
            aria-describedby={err("status") ? "status-error" : undefined}
            className={fieldClass(Boolean(err("status")))}
          >
            <option value="approved">Approved (live until expiry)</option>
            <option value="pending">Pending (hidden)</option>
            <option value="rejected">Rejected (hidden)</option>
          </select>
        </AdminField>

        <div className="flex flex-col justify-end gap-2">
          <AdminCheckbox
            id="renewFor24h"
            label="Renew for 24 hours"
            defaultChecked={renewChecked}
            hint={`Currently expires ${formatDateTime(listing.expiresAt)}${
              listing.expired ? " (expired)" : ""
            }.`}
          />
        </div>
      </div>

      <div className="mt-6">
        <AdminFormActions
          pending={pending}
          submitLabel="Save changes"
          cancelHref="/admin/catch"
        />
      </div>
    </form>
  );
}
