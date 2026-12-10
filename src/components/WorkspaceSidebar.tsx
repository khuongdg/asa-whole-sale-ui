import { useRef, useState } from 'react';
import { ChevronRight, CreditCard, Menu, Receipt, Truck, X } from 'lucide-react';
import asaLogo from '../assets/asa-logo.png?inline';

const modules = [
  { id: 'shipments', label: 'Chuyến xe', icon: Truck },
  { id: 'sales', label: 'Phiếu bán hàng', icon: Receipt },
  { id: 'payments', label: 'Thanh toán / Cọc', icon: CreditCard },
] as const;

export type WorkspaceModule = (typeof modules)[number]['id'];

interface WorkspaceSidebarProps {
  activeModule: WorkspaceModule;
  onSelectModule: (module: WorkspaceModule) => void;
}

export function WorkspaceSidebar({ activeModule, onSelectModule }: WorkspaceSidebarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  const closeMenu = () => {
    setMenuOpen(false);
    menuButton.current?.focus();
  };

  return (
    <aside
      className="sticky top-0 z-20 self-start border-b border-[#E2E8F0] bg-white lg:h-dvh lg:overflow-y-auto lg:border-r lg:border-b-0"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && menuOpen) closeMenu();
      }}
    >
      <div className="flex items-center justify-between px-4 py-2 lg:h-20 lg:justify-center lg:border-b lg:border-[#E2E8F0] lg:px-6">
        <div className="flex h-10 items-center overflow-hidden lg:h-12">
          <img src={asaLogo} alt="ASA" className="size-22 max-w-none lg:size-28" />
        </div>
        <button
          ref={menuButton}
          type="button"
          aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'}
          aria-controls="workspace-navigation"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
          className="grid size-11 cursor-pointer place-items-center rounded-lg text-[#475569] hover:bg-[#F1F5F9] focus-visible:outline-2 focus-visible:outline-[#2563EB] lg:hidden"
        >
          {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
        </button>
      </div>
      <nav
        id="workspace-navigation"
        aria-label="Điều hướng chính"
        className={`${menuOpen ? 'grid' : 'hidden'} gap-1 px-3 pb-3 lg:grid lg:py-4`}
      >
        {modules.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-current={activeModule === id ? 'page' : undefined}
            onClick={() => {
              onSelectModule(id);
              if (menuOpen) closeMenu();
            }}
            className="group flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 text-left text-[13px] font-medium text-[#475569] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] aria-[current=page]:bg-[#EFF6FF] aria-[current=page]:font-semibold aria-[current=page]:text-[#1B458E]"
          >
            <Icon size={18} className="shrink-0" aria-hidden="true" />
            <span className="flex-1">{label}</span>
            {activeModule === id && <ChevronRight size={15} className="shrink-0" aria-hidden="true" />}
          </button>
        ))}
      </nav>
    </aside>
  );
}
