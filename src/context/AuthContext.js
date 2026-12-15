import React, { createContext, useContext, useState, useEffect } from 'react';
import axiosInstance, { invalidateApiCache } from '../api/axiosInstance';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [token, setToken] = useState(null);
  const [siteLogo, setSiteLogo] = useState(() => localStorage.getItem('site_logo') || '');
  const [loading, setLoading] = useState(true);

  const updateSiteLogo = (url) => {
    const clean = url || '';
    setSiteLogo(clean);
    if (clean) {
      localStorage.setItem('site_logo', clean);
    } else {
      localStorage.removeItem('site_logo');
    }
  };

  useEffect(() => {
    const savedToken = localStorage.getItem('access_token');
    const savedUser = localStorage.getItem('user_info');

    axiosInstance
      .get('/auth/branding/')
      .then((res) => {
        if (res?.data && 'site_logo' in res.data) {
          updateSiteLogo(res.data.site_logo || '');
        }
      })
      .catch(() => {});

    if (savedToken && savedUser) {
      try {
        const parsedUser = JSON.parse(savedUser);
        setUser(parsedUser);
        setRole(parsedUser.role);
        setToken(savedToken);
        if (parsedUser.site_logo !== undefined) {
          updateSiteLogo(parsedUser.site_logo || '');
        }

        // Silently sync latest profile/school/site branding on session restore
        axiosInstance
          .get('/auth/me/')
          .then((res) => {
            if (res?.data && res.data.id) {
              const merged = { ...parsedUser, ...res.data };
              localStorage.setItem('user_info', JSON.stringify(merged));
              setUser(merged);
              if (merged.role) setRole(merged.role);
              if (res.data.site_logo !== undefined) {
                updateSiteLogo(res.data.site_logo || '');
              }
            }
          })
          .catch(() => {});
      } catch (e) {
        console.error('Failed to parse cached user:', e);
        localStorage.clear();
      }
    }
    setLoading(false);
  }, []);

  const login = async (username, password) => {
    try {
      const response = await axiosInstance.post('/auth/login/', { username, password });
      const { access, refresh, user: userData } = response.data;

      invalidateApiCache();
      localStorage.setItem('access_token', access);
      localStorage.setItem('refresh_token', refresh);
      localStorage.setItem('user_info', JSON.stringify(userData));

      setUser(userData);
      setRole(userData.role);
      setToken(access);
      if (userData?.site_logo !== undefined) {
        updateSiteLogo(userData.site_logo || '');
      }

      return { success: true, user: userData };
    } catch (error) {
      let errorMsg = 'Invalid credentials. Please verify username and password.';
      if (error.response?.data) {
        const d = error.response.data;
        if (typeof d.detail === 'string') {
          errorMsg = d.detail;
        } else if (typeof d.message === 'string') {
          errorMsg = d.message;
        } else if (d.non_field_errors && Array.isArray(d.non_field_errors)) {
          errorMsg = d.non_field_errors.join(' ');
        } else if (typeof d === 'object') {
          const firstKey = Object.keys(d)[0];
          if (firstKey && Array.isArray(d[firstKey])) {
            errorMsg = `${firstKey}: ${d[firstKey][0]}`;
          }
        }
      } else if (error.message) {
        errorMsg = `Connection error: ${error.message}. Ensure backend is running.`;
      }
      return { success: false, error: errorMsg };
    }
  };

  const logout = () => {
    invalidateApiCache();
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user_info');
    setUser(null);
    setRole(null);
    setToken(null);
  };

  const updateUser = (newUserData) => {
    const updated = { ...user, ...newUserData };
    localStorage.setItem('user_info', JSON.stringify(updated));
    setUser(updated);
    if (newUserData.role) setRole(newUserData.role);
    if (newUserData.site_logo !== undefined) {
      updateSiteLogo(newUserData.site_logo || '');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        token,
        siteLogo,
        isAuthenticated: !!token,
        loading,
        login,
        logout,
        updateUser,
        updateSiteLogo,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
