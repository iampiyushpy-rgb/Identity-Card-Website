import axiosInstance from './axiosInstance';

export const adminApi = {
  // Statistics
  getStats: () => axiosInstance.get('/schools/stats/'),

  // Schools CRUD
  getSchools: (params) => axiosInstance.get('/schools/', { params }),
  getSchool: (id) => axiosInstance.get(`/schools/${id}/`),
  createSchool: (data) => axiosInstance.post('/schools/', data),
  updateSchool: (id, data) => axiosInstance.patch(`/schools/${id}/`, data),
  deleteSchool: (id) => axiosInstance.delete(`/schools/${id}/`),
  toggleSchoolStatus: (id) => axiosInstance.post(`/schools/${id}/toggle_status/`),

  // School Students & Academics
  getSchoolStudents: (schoolId, params) => axiosInstance.get('/students/', { params: { no_page: 'true', school_id: schoolId, ...params } }),
  bulkImportStudents: (data) => axiosInstance.post('/students/bulk_import/', data),
  bulkImportStudentPhotos: (formData) => axiosInstance.post('/students/bulk_photo_import/', formData),
  getSchoolClasses: (schoolId) => axiosInstance.get('/academics/classes/', { params: { school_id: schoolId } }),
  getSchoolSections: (schoolId, classId) => axiosInstance.get('/academics/sections/', { params: { school_id: schoolId, class_id: classId } }),
  getSchoolSessions: (schoolId) => axiosInstance.get('/academics/sessions/', { params: { school_id: schoolId } }),
  updateStudent: (studentId, data) => axiosInstance.patch(`/students/${studentId}/`, data),
  updateStudentCardStatus: (studentId, status) => axiosInstance.patch(`/students/${studentId}/`, { id_card_status: status }),

  // Payments & Receipts
  getPayments: (params) => axiosInstance.get('/payments/', { params }),
  createPayment: (data) => axiosInstance.post('/payments/', data),
  getPaymentSummary: () => axiosInstance.get('/payments/summary/'),

  // Profile & Security
  getProfile: () => axiosInstance.get('/auth/me/'),
  updateProfile: (data) => axiosInstance.patch('/auth/me/', data),
  changePassword: (data) => axiosInstance.post('/auth/change-password/', data),
};

export default adminApi;
