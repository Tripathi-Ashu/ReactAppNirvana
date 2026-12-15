import { useEffect, useState } from "react";
import { useNavigate } from "react-router";

export default function AddUserFeedbackRequest() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    emailAddress: "",
    companyName: "",
    message: "",
    applicationStatus: "Pending",
    phoneNumber: "",
    externalReferenceCode: "",
    siteId: "",
    instanceId: "",
  });

  useEffect(() => {
    document.title = "Add User Feedback Request";
    return () => {
      document.title = "GovCon360";
    };
  }, []);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  const fieldClass = "mt-1 h-[32px] w-full rounded-[6px] border border-slate-300 px-[9px] text-[12px] text-slate-700 outline-none focus:border-[#3064e8]";
  const labelClass = "text-[10px] font-medium text-[#173f73]";

  return (
    <section className="min-h-[calc(100vh-184px)] bg-white px-5 py-[12px]">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          navigate("/administration/user-feedback-requests");
        }}
        className="mx-auto w-full max-w-[558px] rounded-[4px] border border-slate-200 bg-white px-[16px] pb-[18px] pt-[30px]"
      >
        <h1 className="border-b border-slate-400 pb-[7px] text-[10px] font-bold uppercase tracking-[0.02em] text-[#1f3554]">Details</h1>

        <div className="mt-[12px] grid grid-cols-1 gap-x-[34px] gap-y-[11px] sm:grid-cols-2">
          <label className={labelClass}>
            First Name
            <input name="firstName" value={form.firstName} onChange={updateField} className={fieldClass} />
          </label>
          <label className={labelClass}>
            Last Name
            <input name="lastName" value={form.lastName} onChange={updateField} className={fieldClass} />
          </label>
          <label className={labelClass}>
            Email Address
            <input name="emailAddress" type="email" value={form.emailAddress} onChange={updateField} className={fieldClass} />
          </label>
          <label className={labelClass}>
            Company Name
            <input name="companyName" value={form.companyName} onChange={updateField} className={fieldClass} />
          </label>
          <label className={`sm:col-span-2 ${labelClass}`}>
            Message
            <textarea
              name="message"
              value={form.message}
              onChange={updateField}
              maxLength={10000}
              className="mt-1 h-[108px] w-full resize-y rounded-[6px] border border-slate-300 px-[9px] py-2 text-[12px] text-slate-700 outline-none focus:border-[#3064e8]"
            />
          </label>
          <label className={labelClass}>
            Application Status <span className="text-red-500">*</span>
            <select
              name="applicationStatus"
              value={form.applicationStatus}
              onChange={updateField}
              className={`${fieldClass} bg-white`}
            >
              <option>Pending</option>
              <option>Approved</option>
              <option>Rejected</option>
            </select>
          </label>
          <label className={labelClass}>
            Phone Number
            <input name="phoneNumber" value={form.phoneNumber} onChange={updateField} className={fieldClass} />
          </label>
        </div>

        <h2 className="mt-[21px] border-b border-slate-400 pb-[7px] text-[10px] font-bold uppercase tracking-[0.02em] text-[#173f73]">Meta Data</h2>
        <div className="mt-[12px] grid grid-cols-1 gap-x-[34px] gap-y-[11px] sm:grid-cols-2">
          <label className={labelClass}>
            ID
            <input disabled className={`${fieldClass} bg-slate-100`} />
          </label>
          <label className={labelClass}>
            External Reference Code
            <input name="externalReferenceCode" value={form.externalReferenceCode} onChange={updateField} className={fieldClass} />
          </label>
          <label className={labelClass}>
            Site Id
            <input name="siteId" value={form.siteId} onChange={updateField} className={fieldClass} />
          </label>
          <label className={labelClass}>
            Instance Id
            <input name="instanceId" value={form.instanceId} onChange={updateField} className={fieldClass} />
          </label>
          <label className={labelClass}>
            Create Date
            <input type="date" disabled className={`${fieldClass} bg-slate-100`} />
          </label>
          <label className={labelClass}>
            Modified Date
            <input type="date" disabled className={`${fieldClass} bg-slate-100`} />
          </label>
        </div>

        <div className="mt-[54px] flex items-center gap-[6px]">
          <button type="submit" className="h-[41px] min-w-[70px] rounded-[6px] bg-[#2463eb] px-5 text-[12px] font-bold text-white hover:bg-[#1d4ed8]">
            Save
          </button>
          <button
            type="button"
            onClick={() => navigate("/administration/user-feedback-requests")}
            className="h-[41px] min-w-[70px] rounded-[6px] bg-[#e8f0ff] px-5 text-[12px] font-semibold text-[#2463eb] hover:bg-[#dbe7fb]"
          >
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}
