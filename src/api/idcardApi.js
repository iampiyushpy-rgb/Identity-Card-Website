import axiosInstance from './axiosInstance';

export const idcardApi = {
  getTemplates: (params = {}) =>
    axiosInstance.get('/idcards/templates/', { params: params?.page ? params : { no_page: 'true', ...(params || {}) } }),
  detectFields: (formData) => axiosInstance.post('/idcards/templates/detect_fields/', formData),
  createTemplate: (formData) => axiosInstance.post('/idcards/templates/', formData),
  updateTemplate: (id, formData) => axiosInstance.patch(`/idcards/templates/${id}/`, formData),
  deleteTemplate: (id) => axiosInstance.delete(`/idcards/templates/${id}/`),
  logPrint: (payload) => axiosInstance.post('/idcards/log-print/', payload),
};

/**
 * Pick the active custom uploaded template belonging to a specific school and target type ('student' | 'teacher').
 */
export const pickSchoolTemplate = (templates, schoolId, targetType = 'student') => {
  const list = Array.isArray(templates) ? templates : templates?.results || [];
  if (!schoolId) return null;

  const schoolMatches = list.filter(
    (item) =>
      !item.is_sample &&
      (item.target_type || 'student') === targetType &&
      String(item.school) === String(schoolId) &&
      (item.front_template || item.front_svg_content || item.back_template || item.back_svg_content)
  );
  if (!schoolMatches.length) return null;

  return schoolMatches.find((item) => item.is_default) || schoolMatches[0];
};

/**
 * Pick all reusable saved sample templates (global shared library).
 */
export const pickSampleTemplates = (templates) => {
  const list = Array.isArray(templates) ? templates : templates?.results || [];
  return list.filter(
    (item) =>
      Boolean(item.is_sample) &&
      (item.front_template || item.front_svg_content || item.back_template || item.back_svg_content)
  );
};

export default idcardApi;
