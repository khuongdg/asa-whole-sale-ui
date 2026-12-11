import { useRef, useState } from 'react';
import { ChevronRight, CreditCard, LogOut, Menu, Receipt, Settings, Truck, X } from 'lucide-react';
import type { WasteEntryMode } from '../types';
import asaLogo from '../assets/asa-logo.png?inline';

const modules = [
  { id: 'shipments', label: 'Chuyến xe', icon: Truck },
  { id: 'sales', label: 'Phiếu bán hàng', icon: Receipt },
  { id: 'payments', label: 'Thanh toán / Cọc', icon: CreditCard },
] as const;

export type WorkspaceModule = (typeof modules)[number]['id'];

interface WorkspaceSidebarProps {
  activeModule: WorkspaceModule;
  wasteEntryMode: WasteEntryMode;
  onWasteEntryModeChange: (mode: WasteEntryMode) => void;
  onLogout: () => void;
  onSelectModule: (module: WorkspaceModule) => void;
}

export function WorkspaceSidebar({ activeModule, onSelectModule, wasteEntryMode, onWasteEntryModeChange, onLogout }: WorkspaceSidebarProps) {
  const [draftWasteEntryMode, setDraftWasteEntryMode] = useState(wasteEntryMode);
  const settingsDialog = useRef<HTMLDialogElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  const closeMenu = () => {
    setMenuOpen(false);
    menuButton.current?.focus();
  };

  return (
    <aside
      className="sticky top-0 z-20 self-start border-b border-[#E2E8F0] bg-white lg:flex lg:h-dvh lg:flex-col lg:overflow-y-auto lg:border-r lg:border-b-0"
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
      <div className={`${menuOpen ? 'block' : 'hidden'} border-t border-[#E2E8F0] px-3 py-2 lg:mt-auto lg:block`}>
        <button type="button" aria-haspopup="dialog" aria-controls="workspace-settings"
          onClick={() => {
            setDraftWasteEntryMode(wasteEntryMode);
            settingsDialog.current?.showModal();
          }}
          className="flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 text-left text-[13px] font-medium text-[#475569] hover:bg-[#F1F5F9]">
          <Settings size={18} aria-hidden="true" />
          Cài đặt
        </button>
        <button type="button" onClick={onLogout}
          className="flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 text-left text-[13px] font-medium text-[#475569] hover:bg-[#F1F5F9]">
          <LogOut size={18} aria-hidden="true" />
          Đăng xuất
        </button>
      </div>
      <dialog
        ref={settingsDialog}
        id="workspace-settings"
        aria-labelledby="workspace-settings-title"
        onKeyDown={(event) => {
          if (event.key === 'Escape') event.stopPropagation();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-sm overflow-y-auto rounded-xl border border-[#E2E8F0] bg-white text-[#0F172A] shadow-xl backdrop:bg-[#0F172A]/40"
      >
        <div className="p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 id="workspace-settings-title" className="text-base font-semibold">Cài đặt</h2>
            <button
              type="button"
              aria-label="Đóng cài đặt"
              onClick={() => settingsDialog.current?.close()}
              className="grid size-9 cursor-pointer place-items-center rounded-lg text-[#475569] hover:bg-[#F1F5F9]"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <fieldset className="space-y-2 rounded-lg bg-[#F8FAFC] px-3 py-2 text-[13px] text-[#334155]">
            <legend className="px-1 font-semibold">Cách nhập rác hủy</legend>
            <label className="flex cursor-pointer items-center gap-2">
              <input type="radio" name="waste-entry-mode" checked={draftWasteEntryMode === 'per-item'}
                onChange={() => setDraftWasteEntryMode('per-item')} className="accent-[#357ABC]" />
              Theo từng sản phẩm
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input type="radio" name="waste-entry-mode" checked={draftWasteEntryMode === 'total'}
                onChange={() => setDraftWasteEntryMode('total')} className="accent-[#357ABC]" />
              Tổng theo chuyến xe
            </label>
            <p className="text-[11px] text-[#64748B]">Áp dụng cho chuyến xe mới.</p>
          </fieldset>
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={() => {
                onWasteEntryModeChange(draftWasteEntryMode);
                settingsDialog.current?.close();
              }}
              className="min-h-9 cursor-pointer rounded-lg bg-[#357ABC] px-4 text-[13px] font-semibold text-white hover:bg-[#3274B8]"
            >
              Xác nhận
            </button>
          </div>
        </div>
      </dialog>
    </aside>
  );
}
