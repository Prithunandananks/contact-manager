import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  Mail, 
  Phone, 
  MapPin, 
  Star, 
  Trash2, 
  Edit, 
  ChevronLeft, 
  Clock,
  Briefcase,
  StickyNote
} from 'lucide-react';
import useContacts from '../hooks/useContacts';
import ConfirmDialog from '../components/ConfirmDialog';
import ActivityTimeline from '../components/ActivityTimeline';
import { SkeletonDetails } from '../components/SkeletonLoader';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export const ContactDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getContact, toggleFavorite, deleteContact, fetchContactActivities } = useContacts();

  const [contact, setContact] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    const loadContactData = async () => {
      try {
        const contactData = await getContact(id);
        const activitiesData = await fetchContactActivities(id);
        setContact(contactData);
        setActivities(activitiesData);
      } catch (err) {
        navigate('/contacts');
      } finally {
        setLoading(false);
      }
    };
    loadContactData();
  }, [id, getContact, fetchContactActivities, navigate]);

  const handleToggleFavorite = async () => {
    try {
      const updated = await toggleFavorite(contact.id);
      setContact(updated);
      
      // Refresh activities to log the favorite toggle
      const activitiesData = await fetchContactActivities(id);
      setActivities(activitiesData);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async () => {
    const success = await deleteContact(contact.id);
    if (success) {
      navigate('/contacts');
    }
  };

  if (loading) {
    return <SkeletonDetails />;
  }

  if (!contact) {
    return (
      <div className="text-center py-16">
        <h3 className="text-xl font-bold mb-2">Contact not found</h3>
        <Link to="/contacts" className="text-brand-500 font-medium">Back to Contacts</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <div>
        <Link
          to="/contacts"
          className="inline-flex items-center gap-2 text-sm font-medium text-neutral-500 hover:text-neutral-900 dark:text-neutral-450 dark:hover:text-neutral-200 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to contacts
        </Link>
      </div>

      {/* Main Profile Info Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Side: General Profile Info Card */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-card p-6 md:p-8 border border-neutral-200/40 dark:border-neutral-800/40 relative">
            
            {/* Top Details Header */}
            <div className="flex flex-col md:flex-row items-center md:items-start gap-6 border-b border-neutral-100 dark:border-neutral-805/40 pb-6">
              {/* Profile Image */}
              {contact.profile_image ? (
                <img
                  src={`${API_URL}${contact.profile_image}`}
                  alt={contact.name}
                  className="w-24 h-24 rounded-2xl object-cover border border-neutral-200 dark:border-neutral-800 shadow-md"
                />
              ) : (
                <div className="w-24 h-24 rounded-2xl bg-brand-500/10 text-brand-600 dark:text-brand-400 font-bold text-3xl flex items-center justify-center border border-brand-500/10 shadow-sm">
                  {contact.name.charAt(0).toUpperCase()}
                </div>
              )}

              {/* Title Names */}
              <div className="flex-1 text-center md:text-left space-y-2">
                <div className="flex flex-col md:flex-row md:items-center gap-3 justify-center md:justify-start">
                  <h3 className="text-2xl font-display font-bold text-neutral-900 dark:text-neutral-50">
                    {contact.name}
                  </h3>
                  <span className="inline-flex self-center px-3 py-0.5 rounded-full text-xs font-semibold bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 border border-neutral-200/20">
                    {contact.category}
                  </span>
                </div>
                
                {/* Header Action triggers */}
                <div className="flex flex-wrap gap-2 justify-center md:justify-start pt-1">
                  <button
                    onClick={handleToggleFavorite}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors flex items-center gap-1.5 ${
                      contact.is_favorite 
                        ? 'border-amber-500/20 bg-amber-500/10 text-amber-500' 
                        : 'border-neutral-250 dark:border-neutral-850 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-500 dark:text-neutral-400'
                    }`}
                  >
                    <Star className="w-3.5 h-3.5" fill={contact.is_favorite ? 'currentColor' : 'none'} />
                    {contact.is_favorite ? 'Favorited' : 'Favorite'}
                  </button>
                  <Link
                    to={`/contacts/${contact.id}/edit`}
                    className="px-3 py-1.5 rounded-xl border border-neutral-250 dark:border-neutral-850 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-400 text-xs font-medium transition-colors flex items-center gap-1.5"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    Edit Details
                  </Link>
                  <button
                    onClick={() => setDeleteOpen(true)}
                    className="px-3 py-1.5 rounded-xl border border-red-500/20 bg-red-500/5 hover:bg-red-500/10 text-red-500 text-xs font-medium transition-colors flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete Contact
                  </button>
                </div>
              </div>
            </div>

            {/* Profile fields list */}
            <div className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Email */}
              <div className="space-y-1">
                <span className="text-xs font-semibold text-neutral-400 dark:text-neutral-550 uppercase tracking-wider flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5" /> Email
                </span>
                <p className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
                  {contact.email ? (
                    <a href={`mailto:${contact.email}`} className="hover:text-brand-500 hover:underline">
                      {contact.email}
                    </a>
                  ) : (
                    <span className="text-neutral-400 dark:text-neutral-600 italic">No email provided</span>
                  )}
                </p>
              </div>

              {/* Phone */}
              <div className="space-y-1">
                <span className="text-xs font-semibold text-neutral-400 dark:text-neutral-550 uppercase tracking-wider flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5" /> Phone
                </span>
                <p className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
                  {contact.phone ? (
                    <a href={`tel:${contact.phone}`} className="hover:text-brand-500 hover:underline">
                      {contact.phone}
                    </a>
                  ) : (
                    <span className="text-neutral-400 dark:text-neutral-600 italic">No phone provided</span>
                  )}
                </p>
              </div>

              {/* Address */}
              <div className="space-y-1 md:col-span-2">
                <span className="text-xs font-semibold text-neutral-400 dark:text-neutral-550 uppercase tracking-wider flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" /> Address
                </span>
                <p className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
                  {contact.address || (
                    <span className="text-neutral-400 dark:text-neutral-600 italic">No address provided</span>
                  )}
                </p>
              </div>

              {/* Notes */}
              <div className="space-y-2 md:col-span-2 border-t border-neutral-100 dark:border-neutral-850 pt-6">
                <span className="text-xs font-semibold text-neutral-400 dark:text-neutral-550 uppercase tracking-wider flex items-center gap-1.5">
                  <StickyNote className="w-3.5 h-3.5" /> Notes
                </span>
                <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200/20 text-sm text-neutral-700 dark:text-neutral-350 leading-relaxed whitespace-pre-wrap">
                  {contact.notes || (
                    <span className="text-neutral-400 dark:text-neutral-650 italic">No notes created yet.</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Contact Activity Feed timeline */}
        <div className="glass-card p-6 border border-neutral-200/40 dark:border-neutral-800/40">
          <div className="flex items-center gap-2 mb-6 pb-4 border-b border-neutral-100 dark:border-neutral-850">
            <Clock className="w-4.5 h-4.5 text-neutral-400" />
            <h4 className="text-base font-semibold font-display text-neutral-900 dark:text-neutral-100">
              Activity History
            </h4>
          </div>

          <ActivityTimeline activities={activities} loading={false} />
        </div>
      </div>

      {/* Delete confirmation popup */}
      <ConfirmDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete Contact"
        message={`Are you sure you want to delete ${contact.name}? This operation is irreversible and all logs associated with this contact will be permanently wiped.`}
      />
    </div>
  );
};

export default ContactDetails;
