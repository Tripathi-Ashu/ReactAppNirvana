import { useField } from "formik";

export const inputClass =
  "w-full rounded-lg border border-gray-300 px-3 py-[7px] text-[14px] outline-none focus:border-[#2f63e8]";

export function Label({ children, required }) {
  return (
    <span className="mb-1 block text-[14px] font-medium">
      {children} {required && <span className="text-red-600">*</span>}
    </span>
  );
}

export function TextField({ label, required, suffix, multiline, ...props }) {
  const [field, meta] = useField(props.name);
  const Tag = multiline ? "textarea" : "input";

  return (
    <label className="block">
      <Label required={required}>{label}</Label>
      <span className="flex">
        <Tag {...field} {...props} className={`${inputClass} ${suffix ? "rounded-r-none" : ""}`} />
        {suffix && (
          <span className="flex items-center rounded-r-lg border border-l-0 border-gray-300 px-3 text-[14px] font-semibold text-gray-500">
            {suffix}
          </span>
        )}
      </span>
      {meta.touched && meta.error && <span className="mt-1 block text-[12px] text-red-600">{meta.error}</span>}
    </label>
  );
}

export function Switch({ label, required, off, on, checked, onChange }) {
  return (
    <div>
      <Label required={required}>{label}</Label>
      <div className="flex items-center gap-2 text-[14px]">
        <span className={checked ? "text-gray-500" : "font-semibold"}>{off}</span>
        <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
          className={`h-[18px] w-[32px] cursor-pointer rounded-full p-[2px] ${checked ? "bg-[#2f63e8]" : "bg-gray-300"}`}>
          <span className={`block h-[14px] w-[14px] rounded-full bg-white transition ${checked ? "translate-x-[14px]" : ""}`} />
        </button>
        <span className={checked ? "font-semibold" : "text-gray-500"}>{on}</span>
      </div>
    </div>
  );
}
