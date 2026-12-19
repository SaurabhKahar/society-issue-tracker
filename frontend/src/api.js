const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';

const FIELD_LABELS = {
  username: 'Username',
  password: 'Password',
  full_name: 'Full name',
  flat_number: 'Flat number',
  phone: 'Phone',
  resident_type: 'Resident type',
  email: 'Email',
};

function formatErrors(data) {
  if (data.detail) return data.detail;
  return Object.entries(data)
    .map(([key, value]) => {
      const text = [].concat(value).join(' ');
      const label = FIELD_LABELS[key];
      return label ? `${label}: ${text}` : text;
    })
    .join(' ');
}

export async function authRequest(mode, username, password, details = {}) {
  const body = { username, password };
  if (mode === 'signup') {
    Object.assign(body, details);
  }

  const response = await fetch(`${API_URL}/${mode}/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(formatErrors(data));
  }
  return data;
}

export async function getIssues(token) {
  const response = await fetch(`${API_URL}/issues/`, {
    headers: { Authorization: `Token ${token}` },
  });
  if (!response.ok) {
    throw new Error('Could not load issues.');
  }
  return response.json();
}

export async function createIssue(token, issue) {
  const response = await fetch(`${API_URL}/issues/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Token ${token}`,
    },
    body: JSON.stringify(issue),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(Object.values(data).flat().join(' '));
  }
  return data;
}

export async function updateIssueStatus(token, id, status) {
  const response = await fetch(`${API_URL}/issues/${id}/`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Token ${token}`,
    },
    body: JSON.stringify({ status }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(Object.values(data).flat().join(' '));
  }
  return data;
}

export async function getStats(token) {
  const response = await fetch(`${API_URL}/issues/stats/`, {
    headers: { Authorization: `Token ${token}` },
  });
  if (!response.ok) {
    throw new Error('Could not load statistics.');
  }
  return response.json();
}

export async function getComments(token, issueId) {
  const response = await fetch(`${API_URL}/comments/?issue=${issueId}`, {
    headers: { Authorization: `Token ${token}` },
  });
  if (!response.ok) {
    throw new Error('Could not load comments.');
  }
  return response.json();
}

export async function createComment(token, issueId, text) {
  const response = await fetch(`${API_URL}/comments/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Token ${token}`,
    },
    body: JSON.stringify({ issue: issueId, text }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(Object.values(data).flat().join(' '));
  }
  return data;
}

export async function withdrawIssue(token, id, reason) {
  const response = await fetch(`${API_URL}/issues/${id}/withdraw/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Token ${token}`,
    },
    body: JSON.stringify({ reason }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || Object.values(data).flat().join(' '));
  }
  return data;
}

export async function getSocietyIssues(token) {
  const response = await fetch(`${API_URL}/issues/society/`, {
    headers: { Authorization: `Token ${token}` },
  });
  if (!response.ok) {
    throw new Error('Could not load society issues.');
  }
  return response.json();
}

export async function toggleMeToo(token, id) {
  const response = await fetch(`${API_URL}/issues/${id}/me_too/`, {
    method: 'POST',
    headers: { Authorization: `Token ${token}` },
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.detail || 'Could not update.');
  }
  return data;
}

export async function getAnnouncements(token) {
  const response = await fetch(`${API_URL}/announcements/`, {
    headers: { Authorization: `Token ${token}` },
  });
  if (!response.ok) {
    throw new Error('Could not load announcements.');
  }
  return response.json();
}

export async function createAnnouncement(token, announcement) {
  const response = await fetch(`${API_URL}/announcements/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Token ${token}`,
    },
    body: JSON.stringify(announcement),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.detail || Object.values(data).flat().join(' '));
  }
  return data;
}

export async function endAnnouncement(token, id) {
  const response = await fetch(`${API_URL}/announcements/${id}/end/`, {
    method: 'POST',
    headers: { Authorization: `Token ${token}` },
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.detail || 'Could not end the announcement.');
  }
  return data;
}

export async function getHistory(token, issueId) {
  const response = await fetch(`${API_URL}/issues/${issueId}/history/`, {
    headers: { Authorization: `Token ${token}` },
  });
  if (!response.ok) {
    throw new Error('Could not load history.');
  }
  return response.json();
}

export async function getResidents(token, status) {
  const response = await fetch(`${API_URL}/residents/?status=${status}`, {
    headers: { Authorization: `Token ${token}` },
  });
  if (!response.ok) {
    throw new Error('Could not load residents.');
  }
  return response.json();
}

export async function decideResident(token, id, action) {
  const response = await fetch(`${API_URL}/residents/${id}/${action}/`, {
    method: 'POST',
    headers: { Authorization: `Token ${token}` },
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.detail || 'Could not save the decision.');
  }
  return data;
}

export async function getProfile(token) {
  const response = await fetch(`${API_URL}/profile/`, {
    headers: { Authorization: `Token ${token}` },
  });
  if (!response.ok) {
    throw new Error('Could not load your profile.');
  }
  return response.json();
}

export async function updateProfile(token, profile) {
  const response = await fetch(`${API_URL}/profile/`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Token ${token}`,
    },
    body: JSON.stringify(profile),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(formatErrors(data));
  }
  return data;
}

export async function changePassword(token, currentPassword, newPassword) {
  const response = await fetch(`${API_URL}/change-password/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Token ${token}`,
    },
    body: JSON.stringify({
      current_password: currentPassword,
      new_password: newPassword,
    }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(formatErrors(data));
  }
  return data;
}

export async function resetResidentPassword(token, id) {
  const response = await fetch(`${API_URL}/residents/${id}/reset_password/`, {
    method: 'POST',
    headers: { Authorization: `Token ${token}` },
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(formatErrors(data));
  }
  return data;
}

export async function updateIssue(token, id, fields) {
  const response = await fetch(`${API_URL}/issues/${id}/`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Token ${token}`,
    },
    body: JSON.stringify(fields),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(formatErrors(data));
  }
  return data;
}

export async function getNotifications(token) {
  const response = await fetch(`${API_URL}/notifications/`, {
    headers: { Authorization: `Token ${token}` },
  });
  if (!response.ok) {
    throw new Error('Could not load notifications.');
  }
  return response.json();
}

export async function markNotificationRead(token, id) {
  const response = await fetch(`${API_URL}/notifications/${id}/read/`, {
    method: 'POST',
    headers: { Authorization: `Token ${token}` },
  });
  if (!response.ok) {
    throw new Error('Could not update the notification.');
  }
  return response.json();
}

export async function markAllNotificationsRead(token) {
  const response = await fetch(`${API_URL}/notifications/read_all/`, {
    method: 'POST',
    headers: { Authorization: `Token ${token}` },
  });
  if (!response.ok) {
    throw new Error('Could not update the notifications.');
  }
  return response.json();
}

function formatLabelled(data, labels) {
  if (data.detail) return data.detail;
  if (Array.isArray(data)) return data.join(' ');
  return Object.entries(data)
    .map(([key, value]) => {
      const text = [].concat(value).join(' ');
      return labels[key] ? `${labels[key]}: ${text}` : text;
    })
    .join(' ');
}

const POLL_LABELS = { question: 'Question', options: 'Options', closes_at: 'Closing time' };
const CONTACT_LABELS = { name: 'Name', category: 'Category', phone: 'Phone', note: 'Note' };

export async function getPolls(token) {
  const response = await fetch(`${API_URL}/polls/`, {
    headers: { Authorization: `Token ${token}` },
  });
  if (!response.ok) {
    throw new Error('Could not load polls.');
  }
  return response.json();
}

export async function createPoll(token, poll) {
  const response = await fetch(`${API_URL}/polls/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Token ${token}` },
    body: JSON.stringify(poll),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(formatLabelled(data, POLL_LABELS));
  }
  return data;
}

export async function votePoll(token, id, option) {
  const response = await fetch(`${API_URL}/polls/${id}/vote/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Token ${token}` },
    body: JSON.stringify({ option }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(formatLabelled(data, POLL_LABELS));
  }
  return data;
}

export async function endPoll(token, id) {
  const response = await fetch(`${API_URL}/polls/${id}/end/`, {
    method: 'POST',
    headers: { Authorization: `Token ${token}` },
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(formatLabelled(data, POLL_LABELS));
  }
  return data;
}

export async function getContacts(token) {
  const response = await fetch(`${API_URL}/contacts/`, {
    headers: { Authorization: `Token ${token}` },
  });
  if (!response.ok) {
    throw new Error('Could not load the directory.');
  }
  return response.json();
}

export async function createContact(token, contact) {
  const response = await fetch(`${API_URL}/contacts/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Token ${token}` },
    body: JSON.stringify(contact),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(formatLabelled(data, CONTACT_LABELS));
  }
  return data;
}

export async function updateContact(token, id, fields) {
  const response = await fetch(`${API_URL}/contacts/${id}/`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Token ${token}` },
    body: JSON.stringify(fields),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(formatLabelled(data, CONTACT_LABELS));
  }
  return data;
}