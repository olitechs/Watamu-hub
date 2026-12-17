"use client";

import { useActionState } from "react";

import { updateProperty, type AdminActionResult } from "@/app/admin/actions";
import {
  AdminCheckbox,
  AdminField,
  AdminFormActions,
  fieldClass,
} from "@/components/admin/form-ui";
import type { AdminProperty } from "@/lib/admin/data";

export interface AgentOption {
  id: string;
  name: string;
  isActive: boolean;
}

export function PropertyEditForm({
  property,
  agents,
}: {
  property: AdminProperty;
  agents: AgentOption[];
}) {
  const [state, formAction, pending] = useActionState<
    AdminActionResult | null,
    FormData
  >(updateProperty, null);
  const values = state?.values;
  const val = (key: string, fallback: string) =>
    values && key in values ? values[key] : fallback;
  const checked = (key: string, fallback: boolean) =>
    values && key in values ? values[key] === "on" : fallback;
  const err = (key: string) => state?.errors?.[key]?.[0];

  return (
    <form
      action={formAction}
      noValidate
      className="space-y-5 rounded-2xl border border-night/8 bg-white p-5 shadow-[0_4px_20px_rgb(11_42_60/0.04)] sm:p-8"
    >
      <input type="hidden" name="id" value={property.id} />

      {state && !state.ok && state.message && (
        <p
          role="alert"
          className="rounded-xl border border-coral/25 bg-coral/5 px-4 py-3 text-sm text-coral"
        >
          {state.message}
        </p>
      )}

      <fieldset className="space-y-5">
        <legend className="font-heading text-base font-semibold text-night">
          Listing details
        </legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <AdminField id="title" label="Title" required error={err("title")} className="sm:col-span-2">
            <input
              id="title"
              name="title"
              type="text"
              required
              defaultValue={val("title", property.title)}
              aria-invalid={Boolean(err("title"))}
              aria-describedby={err("title") ? "title-error" : undefined}
              className={fieldClass(Boolean(err("title")))}
            />
          </AdminField>

          <AdminField
            id="slug"
            label="Slug"
            required
            error={err("slug")}
            hint="Lowercase letters, numbers and hyphens only."
          >
            <input
              id="slug"
              name="slug"
              type="text"
              required
              defaultValue={val("slug", property.slug)}
              aria-invalid={Boolean(err("slug"))}
              aria-describedby={err("slug") ? "slug-error" : "slug-hint"}
              className={fieldClass(Boolean(err("slug")))}
            />
          </AdminField>

          <AdminField id="area" label="Area" required error={err("area")}>
            <input
              id="area"
              name="area"
              type="text"
              required
              defaultValue={val("area", property.area)}
              aria-invalid={Boolean(err("area"))}
              aria-describedby={err("area") ? "area-error" : undefined}
              className={fieldClass(Boolean(err("area")))}
            />
          </AdminField>

          <AdminField id="type" label="Property type" required error={err("type")}>
            <select
              id="type"
              name="type"
              defaultValue={val("type", property.type)}
              aria-invalid={Boolean(err("type"))}
              aria-describedby={err("type") ? "type-error" : undefined}
              className={fieldClass(Boolean(err("type")))}
            >
              <option value="villa">Villa</option>
              <option value="house">House</option>
              <option value="apartment">Apartment</option>
              <option value="land">Land</option>
            </select>
          </AdminField>

          <AdminField id="status" label="Listing status" required error={err("status")}>
            <select
              id="status"
              name="status"
              defaultValue={val("status", property.status)}
              aria-invalid={Boolean(err("status"))}
              aria-describedby={err("status") ? "status-error" : undefined}
              className={fieldClass(Boolean(err("status")))}
            >
              <option value="for-sale">For sale</option>
              <option value="for-rent">For rent</option>
              <option value="just-listed">Just listed</option>
            </select>
          </AdminField>

          <AdminField id="agentId" label="Listing agent" required error={err("agentId")}>
            <select
              id="agentId"
              name="agentId"
              required
              defaultValue={val("agentId", property.agentId)}
              aria-invalid={Boolean(err("agentId"))}
              aria-describedby={err("agentId") ? "agentId-error" : undefined}
              className={fieldClass(Boolean(err("agentId")))}
            >
              {agents.length === 0 && <option value="">No agents found</option>}
              {agents.map((agent) => (
                <option key={agent.id} value={agent.id}>
                  {agent.name}
                  {agent.isActive ? "" : " (inactive)"}
                </option>
              ))}
            </select>
          </AdminField>
        </div>
      </fieldset>

      <fieldset className="space-y-5 border-t border-night/8 pt-5">
        <legend className="font-heading text-base font-semibold text-night">
          Price &amp; size
        </legend>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <AdminField id="priceKes" label="Price (KES)" required error={err("priceKes")}>
            <input
              id="priceKes"
              name="priceKes"
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              required
              defaultValue={val("priceKes", String(property.priceKes))}
              aria-invalid={Boolean(err("priceKes"))}
              aria-describedby={err("priceKes") ? "priceKes-error" : undefined}
              className={fieldClass(Boolean(err("priceKes")))}
            />
          </AdminField>

          <AdminField id="sizeSqm" label="Size (sqm)" required error={err("sizeSqm")}>
            <input
              id="sizeSqm"
              name="sizeSqm"
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              required
              defaultValue={val("sizeSqm", String(property.sizeSqm))}
              aria-invalid={Boolean(err("sizeSqm"))}
              aria-describedby={err("sizeSqm") ? "sizeSqm-error" : undefined}
              className={fieldClass(Boolean(err("sizeSqm")))}
            />
          </AdminField>

          <AdminField id="beds" label="Bedrooms" error={err("beds")} hint="Optional">
            <input
              id="beds"
              name="beds"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              defaultValue={val("beds", property.beds === null ? "" : String(property.beds))}
              aria-invalid={Boolean(err("beds"))}
              aria-describedby={err("beds") ? "beds-error" : "beds-hint"}
              className={fieldClass(Boolean(err("beds")))}
            />
          </AdminField>

          <AdminField id="baths" label="Bathrooms" error={err("baths")} hint="Optional">
            <input
              id="baths"
              name="baths"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              defaultValue={val("baths", property.baths === null ? "" : String(property.baths))}
              aria-invalid={Boolean(err("baths"))}
              aria-describedby={err("baths") ? "baths-error" : "baths-hint"}
              className={fieldClass(Boolean(err("baths")))}
            />
          </AdminField>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <AdminCheckbox
            id="isMonthly"
            label="Rent per month"
            defaultChecked={checked("isMonthly", property.isMonthly)}
            hint="Price is a monthly rent."
          />
          <AdminCheckbox
            id="hasVirtualTour"
            label="Virtual tour available"
            defaultChecked={checked("hasVirtualTour", property.hasVirtualTour)}
          />
          <AdminCheckbox
            id="approved"
            label="Approved (visible publicly)"
            defaultChecked={checked("approved", property.approved)}
            hint="Unticked = pending review."
          />
        </div>
      </fieldset>

      <fieldset className="space-y-5 border-t border-night/8 pt-5">
        <legend className="font-heading text-base font-semibold text-night">
          Description &amp; features
        </legend>
        <AdminField
          id="features"
          label="Features"
          error={err("features")}
          hint="Comma-separated, e.g. Pool, Beach access, Solar backup"
        >
          <textarea
            id="features"
            name="features"
            rows={2}
            defaultValue={val("features", property.features.join(", "))}
            aria-invalid={Boolean(err("features"))}
            aria-describedby={err("features") ? "features-error" : "features-hint"}
            className={fieldClass(Boolean(err("features")))}
          />
        </AdminField>
        <AdminField id="description" label="Description" required error={err("description")}>
          <textarea
            id="description"
            name="description"
            rows={6}
            required
            defaultValue={val("description", property.description)}
            aria-invalid={Boolean(err("description"))}
            aria-describedby={err("description") ? "description-error" : undefined}
            className={fieldClass(Boolean(err("description")))}
          />
        </AdminField>
      </fieldset>

      <fieldset className="space-y-5 border-t border-night/8 pt-5">
        <legend className="font-heading text-base font-semibold text-night">
          Photo
        </legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <AdminField
            id="imageSrc"
            label="Image path or URL"
            required
            error={err("imageSrc")}
            hint="Local path such as /images/properties/… or an https URL."
            className="sm:col-span-2"
          >
            <input
              id="imageSrc"
              name="imageSrc"
              type="text"
              required
              defaultValue={val("imageSrc", property.imageSrc)}
              aria-invalid={Boolean(err("imageSrc"))}
              aria-describedby={err("imageSrc") ? "imageSrc-error" : "imageSrc-hint"}
              className={fieldClass(Boolean(err("imageSrc")))}
            />
          </AdminField>
          <AdminField
            id="imageAlt"
            label="Image alt text"
            required
            error={err("imageAlt")}
            className="sm:col-span-2"
          >
            <input
              id="imageAlt"
              name="imageAlt"
              type="text"
              required
              defaultValue={val("imageAlt", property.imageAlt)}
              aria-invalid={Boolean(err("imageAlt"))}
              aria-describedby={err("imageAlt") ? "imageAlt-error" : undefined}
              className={fieldClass(Boolean(err("imageAlt")))}
            />
          </AdminField>
          <AdminField id="imageWidth" label="Image width (px)" required error={err("imageWidth")}>
            <input
              id="imageWidth"
              name="imageWidth"
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              required
              defaultValue={val("imageWidth", String(property.imageWidth))}
              aria-invalid={Boolean(err("imageWidth"))}
              aria-describedby={err("imageWidth") ? "imageWidth-error" : undefined}
              className={fieldClass(Boolean(err("imageWidth")))}
            />
          </AdminField>
          <AdminField id="imageHeight" label="Image height (px)" required error={err("imageHeight")}>
            <input
              id="imageHeight"
              name="imageHeight"
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              required
              defaultValue={val("imageHeight", String(property.imageHeight))}
              aria-invalid={Boolean(err("imageHeight"))}
              aria-describedby={err("imageHeight") ? "imageHeight-error" : undefined}
              className={fieldClass(Boolean(err("imageHeight")))}
            />
          </AdminField>
        </div>
      </fieldset>

      <AdminFormActions
        pending={pending}
        submitLabel="Save changes"
        cancelHref="/admin/properties"
      />
    </form>
  );
}
