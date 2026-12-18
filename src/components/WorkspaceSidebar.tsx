import { useRef, useState } from 'react';
import { ChevronRight, CreditCard, Globe, LogOut, Menu, Moon, Receipt, Settings, Sun, Truck, X } from 'lucide-react';
import { useLanguage } from '../i18n';
import type { ThemeMode, WasteEntryMode } from '../types';
import { useBodyScrollLock } from '../utils/useBodyScrollLock';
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
  themeMode: ThemeMode;
  onThemeModeChange: (mode: ThemeMode) => void;
  onLogout: () => void;
  onSelectModule: (module: WorkspaceModule) => void;
}

export function WorkspaceSidebar({ activeModule, onSelectModule, wasteEntryMode, onWasteEntryModeChange, themeMode, onThemeModeChange, onLogout }: WorkspaceSidebarProps) {
  const { language, setLanguage } = useLanguage();
  const [draftWasteEntryMode, setDraftWasteEntryMode] = useState(wasteEntryMode);
  const settingsDialog = useRef<HTMLDialogElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  useBodyScrollLock(menuOpen);

  const closeMenu = () => {
    setMenuOpen(false);
    menuButton.current?.focus();
  };

  return (
    <>
      {/* Mobile Top Bar */}
      <div className="z-20 flex shrink-0 items-center justify-between border-b border-[#E2E8F0] bg-white px-3 py-2 dark:border-[#26334D] dark:bg-[#131C2E] lg:hidden">
        <div className="flex items-center gap-2">
          <button
            ref={menuButton}
            type="button"
            aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'}
            aria-controls="workspace-navigation"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
            className="grid size-10 cursor-pointer place-items-center rounded-lg text-[#475569] hover:bg-[#F1F5F9] focus-visible:outline-2 focus-visible:outline-[#2563EB] dark:text-[#CBD5E1] dark:hover:bg-[#1B263B] dark:focus-visible:outline-[#60A5FA]"
          >
            <Menu size={20} aria-hidden="true" />
          </button>
          <div className="flex h-9 items-center overflow-hidden">
            <img src={asaLogo} alt="ASA" className="size-22 max-w-none dark:brightness-125 dark:contrast-110" />
          </div>
        </div>
      </div>

      {/* Mobile Backdrop */}
      {menuOpen && (
        <div
          aria-hidden="true"
          onClick={closeMenu}
          className="fixed inset-0 z-30 bg-[#0F172A]/40 backdrop-blur-[1px] dark:bg-black/65 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[236px] flex-col overflow-y-auto border-r border-[#E2E8F0] bg-white shadow-xl transition-transform duration-200 ease-out dark:border-[#26334D] dark:bg-[#131C2E] lg:sticky lg:top-0 lg:z-20 lg:h-dvh lg:w-auto lg:translate-x-0 lg:shadow-none ${
          menuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && menuOpen) closeMenu();
        }}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#E2E8F0] px-4 dark:border-[#26334D] lg:h-20 lg:justify-center lg:px-6">
          <div className="flex h-10 items-center overflow-hidden lg:h-12">
            <img src={asaLogo} alt="ASA" className="size-22 max-w-none dark:brightness-125 dark:contrast-110 lg:size-28" />
          </div>
          <button
            type="button"
            aria-label="Đóng menu"
            onClick={closeMenu}
            className="grid size-9 cursor-pointer place-items-center rounded-lg text-[#475569] hover:bg-[#F1F5F9] focus-visible:outline-2 focus-visible:outline-[#2563EB] dark:text-[#CBD5E1] dark:hover:bg-[#1B263B] dark:focus-visible:outline-[#60A5FA] lg:hidden"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <nav
          id="workspace-navigation"
          aria-label="Điều hướng chính"
          className="grid gap-1 px-3 py-3 lg:py-4"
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
              className="group flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 text-left text-[13px] font-medium text-[#475569] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] aria-[current=page]:bg-[#EFF6FF] aria-[current=page]:font-semibold aria-[current=page]:text-[#1B458E] dark:text-[#CBD5E1] dark:hover:bg-[#1B263B] dark:hover:text-[#F1F5F9] dark:focus-visible:outline-[#60A5FA] dark:aria-[current=page]:bg-[#1E3A8A]/45 dark:aria-[current=page]:text-[#93C5FD]"
            >
              <Icon size={18} className="shrink-0" aria-hidden="true" />
              <span className="flex-1">{label}</span>
              {activeModule === id && <ChevronRight size={15} className="shrink-0" aria-hidden="true" />}
            </button>
          ))}
        </nav>
        <div className="mt-auto border-t border-[#E2E8F0] px-3 py-2 dark:border-[#26334D]">
          <button type="button" aria-haspopup="dialog" aria-controls="workspace-settings"
            onClick={() => {
              setDraftWasteEntryMode(wasteEntryMode);
              settingsDialog.current?.showModal();
              if (menuOpen) setMenuOpen(false);
            }}
            className="flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 text-left text-[13px] font-medium text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A] dark:text-[#CBD5E1] dark:hover:bg-[#1B263B] dark:hover:text-[#F1F5F9]">
            <Settings size={18} aria-hidden="true" />
            Cài đặt
          </button>
          <button type="button" onClick={onLogout}
            className="flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 text-left text-[13px] font-medium text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A] dark:text-[#CBD5E1] dark:hover:bg-[#1B263B] dark:hover:text-[#F1F5F9]">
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
        className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-sm overflow-y-auto rounded-xl border border-[#E2E8F0] bg-white text-[#0F172A] shadow-xl backdrop:bg-[#0F172A]/40 dark:border-[#26334D] dark:bg-[#131C2E] dark:text-[#F1F5F9] dark:backdrop:bg-black/65"
      >
        <div className="p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 id="workspace-settings-title" className="text-base font-semibold">Cài đặt</h2>
            <button
              type="button"
              aria-label="Đóng cài đặt"
              onClick={() => settingsDialog.current?.close()}
              className="grid size-9 cursor-pointer place-items-center rounded-lg text-[#475569] hover:bg-[#F1F5F9] dark:text-[#CBD5E1] dark:hover:bg-[#1B263B]"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <div className="space-y-3">
            <fieldset className="space-y-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-[13px] text-[#334155] dark:border-[#26334D] dark:bg-[#1B263B] dark:text-[#CBD5E1]">
              <legend className="px-1 font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Giao diện hiển thị</legend>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-pressed={themeMode === 'light'}
                  onClick={() => onThemeModeChange('light')}
                  className={`flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 text-[13px] font-medium transition-colors ${
                    themeMode === 'light'
                      ? 'border-[#357ABC] bg-[#EFF6FF] font-semibold text-[#1B458E] dark:border-[#60A5FA] dark:bg-[#1E3A8A]/45 dark:text-[#93C5FD]'
                      : 'border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F1F5F9] dark:border-[#334466] dark:bg-[#131C2E] dark:text-[#CBD5E1] dark:hover:bg-[#24324B]'
                  }`}
                >
                  <Sun size={15} aria-hidden="true" />
                  Sáng
                </button>
                <button
                  type="button"
                  aria-pressed={themeMode === 'dark'}
                  onClick={() => onThemeModeChange('dark')}
                  className={`flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 text-[13px] font-medium transition-colors ${
                    themeMode === 'dark'
                      ? 'border-[#357ABC] bg-[#EFF6FF] font-semibold text-[#1B458E] dark:border-[#60A5FA] dark:bg-[#1E3A8A]/45 dark:text-[#93C5FD]'
                      : 'border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F1F5F9] dark:border-[#334466] dark:bg-[#131C2E] dark:text-[#CBD5E1] dark:hover:bg-[#24324B]'
                  }`}
                >
                  <Moon size={15} aria-hidden="true" />
                  Tối
                </button>
              </div>
              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Áp dụng ngay cho toàn bộ giao diện.</p>
            </fieldset>

            <fieldset className="space-y-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-[13px] text-[#334155] dark:border-[#26334D] dark:bg-[#1B263B] dark:text-[#CBD5E1]">
              <legend className="px-1 font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Ngôn ngữ</legend>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-pressed={language === 'vi'}
                  onClick={() => setLanguage('vi')}
                  className={`flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 text-[13px] font-medium transition-colors ${
                    language === 'vi'
                      ? 'border-[#357ABC] bg-[#EFF6FF] font-semibold text-[#1B458E] dark:border-[#60A5FA] dark:bg-[#1E3A8A]/45 dark:text-[#93C5FD]'
                      : 'border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F1F5F9] dark:border-[#334466] dark:bg-[#131C2E] dark:text-[#CBD5E1] dark:hover:bg-[#24324B]'
                  }`}
                >
                  <Globe size={15} aria-hidden="true" />
                  Tiếng Việt
                </button>
                <button
                  type="button"
                  aria-pressed={language === 'en'}
                  onClick={() => setLanguage('en')}
                  className={`flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 text-[13px] font-medium transition-colors ${
                    language === 'en'
                      ? 'border-[#357ABC] bg-[#EFF6FF] font-semibold text-[#1B458E] dark:border-[#60A5FA] dark:bg-[#1E3A8A]/45 dark:text-[#93C5FD]'
                      : 'border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F1F5F9] dark:border-[#334466] dark:bg-[#131C2E] dark:text-[#CBD5E1] dark:hover:bg-[#24324B]'
                  }`}
                >
                  <Globe size={15} aria-hidden="true" />
                  English
                </button>
              </div>
              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Chuyển đổi ngôn ngữ hiển thị toàn hệ thống.</p>
            </fieldset>

            <fieldset className="space-y-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-[13px] text-[#334155] dark:border-[#26334D] dark:bg-[#1B263B] dark:text-[#CBD5E1]">
              <legend className="px-1 font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Cách nhập rác hủy</legend>
              <label className="flex cursor-pointer items-center gap-2">
                <input type="radio" name="waste-entry-mode" checked={draftWasteEntryMode === 'per-item'}
                  onChange={() => setDraftWasteEntryMode('per-item')} className="accent-[#357ABC] dark:accent-[#60A5FA]" />
                Theo từng sản phẩm
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input type="radio" name="waste-entry-mode" checked={draftWasteEntryMode === 'total'}
                  onChange={() => setDraftWasteEntryMode('total')} className="accent-[#357ABC] dark:accent-[#60A5FA]" />
                Tổng theo chuyến xe
              </label>
              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Áp dụng cho chuyến xe mới.</p>
            </fieldset>
          </div>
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
    </>
  );
}
