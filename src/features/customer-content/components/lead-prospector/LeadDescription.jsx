import { useId, useState } from "react";

export default function LeadDescription({
  description,
  className = "",
}) {
  const tooltipId = useId();
  const [showTooltip, setShowTooltip] = useState(false);

  const content = description || "No description available.";

  return (
    <div
      className="relative min-w-0"
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
      onFocus={() => setShowTooltip(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setShowTooltip(false);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && showTooltip) {
          event.stopPropagation();
          setShowTooltip(false);
        }
      }}
    >
      <p
        tabIndex={0}
        aria-describedby={showTooltip ? tooltipId : undefined}
        className={className}
      >
        {content}
      </p>

      {showTooltip && description && (
        <div className="absolute left-0 top-full z-50 w-[400px] max-w-[calc(100vw-64px)] pt-1">
          <div
            id={tooltipId}
            role="tooltip"
            tabIndex={0}
            className="max-h-[300px] overflow-y-auto overscroll-contain whitespace-pre-wrap break-words rounded-md bg-[#253040] p-3 text-sm font-normal leading-5 text-white shadow-xl"
          >
            {content}
          </div>
        </div>
      )}
    </div>
  );
}