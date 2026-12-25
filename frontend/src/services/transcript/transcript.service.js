import apiClient from '../apiClient';

export const transcriptService = {
  // POST /api/transcript
  generateTranscript: async (payload, onUploadProgress) => {
    let data;
    let headers = {};

    if (payload instanceof FormData) {
      data = payload;
     
    } else {
      data = payload;
    }

  const response = await apiClient.post('/transcript', payload, {
      headers: {
        'Content-Type': undefined, // <-- Browser ko boundary generate karne dein!
      },
      onUploadProgress,
    });
    return response.data;
  },

  // GET /api/transcript
  getTranscriptHistory: async () => {
    const response = await apiClient.get('/transcript');
    return response.data;
  },

  // GET /api/transcript/search?q=... (Exact backend query: req.query.q)
  searchTranscript: async (query) => {
    const response = await apiClient.get('/transcript/search', {
      params: { q: query },
    });
    return response.data;
  },

  // GET /api/transcript/:id
  getTranscriptById: async (id) => {
    const response = await apiClient.get(`/transcript/${id}`);
    return response.data;
  },

  // DELETE /api/transcript/:id
  deleteTranscript: async (id) => {
    const response = await apiClient.delete(`/transcript/${id}`);
    return response.data;
  },
   getPublicTranscriptById: async (id) => {
    const response = await apiClient.get(`/transcript/public/${id}`);
    return response.data;
  },


  // GET /api/transcript/:id/download/:format
  downloadTranscript: async (id, format, fileName = 'transcript') => {
    const response = await apiClient.get(`/transcript/${id}/download/${format}`, {
      responseType: 'blob',
    });

    

    // Create browser download link
    const blob = new Blob([response.data]);
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${fileName}.${format}`);
    document.body.appendChild(link);
    link.click();
    link.parentNode.removeChild(link);
    window.URL.revokeObjectURL(url);
  },
};