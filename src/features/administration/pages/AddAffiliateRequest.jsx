import { useEffect, useState } from "react";
import { useNavigate } from "react-router";

export default function AddAffiliateRequest() {
  const navigate = useNavigate();
  const [metadataOpen, setMetadataOpen] = useState(true);
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    companyName: "",
    emailAddress: "",
    applicationStatus: "Pending",
  });

  useEffect(() => {
    document.title = "Add Affiliate Request";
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
    navigate("/administration/affiliate-requests");
  }

  const fieldClass = "mt-2 h-[42px] w-full rounded-[7px] border border-slate-300 px-3 text-[14px] text-slate-700 outline-none focus:border-[#3064e8]";

  return (
    <section className="min-h-[calc(100vh-184px)] bg-white px-5 py-[32px]">
      <form
        onSubmit={handleSubmit}
        className="mx-auto w-full max-w-[592px] rounded-[4px] border border-slate-200 bg-white px-[22px] pb-[22px] pt-[34px]"
      >
        <h1 className="mb-[22px] text-[14px] font-bold uppercase tracking-[0.02em] text-[#1f3554]">General</h1>

        <div className="grid grid-cols-1 gap-x-[22px] gap-y-[18px] sm:grid-cols-2">
          <label className="text-[12px] font-medium text-[#173f73]">
            First Name
            <input name="firstName" value={form.firstName} onChange={updateField} className={fieldClass} />
          </label>
          <label className="text-[12px] font-medium text-[#173f73]">
            Last Name
            <input name="lastName" value={form.lastName} onChange={updateField} className={fieldClass} />
          </label>
          <label className="text-[12px] font-medium text-[#173f73]">
            Company Name
            <input name="companyName" value={form.companyName} onChange={updateField} className={fieldClass} />
          </label>
          <label className="text-[12px] font-medium text-[#173f73]">
            Email Address
            <input name="emailAddress" type="email" value={form.emailAddress} onChange={updateField} className={fieldClass} />
          </label>
        </div>

        <h2 className="mt-[28px] border-b border-slate-400 pb-[8px] text-[12px] font-bold uppercase tracking-[0.02em] text-[#173f73]">Actions</h2>
        <label className="mt-[16px] block text-[12px] font-medium text-[#173f73]">
          Application Status <span className="text-red-500">*</span>
          <select
            name="applicationStatus"
            value={form.applicationStatus}
            onChange={updateField}
            className="mt-2 h-[42px] w-full rounded-[7px] border border-slate-300 px-3 text-[14px] text-slate-700 outline-none focus:border-[#3064e8]"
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
          className="mt-[24px] flex h-[42px] w-full items-center justify-between border-b border-slate-400 text-[12px] font-bold uppercase tracking-[0.02em] text-[#173f73]"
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
          <div className="mt-[18px] grid grid-cols-1 gap-[20px] sm:grid-cols-2">
            <label className="text-[12px] font-medium text-[#173f73]">
              ID
              <input disabled className={`${fieldClass} bg-slate-50`} />
            </label>
            <label className="text-[12px] font-medium text-[#173f73]">
              Create Date
              <input type="datetime-local" className={fieldClass} />
            </label>
            <label className="text-[12px] font-medium text-[#173f73]">
              Modified Date
              <input type="datetime-local" className={fieldClass} />
            </label>
          </div>
        )}

        <div className="mt-[30px] flex items-center gap-[12px]">
          <button type="submit" className="h-[48px] min-w-[78px] rounded-[7px] bg-[#2463eb] px-5 text-[14px] font-bold text-white hover:bg-[#1d4ed8]">
            Save
          </button>
          <button
            type="button"
            onClick={() => navigate("/administration/affiliate-requests")}
            className="h-[48px] min-w-[78px] rounded-[7px] bg-[#e8f0ff] px-5 text-[14px] font-semibold text-[#2463eb] hover:bg-[#dbe7fb]"
          >
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}
