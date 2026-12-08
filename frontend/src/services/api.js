const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

/**
 * Central API request helper with JSON parsing and HTTP status preservation.
 */
async function request(path, { method = 'GET', body, token } = {}) {
  const headers = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE_URL}/api/v1${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const error = new Error(data?.message || `Request failed (${response.status})`);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const api = {
  login: (credentials) =>
    request('/auth/login', { method: 'POST', body: credentials }),
  register: (payload) =>
    request('/auth/register', { method: 'POST', body: payload }),
  getDoctors: () => request('/doctors'),
  toggleDoctorAvailability: (doctorId, token) =>
    request(`/doctors/${doctorId}`, { method: 'PATCH', token }),
  bookAppointment: (payload, token) =>
    request('/appointments', { method: 'POST', body: payload, token }),
  getMyAppointments: (token) =>
    request('/appointments/my', { token }),
  getAllAppointments: (token) =>
    request('/appointments', { token }),
  cancelAppointment: (appointmentId, token) =>
    request(`/appointments/${appointmentId}/cancel`, { method: 'PATCH', token }),
  advanceAppointmentStatus: (appointmentId, token) =>
    request(`/appointments/${appointmentId}/status`, { method: 'PATCH', token }),
};
