import NavTabs from "./NavTabs";
import UserMenu from "./UserMenu";
import Logo from "./Logo";
import NotificationBell from "./NotificationBell";

export default function Header() {
  return (
    <header className="bg-[#2f63e8] text-white">
      <div className="flex min-h-[64px] items-center justify-between gap-2 px-3 py-2 sm:h-[76px] sm:px-[26px] sm:py-0">
        <Logo />
        <div className="flex shrink-0 items-center gap-3 pr-0 sm:gap-[24px] sm:pr-[2px]">
          <span className="hidden text-[14px] font-semibold sm:inline">GovCon 360 Internal</span>
          <NotificationBell />
          <UserMenu name="Portal Admin" />
        </div>
      </div>
      <NavTabs />
    </header>
  );
}
