import axiosInstance from './axiosInstance';

const withFullList = (params = {}) => (params?.page ? params : { no_page: 'true', ...(params || {}) });

export const schoolApi = {
  // School Profile & Details
  getSchoolProfile: () => axiosInstance.get('/auth/me/'),
  getSchool: (id) => axiosInstance.get(`/schools/${id}/`),

  // Academics: Sessions, Classes, Sections
  getSessions: () => axiosInstance.get('/academics/sessions/', { params: { no_page: 'true' } }),
  createSession: (data) => axiosInstance.post('/academics/sessions/', data),
  activateSession: (id) => axiosInstance.post(`/academics/sessions/${id}/activate/`),
  getClasses: () => axiosInstance.get('/academics/classes/', { params: { no_page: 'true' } }),
  createClass: (data) => axiosInstance.post('/academics/classes/', data),
  updateClass: (id, data) => axiosInstance.patch(`/academics/classes/${id}/`, data),
  deleteClass: (id) => axiosInstance.delete(`/academics/classes/${id}/`),
  getSections: (classId) =>
    axiosInstance.get('/academics/sections/', { params: { no_page: 'true', ...(classId ? { class_id: classId } : {}) } }),
  createSection: (data) => axiosInstance.post('/academics/sections/', data),
  updateSection: (id, data) => axiosInstance.patch(`/academics/sections/${id}/`, data),
  deleteSection: (id) => axiosInstance.delete(`/academics/sections/${id}/`),

  // Teachers
  getTeachers: (params = {}) => axiosInstance.get('/teachers/', { params: withFullList(params) }),
  createTeacher: (data) => axiosInstance.post('/teachers/', data),
  updateTeacher: (id, data) => axiosInstance.patch(`/teachers/${id}/`, data),
  deleteTeacher: (id) => axiosInstance.delete(`/teachers/${id}/`),
  resetTeacherPassword: (id, data) =>
    axiosInstance.post(
      `/teachers/${id}/reset_password/`,
      typeof data === 'string' ? { new_password: data } : data
    ),

  // Students
  getStudents: (params = {}) => axiosInstance.get('/students/', { params: withFullList(params) }),
  getStudentSummary: () => axiosInstance.get('/students/summary/'),
  getStudent: (id) => axiosInstance.get(`/students/${id}/`),
  updateStudent: (id, data) => axiosInstance.patch(`/students/${id}/`, data),
  deleteStudent: (id) => axiosInstance.delete(`/students/${id}/`),
  updateStudentCardStatus: (studentId, status) =>
    axiosInstance.patch(`/students/${studentId}/`, { id_card_status: status }),
  changeSession: (payload) => axiosInstance.post('/students/change_session/', payload),
  bulkStatusUpdate: (payload) => axiosInstance.post('/students/bulk_status_update/', payload),

  // Payments & Receipts
  getPayments: (params = {}) => axiosInstance.get('/payments/', { params: withFullList(params) }),

  // ID Cards
  getTemplates: (params = {}) => axiosInstance.get('/idcards/templates/', { params: withFullList(params) }),
  createTemplate: (data) => axiosInstance.post('/idcards/templates/', data),
  getBatches: (params = {}) => axiosInstance.get('/idcards/batches/', { params: withFullList(params) }),
  createBatch: (data) => axiosInstance.post('/idcards/batches/', data),
};
