import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import { saveAdministrationRequest } from "../requestStore";

const requestTypes = {
  affiliate: {
    title: "Affiliate Request",
    listPath: "/administration/affiliate-requests",
    details: [
      ["First Name", "firstName"],
      ["Last Name", "lastName"],
      ["Email Address", "email"],
      ["Company Name", "company"],
      ["Application Status", "status", "status"],
    ],
  },
  collaboration: {
    title: "Collaboration Request",
    listPath: "/administration/collaboration-requests",
    details: [
      ["First Name", "firstName"],
      ["Last Name", "lastName"],
      ["Email Address", "email"],
      ["Application Status", "status", "status"],
    ],
  },
  contact: {
    title: "Contact Request",
    listPath: "/administration/contact-requests",
    details: [
      ["First Name", "firstName"],
      ["Last Name", "lastName"],
      ["Email Address", "email"],
      ["Company Name", "company"],
      ["Application Status", "status", "status"],
    ],
  },
  demo: {
    title: "Demo Request",
    listPath: "/administration/demo-requests",
    details: [
      ["First Name", "firstName"],
      ["Last Name", "lastName"],
      ["Email Address", "email"],
      ["Demo Date", "demoDate"],
      ["Company Name", "company"],
      ["Application Status", "status", "status"],
    ],
  },
  "user-feedback": {
    title: "User Feedback Request",
    listPath: "/administration/user-feedback-requests",
    details: [
      ["First Name", "firstName"],
      ["Last Name", "lastName"],
      ["Email Address", "email"],
      ["Company Name", "company"],
      ["Message", "message", "textarea"],
      ["Application Status", "status", "status"],
      ["Phone Number", "phone"],
    ],
  },
};

const metadataFields = [
  ["ID", "id"],
  ["External Reference Code", "externalReferenceCode"],
  ["Site Id", "siteId"],
  ["Instance Id", "instanceId"],
  ["Create Date", "createDate"],
  ["Modified Date", "modifiedDate"],
];
const fieldClass = "mt-1 h-[32px] w-full rounded-[6px] border border-slate-300 px-[9px] text-[12px] text-slate-700 outline-none focus:border-[#3064e8]";
const labelClass = "text-[10px] font-medium text-[#173f73]";

function RequestField({ label, field, kind, value, onChange, disabled = false, className = "" }) {
  return (
    <label className={`${labelClass} ${className}`}>
      {label}
      {kind === "textarea" ? (
        <textarea
          name={field}
          value={value}
          onChange={onChange}
          className="mt-1 h-[108px] w-full resize-y rounded-[6px] border border-slate-300 px-[9px] py-2 text-[12px] text-slate-700 outline-none focus:border-[#3064e8]"
        />
      ) : kind === "status" ? (
        <select name={field} value={value} onChange={onChange} className={`${fieldClass} bg-white`}>
          <option>Pending</option>
          <option>Approved</option>
          <option>Rejected</option>
        </select>
      ) : (
        <input
          name={field}
          value={value}
          onChange={onChange}
          disabled={disabled}
          className={`${fieldClass} ${disabled ? "bg-slate-100" : ""}`}
        />
      )}
    </label>
  );
}

export default function ViewAdministrationRequest() {
  const { requestType } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const config = requestTypes[requestType];
  const request = state?.request;
  const [form, setForm] = useState(() => (request ? { ...request } : {}));

  useEffect(() => {
    document.title = config ? config.title : "Request Details";
    return () => {
      document.title = "GovCon360";
    };
  }, [config]);

  if (!config || !request) {
    return (
      <section className="min-h-[calc(100vh-184px)] bg-white px-5 py-10">
        <div role="alert" className="mx-auto max-w-[592px] rounded border border-slate-200 p-6 text-sm text-slate-600">
          Request details are not available. Open a request from its Administration list.
        </div>
      </section>
    );
  }

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    saveAdministrationRequest(requestType, form);
    navigate(config.listPath);
  }

  return (
    <section className="min-h-[calc(100vh-184px)] bg-white px-5 py-[12px]">
      <form
        onSubmit={handleSubmit}
        className="mx-auto w-full max-w-[592px] rounded-[4px] border border-slate-200 bg-white px-[16px] pb-[18px] pt-[30px]"
      >
        <h1 className="border-b border-slate-400 pb-[7px] text-[10px] font-bold uppercase tracking-[0.02em] text-[#1f3554]">Details</h1>

        <div className="mt-[12px] grid grid-cols-1 gap-x-[34px] gap-y-[11px] sm:grid-cols-2">
          {config.details.map(([label, field, kind]) => (
            <RequestField
              key={field}
              label={label}
              field={field}
              kind={kind}
              value={form[field] ?? ""}
              onChange={updateField}
              {...(kind === "textarea" ? { className: "sm:col-span-2" } : {})}
            />
          ))}
        </div>

        <h2 className="mt-[21px] border-b border-slate-400 pb-[7px] text-[10px] font-bold uppercase tracking-[0.02em] text-[#173f73]">Meta Data</h2>
        <div className="mt-[12px] grid grid-cols-1 gap-x-[34px] gap-y-[11px] sm:grid-cols-2">
          {metadataFields.filter(([, field]) => Object.prototype.hasOwnProperty.call(form, field)).map(([label, field]) => (
            <RequestField
              key={field}
              label={label}
              field={field}
              value={form[field] ?? ""}
              onChange={updateField}
              disabled={field === "id" || field === "createDate" || field === "modifiedDate"}
            />
          ))}
        </div>

        <div className="mt-[54px] flex items-center gap-[6px]">
          <button type="submit" className="h-[41px] min-w-[70px] rounded-[6px] bg-[#2463eb] px-5 text-[12px] font-bold text-white hover:bg-[#1d4ed8]">
            Save
          </button>
          <button
            type="button"
            onClick={() => navigate(config.listPath)}
            className="h-[41px] min-w-[70px] rounded-[6px] bg-[#e8f0ff] px-5 text-[12px] font-semibold text-[#2463eb] hover:bg-[#dbe7fb]"
          >
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}
