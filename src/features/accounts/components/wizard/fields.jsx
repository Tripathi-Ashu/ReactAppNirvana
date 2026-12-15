import { useState } from "react";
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

export function WebsiteField() {
  const [field, meta, helpers] = useField("website");
  const domain = (field.value || "").replace(/^https?:\/\//i, "");
  return (
    <label className="block">
      <Label>Website</Label>
      <span className="flex">
        <span className="flex items-center rounded-l-lg border border-r-0 border-gray-300 bg-gray-50 px-3 text-[14px] font-semibold text-gray-500">https://</span>
        <input name={field.name} value={domain} onChange={(event) => helpers.setValue(event.target.value ? `https://${event.target.value}` : "")}
          onBlur={field.onBlur} placeholder="www.example.com" className={`${inputClass} rounded-l-none`} />
      </span>
      {meta.touched && meta.error && <span className="mt-1 block text-[12px] text-red-600">{meta.error}</span>}
    </label>
  );
}

export function SelectField({ name, label, required, options, placeholder = "Start typing or select", disabled = false }) {
  const [field, meta] = useField(name);
  return (
    <label className="block">
      <Label required={required}>{label}</Label>
      <span className="relative block">
        <select
          {...field}
          required={required}
          disabled={disabled}
          className={`${inputClass} appearance-none pr-10 ${disabled ? "cursor-not-allowed bg-gray-100 text-gray-500" : "bg-white text-gray-600"}`}
        >
          <option value="">{placeholder}</option>
          {options.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
        <svg aria-hidden="true" viewBox="0 0 20 20" className={`pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 ${disabled ? "text-gray-400" : "text-gray-500"}`} fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m5 7 5 5 5-5" /></svg>
      </span>
      {meta.touched && meta.error && <span className="mt-1 block text-[12px] text-red-600">{meta.error}</span>}
    </label>
  );
}

export function SearchSelect({ name, label, required, options, placeholder = "Start typing or select", allowCustom = false }) {
  const [field, meta, helpers] = useField(name);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const filtered = options.filter((option) => option.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="block">
      <Label required={required}>{label}</Label>
      <span className="relative block">
        <input
          name={name}
          value={open ? query : field.value || ""}
          onChange={(event) => { setQuery(event.target.value); setOpen(true); }}
          onKeyDown={(event) => {
            if (allowCustom && event.key === "Enter" && query.trim()) {
              event.preventDefault();
              helpers.setValue(query.trim());
              setQuery("");
              setOpen(false);
            }
          }}
          onFocus={() => { setQuery(""); setOpen(true); }}
          onBlur={() => { helpers.setTouched(true); window.setTimeout(() => setOpen(false), 120); }}
          placeholder={placeholder}
          autoComplete="off"
          className={`${inputClass} pr-10`}
          aria-expanded={open}
          role="combobox"
          aria-controls={`${name}-options`}
        />
        <svg aria-hidden="true" viewBox="0 0 20 20" className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m5 7 5 5 5-5" /></svg>
        {open && (
          <span id={`${name}-options`} role="listbox" className="absolute z-30 mt-1 block max-h-52 w-full overflow-auto rounded border border-gray-200 bg-white py-1 shadow-lg">
            {filtered.length ? filtered.map((option) => (
              <button key={option} type="button" role="option" aria-selected={field.value === option}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => { helpers.setValue(option); setQuery(""); setOpen(false); }}
                className="block w-full cursor-pointer px-3 py-2 text-left text-[14px] text-gray-700 hover:bg-[#eff6ff]">
                {option}
              </button>
            )) : <span className="block px-3 py-2 text-[14px] text-gray-500">No options found</span>}
          </span>
        )}
      </span>
      {meta.touched && meta.error && <span className="mt-1 block text-[12px] text-red-600">{meta.error}</span>}
    </div>
  );
}

export function MultiSelect({ name, label, required, options, placeholder = "Start typing" }) {
  const [field, meta, helpers] = useField(name);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const selected = Array.isArray(field.value) ? field.value : [];
  const filtered = options.filter((option) => !selected.includes(option) && option.toLowerCase().includes(query.toLowerCase()));
  const add = (option) => { helpers.setValue([...selected, option]); setQuery(""); setOpen(false); };

  return (
    <div className="block">
      <Label required={required}>{label}</Label>
      <span className="relative block">
        <span className="flex min-h-[42px] flex-wrap items-center gap-2 rounded-lg border border-gray-300 px-3 py-1 focus-within:border-[#2f63e8]">
          {selected.map((option) => (
            <span key={option} className="inline-flex items-center gap-1 rounded border border-gray-300 px-2 py-[3px] text-[13px] text-gray-700">
              {option}
              <button type="button" aria-label={`Remove ${option}`} onClick={() => helpers.setValue(selected.filter((item) => item !== option))} className="cursor-pointer text-gray-500">x</button>
            </span>
          ))}
          <input name={name} value={query} onChange={(event) => { setQuery(event.target.value); setOpen(true); }}
            onFocus={() => setOpen(true)} onBlur={() => { helpers.setTouched(true); window.setTimeout(() => setOpen(false), 120); }}
            placeholder={selected.length ? "" : placeholder} autoComplete="off" className="min-w-[120px] flex-1 border-0 py-1 text-[14px] outline-none" />
          <button type="button" aria-label={`Add ${label}`} onMouseDown={(event) => event.preventDefault()} onClick={() => setOpen(!open)} className="cursor-pointer px-1 text-[20px] leading-none text-gray-400">+</button>
        </span>
        {open && (
          <span role="listbox" className="absolute z-30 mt-1 block max-h-52 w-full overflow-auto rounded border border-gray-200 bg-white py-1 shadow-lg">
            {filtered.length ? filtered.map((option) => (
              <button key={option} type="button" role="option" aria-selected="false" onMouseDown={(event) => event.preventDefault()} onClick={() => add(option)}
                className="block w-full cursor-pointer px-3 py-2 text-left text-[14px] text-gray-700 hover:bg-[#eff6ff]">{option}</button>
            )) : <span className="block px-3 py-2 text-[14px] text-gray-500">No options found</span>}
          </span>
        )}
      </span>
      {meta.touched && meta.error && <span className="mt-1 block text-[12px] text-red-600">{meta.error}</span>}
    </div>
  );
}

export const countryCodes = "AC AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CP CR CU CV CW CX CY CZ DE DG DJ DK DM DO DZ EA EC EE EG EH ER ES ET EU FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU IC ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TA TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM UN US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW".split(" ");
const phonePrefixes = Object.fromEntries("AC:247 AD:376 AE:971 AF:93 AG:1268 AI:1264 AL:355 AM:374 AO:244 AQ:672 AR:54 AS:1684 AT:43 AU:61 AW:297 AX:358 AZ:994 BA:387 BB:1246 BD:880 BE:32 BF:226 BG:359 BH:973 BI:257 BJ:229 BM:1441 BN:673 BO:591 BQ:599 BR:55 BS:1242 BT:975 BW:267 BY:375 BZ:501 CA:1 CC:61 CD:243 CF:236 CG:242 CH:41 CI:225 CK:682 CL:56 CM:237 CN:86 CO:57 CR:506 CU:53 CV:238 CW:599 CX:61 CY:357 CZ:420 DE:49 DG:246 DJ:253 DK:45 DM:1767 DO:1809 DZ:213 EC:593 EE:372 EG:20 ER:291 ES:34 ET:251 FI:358 FJ:679 FK:500 FM:691 FO:298 FR:33 GA:241 GB:44 GD:1473 GE:995 GF:594 GG:44 GH:233 GI:350 GL:299 GM:220 GN:224 GP:590 GQ:240 GR:30 GT:502 GU:1671 GW:245 GY:592 HK:852 HN:504 HR:385 HT:509 HU:36 ID:62 IE:353 IL:972 IM:44 IN:91 IO:246 IQ:964 IR:98 IS:354 IT:39 JE:44 JM:1876 JO:962 JP:81 KE:254 KG:996 KH:855 KI:686 KM:269 KN:1869 KP:850 KR:82 KW:965 KY:1345 KZ:7 LA:856 LB:961 LC:1758 LI:423 LK:94 LR:231 LS:266 LT:370 LU:352 LV:371 LY:218 MA:212 MC:377 MD:373 ME:382 MF:590 MG:261 MH:692 MK:389 ML:223 MM:95 MN:976 MO:853 MP:1670 MQ:596 MR:222 MS:1664 MT:356 MU:230 MV:960 MW:265 MX:52 MY:60 MZ:258 NA:264 NC:687 NE:227 NF:672 NG:234 NI:505 NL:31 NO:47 NP:977 NR:674 NU:683 NZ:64 OM:968 PA:507 PE:51 PF:689 PG:675 PH:63 PK:92 PL:48 PM:508 PN:64 PR:1787 PS:970 PT:351 PW:680 PY:595 QA:974 RE:262 RO:40 RS:381 RU:7 RW:250 SA:966 SB:677 SC:248 SD:249 SE:46 SG:65 SH:290 SI:386 SJ:47 SK:421 SL:232 SM:378 SN:221 SO:252 SR:597 SS:211 ST:239 SV:503 SX:1721 SY:963 SZ:268 TC:1649 TD:235 TF:262 TG:228 TH:66 TJ:992 TK:690 TL:670 TM:993 TN:216 TO:676 TR:90 TT:1868 TV:688 TW:886 TZ:255 UA:380 UG:256 US:1 UY:598 UZ:998 VA:39 VC:1784 VE:58 VG:1284 VI:1340 VN:84 VU:678 WF:681 WS:685 YE:967 YT:262 ZA:27 ZM:260 ZW:263 XK:383".split(" ").map((entry) => {
  const [country, prefix] = entry.split(":");
  return [country, `+${prefix}`];
}));
const phoneCountries = countryCodes.map((code) => [code, phonePrefixes[code] ?? ""]);

export function PhoneFields() {
  const [country, , countryHelpers] = useField("phoneCountry");
  const [prefixField, , prefixHelpers] = useField("phonePrefix");
  const [phone, , phoneHelpers] = useField("pocPhone");
  const [, , extensionHelpers] = useField("phoneExtension");
  const activeCountry = phoneCountries.find(([code]) => code === country.value) ?? phoneCountries[0];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <label className="block">
        <Label>Office Number</Label>
        <span className="flex overflow-hidden rounded-lg border border-gray-300 focus-within:border-[#2f63e8]">
          <select aria-label="Phone country" value={activeCountry[0]} onChange={(event) => { const choice = phoneCountries.find(([code]) => code === event.target.value); countryHelpers.setValue(choice[0]); prefixHelpers.setValue(choice[1]); }} className="w-[64px] shrink-0 border-r border-gray-300 bg-white px-2 text-[14px] text-gray-600 outline-none">
            {phoneCountries.map(([code]) => <option key={code} value={code}>{code}</option>)}
          </select>
          <span aria-label="Phone dialing prefix" className="flex w-[48px] shrink-0 items-center justify-center text-[14px] font-semibold">{prefixField.value || activeCountry[1]}</span>
        <input name="pocPhone" type="tel" autoComplete="tel-national" inputMode="tel" value={phone.value || ""} onChange={(event) => phoneHelpers.setValue(event.target.value)} placeholder="(000) 000-0000" className="min-w-0 flex-1 border-0 px-3 py-[7px] text-[14px] outline-none focus:ring-0" />
        </span>
      </label>
      <TextField name="phoneExtension" label="Extension" placeholder="Enter Extension" autoComplete="off" />
    </div>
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
