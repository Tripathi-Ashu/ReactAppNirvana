const base = {
  accountType: "B2B", active: true, enterprise: false, accountExecutive: "", customerSuccess: "",
  pocPhone: "", businessOverview: "", website: "", address: "", logoName: "",
};

export default [
  { ...base, id: 1, organizationName: "Asponte Technology Inc", subDomain: "asponte",
    pocFirstName: "Jeff", pocLastName: "Verkon", pocEmail: "jeff@example.com",
    uei: "HYPCPMX1HCR9", cageCode: "63FU2", primaryNaics: "541512(Computer Systems Design Services)" },
  { ...base, id: 2, organizationName: "Inonde LLC", subDomain: "inonde",
    pocFirstName: "Colin", pocLastName: "Simon", pocEmail: "colin@example.com",
    uei: "LWNTLGFN7YD1", cageCode: "8HKJ6", primaryNaics: "541511(Custom Computer Programming Services)" },
  { ...base, id: 3, organizationName: "Nirvana Lab Inc", subDomain: "nirvanalab",
    pocFirstName: "Shikar", pocLastName: "Gupta", pocEmail: "shikar@example.com",
    uei: "ABCDEFGHI", cageCode: "", primaryNaics: "" },
];
