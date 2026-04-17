import axios from 'axios';

const API_URL = 'http://localhost:5001/api';

// Token management
let authToken = null;

export const setAuthToken = (token) => {
  authToken = token;
};

export const removeAuthToken = () => {
  authToken = null;
};

// Helper to get headers with token
const getHeaders = () => {
  return authToken ? { Authorization: authToken } : {};
};

// User APIs
export const createUser = async (name) => {
  try {
    const response = await axios.post(`${API_URL}/users`, { name }, { headers: getHeaders() });
    if (response.data?.success === false) {
      return { success: false, error: response.data.error || 'Failed to create user' };
    }
    return { success: true, data: response.data };
  } catch (error) {
    return { success: false, error: error.response?.data?.error || error.message };
  }
};

export const getUsers = async () => {
  try {
    const response = await axios.get(`${API_URL}/users`, { headers: getHeaders() });
    return { success: true, data: response.data };
  } catch (error) {
    return { success: false, error: error.message, data: [] };
  }
};
// Skill APIs
export const addSkill = async (userId, skillName) => {
  try {
    const response = await axios.post(`${API_URL}/users/${userId}/skills`, { skillName }, { headers: getHeaders() });
    if (response.data?.success === false) {
      return { success: false, error: response.data.error || 'Failed to add skill' };
    }
    return { success: true, data: response.data };
  } catch (error) {
    return { success: false, error: error.response?.data?.error || error.message };
  }
};

export const getUserSkills = async (userId) => {
  try {
    const response = await axios.get(`${API_URL}/users/${userId}/skills`, { headers: getHeaders() });
    if (response.data?.success === false) {
      return { success: false, error: response.data.error || 'Failed to load skills', skills: [] };
    }
    return { success: true, skills: response.data.skills };
  } catch (error) {
    return { success: false, error: error.response?.data?.error || error.message, skills: [] };
  }
};

// ONLY Skill-specific rating (NO user rating)
export const submitSkillRating = async (fromUserId, toUserId, skillName, rating, comment) => {
  try {
    const response = await axios.post(`${API_URL}/ratings`, {
      fromUserId,
      toUserId,
      skillName,
      rating,
      comment
    }, { headers: getHeaders() });
    if (response.data?.success === false) {
      return { success: false, error: response.data.error || 'Failed to submit rating' };
    }
    return { success: true, data: response.data };
  } catch (error) {
    return { success: false, error: error.response?.data?.error || error.message };
  }
};

// Graph APIs
export const getGraphData = async () => {
  try {
    const response = await axios.get(`${API_URL}/graph`, { headers: getHeaders() });
    return { success: true, data: response.data };
  } catch (error) {
    return { success: false, error: error.message, data: { nodes: [], edges: [], skillRatingsMap: {} } };
  }
};

export const resetDatabase = async () => {
  try {
    const response = await axios.delete(`${API_URL}/graph/reset`, { headers: getHeaders() });
    return { success: true, data: response.data };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

export const healthCheck = async () => {
  try {
    const response = await axios.get(`${API_URL}/health`);
    return { success: true, data: response.data };
  } catch (error) {
    return { success: false, error: error.message };
  }
};