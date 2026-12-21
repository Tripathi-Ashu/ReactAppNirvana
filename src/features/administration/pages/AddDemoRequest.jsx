import { useEffect, useState } from "react";
import { useNavigate } from "react-router";

export default function AddDemoRequest() {
  const navigate = useNavigate();
  const [metadataOpen, setMetadataOpen] = useState(true);
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    companyName: "",
    emailAddress: "",
    phoneNumber: "",
    jobTitle: "",
    demoDate: "",
    message: "",
    applicationStatus: "Pending",
  });

  useEffect(() => {
    document.title = "Add Demo Request";
    return () => {
      document.title = "GovCon360";
    };
  }, []);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    navigate("/administration/demo-requests");
  }

  const fieldClass = "mt-2 h-[42px] w-full rounded-[6px] border border-slate-300 px-3 text-[14px] text-slate-700 outline-none focus:border-[#3064e8]";
  const labelClass = "text-[12px] font-medium text-[#173f73]";

  return (
    <section className="min-h-[calc(100vh-184px)] bg-white px-5 py-[32px]">
      <form
        onSubmit={handleSubmit}
        className="mx-auto w-full max-w-[592px] rounded-[4px] border border-slate-200 bg-white px-[22px] pb-[22px] pt-[34px]"
      >
        <h1 className="mb-[22px] border-b border-slate-400 pb-[8px] text-[12px] font-bold uppercase tracking-[0.02em] text-[#173f73]">General</h1>

        <div className="grid grid-cols-1 gap-x-[18px] gap-y-[16px] sm:grid-cols-2">
          <label className={labelClass}>
            First Name
            <input name="firstName" value={form.firstName} onChange={updateField} className={fieldClass} />
          </label>
          <label className={labelClass}>
            Last Name
            <input name="lastName" value={form.lastName} onChange={updateField} className={fieldClass} />
          </label>
          <label className={labelClass}>
            Company Name
            <input name="companyName" value={form.companyName} onChange={updateField} className={fieldClass} />
          </label>
          <label className={labelClass}>
            Email Address
            <input name="emailAddress" type="email" value={form.emailAddress} onChange={updateField} className={fieldClass} />
          </label>
          <label className={labelClass}>
            Phone Number
            <input name="phoneNumber" type="tel" value={form.phoneNumber} onChange={updateField} className={fieldClass} />
          </label>
          <label className={labelClass}>
            Job Title
            <input name="jobTitle" value={form.jobTitle} onChange={updateField} className={fieldClass} />
          </label>
          <label className={`${labelClass} col-span-1 sm:col-span-2`}>
            <span className="mb-[-5px] block">Demo Date</span>
            <input
              name="demoDate"
              type="datetime-local"
              value={form.demoDate}
              onChange={updateField}
              className={`${fieldClass} max-w-[260px]`}
            />
          </label>
          <label className={`${labelClass} col-span-1 sm:col-span-2`}>
            Message
            <textarea
              name="message"
              value={form.message}
              onChange={updateField}
              maxLength={10000}
              className="mt-2 h-[74px] w-full resize-y rounded-[6px] border border-slate-300 px-3 py-2 text-[14px] text-slate-700 outline-none focus:border-[#3064e8]"
            />
            <span className="mt-1 block text-[10px] text-slate-400">{form.message.length}/10000 Characters</span>
          </label>
        </div>

        <h2 className="mt-[12px] border-b border-slate-400 pb-[8px] text-[12px] font-bold uppercase tracking-[0.02em] text-[#173f73]">Actions</h2>
        <label className={`mt-[14px] block ${labelClass}`}>
          Application Status <span className="text-red-500">*</span>
          <select
            name="applicationStatus"
            value={form.applicationStatus}
            onChange={updateField}
            className="mt-2 h-[42px] w-full rounded-[6px] border border-slate-300 px-3 text-[14px] text-slate-700 outline-none focus:border-[#3064e8]"
          >
            <option>Pending</option>
            <option>Approved</option>
            <option>Rejected</option>
          </select>
        </label>

        <button
          type="button"
          onClick={() => setMetadataOpen((open) => !open)}
          aria-expanded={metadataOpen}
          className="mt-[20px] flex h-[42px] w-full items-center justify-between border-b border-slate-400 text-[12px] font-bold uppercase tracking-[0.02em] text-[#173f73]"
        >
          Metadata
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className={`transition-transform ${metadataOpen ? "rotate-180" : ""}`}
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>

        {metadataOpen && (
          <div className="mt-[16px] grid grid-cols-1 gap-[14px] sm:grid-cols-2">
            <label className={labelClass}>
              ID
              <input disabled className={`${fieldClass} bg-slate-50`} />
            </label>
            <label className={labelClass}>
              Create Date
              <input type="datetime-local" className={fieldClass} />
            </label>
            <label className={labelClass}>
              Modified Date
              <input type="datetime-local" className={fieldClass} />
            </label>
          </div>
        )}

        <div className="mt-[26px] flex items-center gap-[12px]">
          <button type="submit" className="h-[44px] min-w-[78px] rounded-[7px] bg-[#2463eb] px-5 text-[14px] font-bold text-white hover:bg-[#1d4ed8]">
            Save
          </button>
          <button
            type="button"
            onClick={() => navigate("/administration/demo-requests")}
            className="h-[44px] min-w-[78px] rounded-[7px] bg-[#e8f0ff] px-5 text-[14px] font-semibold text-[#2463eb] hover:bg-[#dbe7fb]"
          >
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}
