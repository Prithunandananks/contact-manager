import { useState, useCallback } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';

export const useContacts = () => {
  const [contacts, setContacts] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchContacts = useCallback(async (pageParam = 1, limitParam = 10, searchParam = '', categoryParam = '') => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get('/api/contacts', {
        params: {
          page: pageParam,
          limit: limitParam,
          search: searchParam || undefined,
          category: categoryParam && categoryParam !== 'All' ? categoryParam : undefined,
        },
      });
      const { items, total: totalCount, page: curPage, pages: totalPages, limit: pageLimit } = response.data;
      setContacts(items);
      setTotal(totalCount);
      setPage(curPage);
      setPages(totalPages);
      setLimit(pageLimit);
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to retrieve contacts.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  const getContact = async (id) => {
    try {
      const response = await api.get(`/api/contacts/${id}`);
      return response.data;
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to fetch contact details.';
      toast.error(msg);
      throw err;
    }
  };

  const createContact = async (formData) => {
    setLoading(true);
    try {
      const response = await api.post('/api/contacts', formData);
      toast.success(`Contact '${response.data.name}' created!`);
      return response.data;
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to create contact.';
      toast.error(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateContact = async (id, formData) => {
    setLoading(true);
    try {
      const response = await api.put(`/api/contacts/${id}`, formData);
      toast.success(`Contact '${response.data.name}' updated!`);
      return response.data;
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to update contact.';
      toast.error(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteContact = async (id) => {
    try {
      await api.delete(`/api/contacts/${id}`);
      toast.success('Contact deleted successfully.');
      return true;
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to delete contact.';
      toast.error(msg);
      return false;
    }
  };

  const toggleFavorite = async (id) => {
    try {
      const response = await api.patch(`/api/contacts/${id}/favorite`);
      const updatedContact = response.data;
      setContacts((prev) =>
        prev.map((c) => (c.id === id ? updatedContact : c))
      );
      toast.success(
        updatedContact.is_favorite 
          ? `Added ${updatedContact.name} to favorites` 
          : `Removed ${updatedContact.name} from favorites`
      );
      return updatedContact;
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to toggle favorite status.';
      toast.error(msg);
      throw err;
    }
  };

  const exportContacts = async (search = '', category = '') => {
    try {
      toast.loading('Preparing contact export...', { id: 'export' });
      const response = await api.get('/api/contacts/export', {
        params: {
          search: search || undefined,
          category: category && category !== 'All' ? category : undefined,
        },
        responseType: 'blob', // Important for file downloads
      });
      
      // Trigger browser file download
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'contacts_export.csv');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast.dismiss('export');
      toast.success('CSV exported successfully!');
    } catch (err) {
      toast.dismiss('export');
      toast.error('Failed to export contacts as CSV.');
    }
  };

  const fetchStats = async () => {
    try {
      const response = await api.get('/api/contacts/stats');
      return response.data;
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to retrieve analytics stats.';
      toast.error(msg);
      throw err;
    }
  };

  const fetchContactActivities = async (id) => {
    try {
      const response = await api.get(`/api/contacts/${id}/activities`);
      return response.data;
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to fetch contact activities.';
      toast.error(msg);
      throw err;
    }
  };

  const fetchGlobalActivities = async () => {
    try {
      const response = await api.get('/api/contacts/activities');
      return response.data;
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to load recent activities.';
      toast.error(msg);
      throw err;
    }
  };

  return {
    contacts,
    total,
    page,
    pages,
    limit,
    loading,
    error,
    fetchContacts,
    getContact,
    createContact,
    updateContact,
    deleteContact,
    toggleFavorite,
    exportContacts,
    fetchStats,
    fetchContactActivities,
    fetchGlobalActivities,
  };
};

export default useContacts;
