export default function AccountTypeSwitch({ value, onChange }) {
  return (
    <div className="flex h-[38px] rounded-lg shadow-md">
      {["B2B", "B2C"].map((type) => (
        <button key={type} type="button" onClick={() => onChange(type)}
          className={`w-[63px] cursor-pointer border text-[16px] font-semibold first:rounded-l-lg last:rounded-r-lg ${
            value === type ? "border-[#1e3a8a] bg-[#d6e5fd] text-[#1e3a8a]" : "border-gray-300 bg-[#f5f5f5] text-gray-400"
          }`}>
          {type}
        </button>
      ))}
    </div>
  );
}
