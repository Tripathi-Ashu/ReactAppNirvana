export default function Stepper({ steps, current }) {
  return (
    <ol className="mb-6 flex">
      {steps.map((step, i) => (
        <li key={step} className="relative flex-1 text-center text-[13px]">
          <span className={i === current ? "text-[#2f63e8]" : ""}>{step}</span>
          {i > 0 && <span className="absolute right-1/2 top-[29px] h-[2px] w-full bg-[#111827]" />}
          <span className={`relative z-10 mx-auto mt-2 block h-3 w-3 rounded-full border-2 ${
            i <= current ? "border-[#2f63e8] bg-[#2f63e8]" : "border-[#111827] bg-white"
          }`} />
        </li>
      ))}
    </ol>
  );
}
