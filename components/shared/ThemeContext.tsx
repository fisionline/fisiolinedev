import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../../supabaseClient';

interface ClinicData {
  id: string;
  NomeInstituicao: string;
  CorPrimaria: string;
  CorSecundaria: string;
  LogoLight: string | null;
  LogoDark: string | null;
}

interface ThemeContextType {
  clinicData: ClinicData | null;
  refreshTheme: () => Promise<void>;
  isLoading: boolean;
  resetTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType>({
  clinicData: null,
  refreshTheme: async () => { },
  isLoading: true,
  resetTheme: () => { }
});

export const useTheme = () => useContext(ThemeContext);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [clinicData, setClinicData] = useState<ClinicData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshTheme = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      console.log('Fetching theme for user:', user.id);

      const { data, error } = await supabase.rpc('get_clinic_for_user', {
        target_user_id: user.id
      });

      if (error) {
        console.error('❌ Error fetching theme data:', error);
        return;
      }

      if (data) {
        console.log('🎨 Theme data loaded:', data.NomeInstituicao);
        setClinicData(data);
        applyTheme(data);
      }
    } catch (error) {
      console.error('Unexpected error in refreshTheme:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const applyTheme = (data: ClinicData) => {
    const root = document.documentElement;
    if (data.CorPrimaria) {
      root.style.setProperty('--primary-color', data.CorPrimaria);
      // Calculate darker hover color (reduce lightness by 15%)
      const hoverColor = adjustColor(data.CorPrimaria, -20);
      root.style.setProperty('--primary-hover', hoverColor);
      // Light variant for backgrounds
      root.style.setProperty('--primary-light', adjustColor(data.CorPrimaria, 80));
    }
    if (data.CorSecundaria) {
      root.style.setProperty('--secondary-color', data.CorSecundaria);
      // Calculate secondary hover
      const secondaryHover = adjustColor(data.CorSecundaria, -20);
      root.style.setProperty('--secondary-hover', secondaryHover);
    }
  };

  // Helper function to darken/lighten hex color
  const adjustColor = (hex: string, percent: number): string => {
    const num = parseInt(hex.replace('#', ''), 16);
    const amt = Math.round(2.55 * percent);
    const R = (num >> 16) + amt;
    const G = (num >> 8 & 0x00FF) + amt;
    const B = (num & 0x0000FF) + amt;
    return '#' + (
      0x1000000 +
      (R < 255 ? (R < 1 ? 0 : R) : 255) * 0x10000 +
      (G < 255 ? (G < 1 ? 0 : G) : 255) * 0x100 +
      (B < 255 ? (B < 1 ? 0 : B) : 255)
    ).toString(16).slice(1).toUpperCase();
  };

  const resetTheme = () => {
    const root = document.documentElement;
    root.style.removeProperty('--primary-color');
    root.style.removeProperty('--primary-hover');
    root.style.removeProperty('--primary-light');
    root.style.removeProperty('--secondary-color');
    root.style.removeProperty('--secondary-hover');
    setClinicData(null);
  };

  useEffect(() => {
    refreshTheme();
  }, []);

  return (
    <ThemeContext.Provider value={{ clinicData, refreshTheme, isLoading, resetTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};
