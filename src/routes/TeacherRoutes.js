import React from 'react';
import { Route, Routes, Navigate } from 'react-router-dom';
import { TeacherStudentsList } from '../pages/teacher/StudentsList';
import { AddStudent } from '../pages/teacher/AddStudent';

export const TeacherRoutes = () => {
  return (
    <Routes>
      <Route path="students" element={<TeacherStudentsList />} />
      <Route path="add-student" element={<AddStudent />} />
      <Route path="*" element={<Navigate to="/teacher/students" replace />} />
    </Routes>
  );
};

export default TeacherRoutes;
