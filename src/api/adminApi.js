import axiosInstance from './axiosInstance';

const withFullList = (params = {}) => (params?.page ? params : { no_page: 'true', ...(params || {}) });

export const adminApi = {
  // Statistics
  getStats: () =>
    axiosInstance.get('/schools/stats/', {
      params: { tz_offset: -new Date().getTimezoneOffset() },
    }),

  // Schools CRUD
  getSchools: (params = {}) => axiosInstance.get('/schools/', { params: withFullList(params) }),
  getSchool: (id) => axiosInstance.get(`/schools/${id}/`),
  createSchool: (data) => axiosInstance.post('/schools/', data),
  updateSchool: (id, data) => axiosInstance.patch(`/schools/${id}/`, data),
  deleteSchool: (id) => axiosInstance.delete(`/schools/${id}/`),
  toggleSchoolStatus: (id) => axiosInstance.post(`/schools/${id}/toggle_status/`),
  bulkResetSchoolPasswords: (data) => axiosInstance.post('/schools/bulk_reset_password/', data),

  // School Students & Academics
  getSchoolStudents: (schoolId, params = {}) =>
    axiosInstance.get('/students/', { params: withFullList({ school_id: schoolId, ...params }) }),
  getStudentSummary: (schoolId) =>
    axiosInstance.get('/students/summary/', { params: { school_id: schoolId } }),
  createStudent: (data) => axiosInstance.post('/students/', data),
  updateStudent: (studentId, data) => axiosInstance.patch(`/students/${studentId}/`, data),
  deleteStudent: (studentId) => axiosInstance.delete(`/students/${studentId}/`),
  updateStudentCardStatus: (studentId, status) => axiosInstance.patch(`/students/${studentId}/`, { id_card_status: status }),
  bulkStatusUpdate: (payload) => axiosInstance.post('/students/bulk_status_update/', payload),
  bulkImportStudents: (data) => axiosInstance.post('/students/bulk_import/', data),
  bulkImportStudentPhotos: (formData) => axiosInstance.post('/students/bulk_photo_import/', formData),
  getSchoolClasses: (schoolId) =>
    axiosInstance.get('/academics/classes/', { params: { no_page: 'true', school_id: schoolId } }),
  getSchoolSections: (schoolId, classId) =>
    axiosInstance.get('/academics/sections/', { params: { no_page: 'true', school_id: schoolId, ...(classId ? { class_id: classId } : {}) } }),
  getSchoolSessions: (schoolId) =>
    axiosInstance.get('/academics/sessions/', { params: { no_page: 'true', school_id: schoolId } }),

  // School Faculty Teachers
  getSchoolTeachers: (schoolId, params = {}) =>
    axiosInstance.get('/teachers/', { params: withFullList({ school_id: schoolId, ...params }) }),
  getTeacherSummary: (schoolId) =>
    axiosInstance.get('/teachers/summary/', { params: { school_id: schoolId } }),
  createTeacher: (data) => axiosInstance.post('/teachers/', data),
  updateTeacher: (teacherId, data) => axiosInstance.patch(`/teachers/${teacherId}/`, data),
  deleteTeacher: (teacherId) => axiosInstance.delete(`/teachers/${teacherId}/`),
  updateTeacherCardStatus: (teacherId, status) =>
    axiosInstance.patch(`/teachers/${teacherId}/`, { id_card_status: status }),
  bulkTeacherStatusUpdate: (payload) => axiosInstance.post('/teachers/bulk_status_update/', payload),
  bulkImportTeachers: (data) => axiosInstance.post('/teachers/bulk_import/', data),
  bulkImportTeacherPhotos: (formData) => axiosInstance.post('/teachers/bulk_photo_import/', formData),

  // Payments & Receipts
  getPayments: (params = {}) => axiosInstance.get('/payments/', { params: withFullList(params) }),
  createPayment: (data) => axiosInstance.post('/payments/', data),
  updatePayment: (id, data) => axiosInstance.patch(`/payments/${id}/`, data),
  getPaymentSummary: () => axiosInstance.get('/payments/summary/'),

  // Profile & Security
  getProfile: () => axiosInstance.get('/auth/me/'),
  updateProfile: (data) => axiosInstance.patch('/auth/me/', data),
  getSiteBranding: () => axiosInstance.get('/auth/branding/'),
  updateSiteBranding: (data) => axiosInstance.patch('/auth/branding/', data),
  changePassword: (data) => axiosInstance.post('/auth/change-password/', data),
  resetPassword: (data) => axiosInstance.post('/auth/reset-password/', data),
};

export default adminApi;
