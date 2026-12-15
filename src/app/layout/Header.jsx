import NavTabs from "./NavTabs";
import UserMenu from "./UserMenu";
import Logo from "./Logo";
import NotificationBell from "./NotificationBell";

export default function Header() {
  return (
    <header className="bg-[#2f63e8] text-white">
      <div className="flex h-[76px] items-center justify-between pl-[26px] pr-[26px]">
        <Logo />
        <div className="flex items-center gap-[24px] pr-[2px]">
          <span className="text-[14px] font-semibold">GovCon 360 Internal</span>
          <NotificationBell />
          <UserMenu name="Portal Admin" />
        </div>
      </div>
      <NavTabs />
    </header>
  );
}
