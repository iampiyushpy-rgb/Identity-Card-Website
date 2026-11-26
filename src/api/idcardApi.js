import axiosInstance from './axiosInstance';

export const idcardApi = {
  getTemplates: (params) => axiosInstance.get('/idcards/templates/', { params }),
  detectFields: (formData) => axiosInstance.post('/idcards/templates/detect_fields/', formData),
  createTemplate: (formData) => axiosInstance.post('/idcards/templates/', formData),
  updateTemplate: (id, formData) => axiosInstance.patch(`/idcards/templates/${id}/`, formData),
  deleteTemplate: (id) => axiosInstance.delete(`/idcards/templates/${id}/`),
};

/**
 * Pick the active custom uploaded template belonging to a specific school.
 */
export const pickSchoolTemplate = (templates, schoolId) => {
  const list = Array.isArray(templates) ? templates : templates?.results || [];
  if (!schoolId) return null;

  const schoolMatches = list.filter(
    (item) =>
      String(item.school) === String(schoolId) &&
      (item.front_template || item.front_svg_content || item.back_template || item.back_svg_content)
  );
  if (!schoolMatches.length) return null;

  return schoolMatches.find((item) => item.is_default) || schoolMatches[0];
};

export default idcardApi;

