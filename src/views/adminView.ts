import { create } from 'zustand';

/** Si el administrador está viendo el panel de administración */
export const useAdminView = create<{ open: boolean; setOpen: (v: boolean) => void }>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}));
