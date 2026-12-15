import React from 'react';
import { Route, Routes, Navigate } from 'react-router-dom';
import { AdminDashboard } from '../pages/admin/Dashboard';
import { SchoolsList } from '../pages/admin/SchoolsList';
import { SchoolDetails } from '../pages/admin/SchoolDetails';
import { SchoolStudents } from '../pages/admin/SchoolStudents';
import { SchoolTeachers } from '../pages/admin/SchoolTeachers';
import { SchoolTemplateSettings } from '../pages/common/SchoolTemplateSettings';
import { PaymentHistory } from '../pages/admin/PaymentHistory';
import { MyProfileSecurity } from '../pages/admin/MyProfileSecurity';

export const AdminRoutes = () => {
  return (
    <Routes>
      <Route path="dashboard" element={<AdminDashboard />} />
      <Route path="schools" element={<SchoolsList />} />
      <Route path="schools/:id" element={<SchoolDetails />} />
      <Route path="schools/:id/students" element={<SchoolStudents />} />
      <Route path="schools/:id/teachers" element={<SchoolTeachers />} />
      <Route path="schools/:id/template" element={<SchoolTemplateSettings key="student" targetType="student" />} />
      <Route path="schools/:id/teacher-template" element={<SchoolTemplateSettings key="teacher" targetType="teacher" />} />
      <Route path="payments" element={<PaymentHistory />} />
      <Route path="profile-security" element={<MyProfileSecurity />} />
      <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
    </Routes>
  );
};

export default AdminRoutes;
