export default function Stepper({ steps, current }) {
  return (
    <ol className="acc-stepper mb-4 flex w-full items-start">
      {steps.map((step, i) => (
        <li key={step} className="min-w-0 flex-1 text-center">
          {/* Label: 12px, single line */}
          <span
            className={`max-[639px]:sr-only sm:not-sr-only sm:block sm:whitespace-nowrap text-[12px] font-medium leading-5 transition-colors duration-300 ${
              i === current ? "text-[#0066ff]" : "text-[#111827]"
            }`}
          >
            {step}
          </span>

          {/* Dot wrapper: line and dot both live inside it, so the line always passes through the dot centre */}
          <div className="relative mt-2 flex h-[18px] items-center justify-center">
            {i > 0 && (
              <span
                aria-hidden="true"
                className={`absolute right-1/2 top-1/2 h-[3px] w-full -translate-y-1/2 transition-colors duration-300 ${
                  i <= current ? "bg-[#0066ff]" : "bg-[#111827]"
                }`}
              />
            )}
            <span
              aria-hidden="true"
              className={`relative z-10 block h-[18px] w-[18px] rounded-full border-[3px] transition-all duration-300 ${
                i <= current
                  ? `${i === current ? "acc-pulse scale-110 " : ""}border-[#0066ff] bg-[#0066ff]`
                  : "border-[#1f2937] bg-white"
              }`}
            />
          </div>
        </li>
      ))}
    </ol>
  );
}
