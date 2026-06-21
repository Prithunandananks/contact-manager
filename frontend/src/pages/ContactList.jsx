import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Search, 
  Grid, 
  List, 
  Star, 
  Trash2, 
  Edit, 
  Plus, 
  Download, 
  User, 
  Mail, 
  Phone, 
  MapPin, 
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Filter
} from 'lucide-react';
import useContacts from '../hooks/useContacts';
import useDebounce from '../hooks/useDebounce';
import ConfirmDialog from '../components/ConfirmDialog';
import { SkeletonList } from '../components/SkeletonLoader';

const CATEGORIES = ['All', 'Work', 'Personal', 'Family', 'Other'];
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export const ContactList = () => {
  const navigate = useNavigate();
  const { 
    contacts, 
    total, 
    page, 
    pages, 
    loading, 
    fetchContacts, 
    toggleFavorite, 
    deleteContact, 
    exportContacts 
  } = useContacts();

  // Search and filter states
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'table'
  
  // Dialog state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Debounce search value by 300ms
  const debouncedSearch = useDebounce(search, 300);

  // Load contacts when debounced search, category or page changes
  useEffect(() => {
    fetchContacts(1, 9, debouncedSearch, category);
  }, [debouncedSearch, category, fetchContacts]);

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > pages) return;
    fetchContacts(newPage, 9, debouncedSearch, category);
  };

  const handleToggleFavorite = async (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    await toggleFavorite(id);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    const success = await deleteContact(deleteTarget.id);
    setIsDeleting(false);
    setDeleteTarget(null);
    if (success) {
      // Reload current page (or adjust if deleting last item)
      const targetPage = contacts.length === 1 && page > 1 ? page - 1 : page;
      fetchContacts(targetPage, 9, debouncedSearch, category);
    }
  };

  const handleExport = () => {
    exportContacts(debouncedSearch, category);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-display font-bold tracking-tight text-neutral-900 dark:text-neutral-50">
            Contacts
          </h2>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Keep track of all your professional connections and relations.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleExport}
            className="px-4 py-2.5 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-250 dark:hover:bg-neutral-750 text-neutral-700 dark:text-neutral-300 font-medium rounded-xl text-sm transition-all flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <Link
            to="/contacts/new"
            className="px-4 py-2.5 bg-brand-600 hover:bg-brand-500 text-white font-medium rounded-xl text-sm transition-all shadow-md shadow-brand-600/10 flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add Contact
          </Link>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="glass-panel p-4 rounded-2xl border-neutral-200/40 dark:border-neutral-800/40 flex flex-col md:flex-row gap-4 items-center justify-between">
        {/* Search */}
        <div className="relative w-full md:max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-neutral-400" />
          <input
            type="text"
            placeholder="Search by name, email, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-neutral-250 dark:border-neutral-800 bg-white/50 dark:bg-neutral-950/50 text-neutral-900 dark:text-white outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 placeholder-neutral-400 dark:placeholder-neutral-600 transition-all text-sm"
          />
        </div>

        {/* Category & Layout toggles */}
        <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-neutral-400" />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="py-2.5 pl-3 pr-8 rounded-xl border border-neutral-250 dark:border-neutral-800 bg-white/50 dark:bg-neutral-950/50 text-neutral-800 dark:text-neutral-350 outline-none text-sm focus:border-brand-500 transition-all"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? 'All Categories' : cat}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center border border-neutral-200 dark:border-neutral-800 rounded-xl p-1 bg-white/30 dark:bg-neutral-950/20">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'grid'
                  ? 'bg-neutral-100 dark:bg-neutral-800 text-brand-600 dark:text-brand-400'
                  : 'text-neutral-400 hover:text-neutral-600'
              }`}
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'table'
                  ? 'bg-neutral-100 dark:bg-neutral-800 text-brand-600 dark:text-brand-400'
                  : 'text-neutral-400 hover:text-neutral-600'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main List display */}
      {loading ? (
        <SkeletonList />
      ) : contacts.length === 0 ? (
        <div className="glass-card py-16 text-center border-neutral-200/40 dark:border-neutral-800/40 max-w-lg mx-auto">
          <div className="w-16 h-16 bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <User className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-display font-semibold mb-2">No Contacts Found</h3>
          <p className="text-neutral-500 dark:text-neutral-400 text-sm mb-6 max-w-xs mx-auto">
            {search || category !== 'All' 
              ? 'No contacts match your active search terms or category filters.'
              : 'Add your first contact connection to start tracking details.'}
          </p>
          <Link
            to="/contacts/new"
            className="px-5 py-2.5 bg-brand-600 hover:bg-brand-500 text-white font-medium rounded-xl text-sm transition-all shadow-md inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Create Contact
          </Link>
        </div>
      ) : viewMode === 'grid' ? (
        // Grid View
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {contacts.map((contact) => (
            <div
              key={contact.id}
              onClick={() => navigate(`/contacts/${contact.id}`)}
              className="glass-card p-5 border border-neutral-200/40 dark:border-neutral-800/45 hover:border-brand-500/30 dark:hover:border-brand-500/30 cursor-pointer flex flex-col justify-between group h-full relative"
            >
              {/* Header profile info */}
              <div>
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Avatar */}
                    {contact.profile_image ? (
                      <img
                        src={`${API_URL}${contact.profile_image}`}
                        alt={contact.name}
                        className="w-12 h-12 rounded-full object-cover border border-neutral-100 dark:border-neutral-800"
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23eee"/><text x="50" y="50" font-size="30" font-family="sans-serif" text-anchor="middle" dominant-baseline="central" fill="%23666">?</text></svg>';
                        }}
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center font-bold text-brand-600 text-base">
                        {contact.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h4 className="font-semibold text-neutral-900 dark:text-neutral-50 truncate group-hover:text-brand-500 transition-colors">
                        {contact.name}
                      </h4>
                      <span className="inline-block px-2.5 py-0.5 mt-0.5 rounded-full text-xs font-semibold bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-450 border border-neutral-200/20 dark:border-neutral-700/20">
                        {contact.category}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={(e) => handleToggleFavorite(e, contact.id)}
                    className={`p-2 rounded-xl transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-800 ${
                      contact.is_favorite ? 'text-amber-500' : 'text-neutral-400 hover:text-amber-500'
                    }`}
                  >
                    <Star className="w-4.5 h-4.5" fill={contact.is_favorite ? 'currentColor' : 'none'} />
                  </button>
                </div>

                {/* Details list */}
                <div className="mt-5 space-y-2 text-sm text-neutral-500 dark:text-neutral-400">
                  {contact.email && (
                    <div className="flex items-center gap-2.5 truncate">
                      <Mail className="w-4 h-4 text-neutral-400 flex-shrink-0" />
                      <span className="truncate">{contact.email}</span>
                    </div>
                  )}
                  {contact.phone && (
                    <div className="flex items-center gap-2.5">
                      <Phone className="w-4 h-4 text-neutral-400 flex-shrink-0" />
                      <span>{contact.phone}</span>
                    </div>
                  )}
                  {contact.address && (
                    <div className="flex items-center gap-2.5 truncate">
                      <MapPin className="w-4 h-4 text-neutral-400 flex-shrink-0" />
                      <span className="truncate">{contact.address}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons overlay */}
              <div className="flex items-center justify-between pt-5 mt-5 border-t border-neutral-100 dark:border-neutral-800/40">
                <span className="text-xs text-neutral-400 dark:text-neutral-500">
                  Created {new Date(contact.created_at).toLocaleDateString()}
                </span>
                <div className="flex items-center gap-1.5">
                  <Link
                    to={`/contacts/${contact.id}/edit`}
                    onClick={(e) => e.stopPropagation()}
                    className="p-2 text-neutral-500 dark:text-neutral-400 hover:text-brand-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-xl transition-colors"
                    title="Edit"
                  >
                    <Edit className="w-4 h-4" />
                  </Link>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteTarget(contact);
                    }}
                    className="p-2 text-neutral-500 dark:text-neutral-400 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        // Table View
        <div className="glass-card overflow-hidden border-neutral-200/40 dark:border-neutral-800/40">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm text-neutral-500 dark:text-neutral-400">
              <thead className="bg-neutral-50 dark:bg-neutral-900/50 text-neutral-700 dark:text-neutral-400 uppercase text-[10px] tracking-wider border-b border-neutral-200 dark:border-neutral-800">
                <tr>
                  <th className="px-6 py-4 font-semibold">Name</th>
                  <th className="px-6 py-4 font-semibold">Category</th>
                  <th className="px-6 py-4 font-semibold">Email</th>
                  <th className="px-6 py-4 font-semibold">Phone</th>
                  <th className="px-6 py-4 font-semibold text-center">Favorite</th>
                  <th className="px-6 py-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800/60">
                {contacts.map((contact) => (
                  <tr
                    key={contact.id}
                    onClick={() => navigate(`/contacts/${contact.id}`)}
                    className="hover:bg-neutral-50/50 dark:hover:bg-neutral-900/20 cursor-pointer group transition-colors"
                  >
                    {/* Name avatar details */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        {contact.profile_image ? (
                          <img
                            src={`${API_URL}${contact.profile_image}`}
                            alt={contact.name}
                            className="w-8 h-8 rounded-full object-cover border"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-neutral-150 dark:bg-neutral-800 flex items-center justify-center font-bold text-brand-600 text-xs">
                            {contact.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <span className="font-semibold text-neutral-900 dark:text-neutral-100 group-hover:text-brand-500 transition-colors">
                          {contact.name}
                        </span>
                      </div>
                    </td>
                    
                    {/* Category */}
                    <td className="px-6 py-4">
                      <span className="inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-neutral-100 dark:bg-neutral-850 text-neutral-600 dark:text-neutral-400">
                        {contact.category}
                      </span>
                    </td>
                    
                    {/* Email */}
                    <td className="px-6 py-4 truncate max-w-xs">{contact.email || '-'}</td>
                    
                    {/* Phone */}
                    <td className="px-6 py-4">{contact.phone || '-'}</td>
                    
                    {/* Favorite status */}
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={(e) => handleToggleFavorite(e, contact.id)}
                        className={`p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-850 transition-colors ${
                          contact.is_favorite ? 'text-amber-500' : 'text-neutral-350'
                        }`}
                      >
                        <Star className="w-4 h-4" fill={contact.is_favorite ? 'currentColor' : 'none'} />
                      </button>
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
                        <Link
                          to={`/contacts/${contact.id}/edit`}
                          className="p-1.5 text-neutral-400 hover:text-brand-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors"
                        >
                          <Edit className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => setDeleteTarget(contact)}
                          className="p-1.5 text-neutral-400 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination controls footer */}
      {pages > 1 && (
        <div className="flex items-center justify-between pt-4 border-t border-neutral-150 dark:border-neutral-850">
          <span className="text-xs text-neutral-400 dark:text-neutral-500 font-medium">
            Showing Page {page} of {pages} ({total} contacts total)
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => handlePageChange(page - 1)}
              disabled={page === 1}
              className="p-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-40 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => handlePageChange(page + 1)}
              disabled={page === pages}
              className="p-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-40 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Contact"
        message={`Are you sure you want to delete ${deleteTarget?.name}? This contact will be permanently deleted and all associated activity records will be cleared. This action cannot be undone.`}
        confirmText={isDeleting ? 'Deleting...' : 'Delete'}
      />
    </div>
  );
};

export default ContactList;
