import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";

export default function Emails() {
  const navigate = useNavigate();
  const [ccOpen, setCcOpen] = useState(false);
  const [bccOpen, setBccOpen] = useState(false);
  const [recipient, setRecipient] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [cc, setCc] = useState("");
  const [bcc, setBcc] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const fileInputRef = useRef(null);

  useEffect(() => {
    document.title = "Compose Email";
    return () => {
      document.title = "GovCon360";
    };
  }, []);

  const fieldClass =
    "mt-2 h-[42px] w-full rounded-[6px] border border-slate-300 px-[14px] text-[13px] text-slate-700 outline-none placeholder:text-[#9db2c8] focus:border-[#3064e8]";

  function handleCancel() {
    setRecipient("");
    setCc("");
    setBcc("");
    setSubject("");
    setMessage("");
    setCcOpen(false);
    setBccOpen(false);
    setStatusMessage("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    navigate("/administration");
  }

  function handleSend() {
    if (!recipient.trim()) {
      setStatusMessage("Please enter at least one recipient.");
      return;
    }
    if (!subject.trim()) {
      setStatusMessage("Please enter a subject.");
      return;
    }
    if (!message.trim()) {
      setStatusMessage("Please enter a message.");
      return;
    }

    setStatusMessage("Email sent successfully.");
  }

  return (
    <section className="min-h-[calc(100vh-184px)] bg-[#eef0f3] px-5 py-[16px]">
      <div className="mx-auto w-full max-w-[1232px]">
        <h1 className="mb-[30px] text-[20px] font-bold text-[#173f73]">Compose Email</h1>

        <div className="mx-auto w-full max-w-[1180px] rounded-[7px] border border-slate-200 bg-white px-[48px] py-[36px]">
          <label className="block text-[12px] font-medium text-[#173f73]">
            From
            <input
              readOnly
              value="Portal Admin - portal.admin@thenirvanalab.com"
              className={`${fieldClass} text-[#64748b]`}
            />
          </label>

          <div className="mt-[12px]">
            <div className="flex items-center justify-between">
              <label className="text-[12px] font-medium text-[#173f73]" htmlFor="email-recipient">
                To
              </label>
              <div className="flex gap-2 text-[12px] font-semibold text-[#173f73]">
                <button type="button" onClick={() => setCcOpen((open) => !open)} className="underline">
                  CC
                </button>
                <button type="button" onClick={() => setBccOpen((open) => !open)} className="underline">
                  BCC
                </button>
              </div>
            </div>
            <input
              id="email-recipient"
              value={recipient}
              onChange={(event) => setRecipient(event.target.value)}
              placeholder="Enter recipient email addresses"
              className={fieldClass}
            />
          </div>

          {ccOpen && (
            <label className="mt-[12px] block text-[12px] font-medium text-[#173f73]">
              CC
              <input
                value={cc}
                onChange={(event) => setCc(event.target.value)}
                className={fieldClass}
                placeholder="Enter CC email addresses"
              />
            </label>
          )}

          {bccOpen && (
            <label className="mt-[12px] block text-[12px] font-medium text-[#173f73]">
              BCC
              <input
                value={bcc}
                onChange={(event) => setBcc(event.target.value)}
                className={fieldClass}
                placeholder="Enter BCC email addresses"
              />
            </label>
          )}

          <label className="mt-[12px] block text-[12px] font-medium text-[#173f73]">
            Subject
            <input
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              placeholder="Enter a subject"
              className={fieldClass}
            />
          </label>

          <div className="mt-[12px]">
            <label htmlFor="email-message" className="block text-[12px] font-medium text-[#173f73]">
              Message
            </label>
            <div className="mt-2 rounded-[6px] border border-slate-300">
              <div className="flex min-h-[38px] flex-wrap items-center gap-2 border-b border-slate-300 px-[12px] py-2 text-[#64748b] sm:h-[38px] sm:flex-nowrap sm:gap-[10px] sm:py-0">
                <button type="button" aria-label="Text color" className="flex items-center gap-1 text-[14px] font-bold">
                  A
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                    <path d="m12 16-6-6h12l-6 6Z" />
                  </svg>
                </button>
                <button type="button" aria-label="Highlight" className="text-[14px] font-bold">
                  <span className="border-b-4 border-[#ffd60a]">A</span>
                </button>
                <span className="h-[20px] w-px bg-slate-300" />
                <button type="button" className="font-bold">B</button>
                <button type="button" className="italic">I</button>
                <button type="button" className="underline">U</button>
                <button type="button" aria-label="Strikethrough" className="line-through">S</button>
                <span className="h-[20px] w-px bg-slate-300" />
                <button type="button" className="flex h-[28px] items-center gap-1 rounded border border-slate-300 px-2 text-[11px]">
                  Size
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
                    <path d="m12 16-6-6h12l-6 6Z" />
                  </svg>
                </button>
                <span className="h-[20px] w-px bg-slate-300" />
                <button type="button" aria-label="Align left" className="grid h-[22px] w-[20px] place-items-center">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M4 5h16v2H4zm0 4h12v2H4zm0 4h16v2H4zm0 4h12v2H4z" /></svg>
                </button>
                <button type="button" aria-label="Align center" className="grid h-[22px] w-[20px] place-items-center">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M4 5h16v2H4zm2 4h12v2H6zm-2 4h16v2H4zm2 4h12v2H6z" /></svg>
                </button>
                <button type="button" aria-label="Align right" className="grid h-[22px] w-[20px] place-items-center">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M4 5h16v2H4zm4 4h12v2H8zm-4 4h16v2H4zm4 4h12v2H8z" /></svg>
                </button>
                <button type="button" aria-label="Numbered list" className="grid h-[22px] w-[20px] place-items-center">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M5 5h2v3H5zm0 5h2v3H5zm0 5h2v3H5zm4-10h11v2H9zm0 5h11v2H9zm0 5h11v2H9z" /></svg>
                </button>
                <button type="button" aria-label="Bulleted list" className="grid h-[22px] w-[20px] place-items-center">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="6" r="1.5" /><circle cx="5" cy="12" r="1.5" /><circle cx="5" cy="18" r="1.5" /><path d="M9 5h11v2H9zm0 6h11v2H9zm0 6h11v2H9z" /></svg>
                </button>
              </div>
              <textarea
                id="email-message"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                className="h-[220px] w-full resize-y px-[14px] py-[12px] text-[13px] text-slate-700 outline-none"
              />
            </div>
          </div>

          <div className="mt-[18px] flex flex-wrap items-center gap-[12px]">
            <input ref={fileInputRef} type="file" multiple className="hidden" />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex h-[42px] items-center gap-2 rounded-[6px] border border-slate-300 px-[14px] text-[12px] font-semibold text-[#173f73] hover:bg-slate-50"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2463eb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m20.5 11.5-8.8 8.8a6 6 0 0 1-8.5-8.5l9.5-9.5a4 4 0 0 1 5.7 5.7l-9.5 9.5a2 2 0 0 1-2.8-2.8l8.8-8.8" />
              </svg>
              Attach
            </button>
            <span className="text-[12px] text-[#64748b]">0 of 20 files · 0 B of 20 MB</span>
          </div>
        </div>

        {statusMessage && (
          <p
            role="status"
            className={`mt-[12px] text-center text-[13px] ${
              statusMessage === "Email sent successfully." ? "text-green-600" : "text-red-600"
            }`}
          >
            {statusMessage}
          </p>
        )}

        <div className="mt-[24px] flex justify-center gap-[12px]">
          <button
            type="button"
            onClick={handleCancel}
            className="h-[42px] min-w-[82px] rounded-[6px] border border-slate-300 bg-white px-4 text-[12px] font-semibold text-[#173f73]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSend}
            className="h-[42px] min-w-[112px] rounded-[6px] bg-[#2463eb] px-4 text-[12px] font-semibold text-white hover:bg-[#1d4ed8]"
          >
            Send Email
          </button>
        </div>
      </div>
    </section>
  );
}
