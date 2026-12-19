import axiosInstance from './axiosInstance';

const withFullList = (params = {}) => (params?.page ? params : { no_page: 'true', ...(params || {}) });

export const teacherApi = {
  // Teacher Profile
  getProfile: () => axiosInstance.get('/teachers/me/'),

  // Academics dropdowns (read-only for student admission & filters)
  getClasses: () => axiosInstance.get('/academics/classes/', { params: { no_page: 'true' } }),
  getSections: (classId) =>
    axiosInstance.get('/academics/sections/', { params: { no_page: 'true', ...(classId ? { class_id: classId } : {}) } }),
  getSessions: () => axiosInstance.get('/academics/sessions/', { params: { no_page: 'true' } }),

  // Students
  getStudents: (params = {}) => axiosInstance.get('/students/', { params: withFullList(params) }),
  getStudentSummary: () => axiosInstance.get('/students/summary/'),
  getStudent: (id) => axiosInstance.get(`/students/${id}/`),
  createStudent: (formData) => axiosInstance.post('/students/', formData),
  updateStudent: (id, formData) => axiosInstance.patch(`/students/${id}/`, formData),
  updateStudentCardStatus: (studentId, status) =>
    axiosInstance.patch(`/students/${studentId}/`, { id_card_status: status }),
  bulkStatusUpdate: (payload) => axiosInstance.post('/students/bulk_status_update/', payload),
};
