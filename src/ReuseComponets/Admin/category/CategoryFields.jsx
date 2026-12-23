/* eslint-disable react/prop-types */
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import FormField from "@/ReuseComponets/Admin/common/FormField";
import { CATEGORY_DESCRIPTION_MAX } from "./categorySchema";

// Name and description fields for the add dialog and the edit page.
// `formik` is a useFormik() instance; `idPrefix` keeps ids unique per form.
export default function CategoryFields({ formik, idPrefix = "category" }) {
  const errorFor = (field) =>
    formik.touched[field] || formik.submitCount > 0
      ? formik.errors[field]
      : undefined;

  return (
    <div className="space-y-4">
      <FormField
        id={`${idPrefix}-name`}
        label="Name"
        required
        error={errorFor("name")}
      >
        <Input
          name="name"
          value={formik.values.name}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          placeholder="e.g. T-Shirts"
          autoComplete="off"
        />
      </FormField>
      <div className="space-y-1">
        <FormField
          id={`${idPrefix}-description`}
          label="Description"
          required
          error={errorFor("description")}
        >
          <Textarea
            name="description"
            value={formik.values.description}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            placeholder="What kind of products belong in this category?"
            rows={4}
            maxLength={CATEGORY_DESCRIPTION_MAX}
          />
        </FormField>
        <p className="text-right text-xs text-muted-foreground" aria-live="polite">
          {formik.values.description.length}/{CATEGORY_DESCRIPTION_MAX}
        </p>
      </div>
    </div>
  );
}
