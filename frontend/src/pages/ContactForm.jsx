import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ChevronLeft,
  Upload,
  X,
  User,
  Mail,
  Phone,
  MapPin,
  FolderHeart,
  FileText,
  Save,
  Star,
} from "lucide-react";
import useContacts from "../hooks/useContacts";
import toast from "react-hot-toast";

const CATEGORIES = ["Work", "Personal", "Family", "Other"];
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

// Client-side image compression and resizing utility
const compressImage = (file, maxWidth = 400, maxHeight = 400) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        // Calculate aspect-ratio bounds
        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (blob) {
              const compressedFile = new File([blob], file.name, {
                type: "image/jpeg",
                lastModified: Date.now(),
              });
              resolve(compressedFile);
            } else {
              reject(new Error("Canvas export failed"));
            }
          },
          "image/jpeg",
          0.85, // 85% compression quality
        );
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
};

export const ContactForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditMode = !!id;

  const { getContact, createContact, updateContact } = useContacts();

  // Form Field States
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [category, setCategory] = useState("Other");
  const [notes, setNotes] = useState("");
  const [isFavorite, setIsFavorite] = useState(false);

  // File upload states
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [existingImage, setExistingImage] = useState("");
  const [removeExistingImage, setRemoveExistingImage] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const fileInputRef = useRef(null);

  // Load contact if in Edit mode
  useEffect(() => {
    if (isEditMode) {
      const loadContact = async () => {
        setLoading(true);
        try {
          const contact = await getContact(id);
          setName(contact.name);
          setEmail(contact.email || "");
          setPhone(contact.phone || "");
          setAddress(contact.address || "");
          setCategory(contact.category);
          setNotes(contact.notes || "");
          setIsFavorite(contact.is_favorite);
          if (contact.profile_image) {
            setExistingImage(contact.profile_image);
            setImagePreview(`${API_URL}${contact.profile_image}`);
          }
        } catch (err) {
          toast.error("Failed to load contact data.");
          navigate("/contacts");
        } finally {
          setLoading(false);
        }
      };
      loadContact();
    }
  }, [id, isEditMode, navigate]);

  // File change handler with validation and compression
  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate type first
    const validTypes = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
    if (!validTypes.includes(file.type)) {
      toast.error(
        "Unsupported file format. Only JPG, PNG, and WEBP images are supported.",
        {
          style: { borderRadius: "12px", background: "#1f2937", color: "#fff" },
        },
      );
      return;
    }

    // Limit initial upload size to 8MB to prevent browser heap out-of-memory
    const maxUploadSize = 8 * 1024 * 1024;
    if (file.size > maxUploadSize) {
      toast.error("File too large. Maximum raw size allowed is 8MB.", {
        style: { borderRadius: "12px", background: "#1f2937", color: "#fff" },
      });
      return;
    }

    try {
      toast.loading("Optimizing profile image...", { id: "compress" });
      // Compress and resize image
      const optimizedFile = await compressImage(file, 400, 400);
      toast.dismiss("compress");

      // Final size check after optimization (permits max 2MB)
      if (optimizedFile.size > 2 * 1024 * 1024) {
        toast.error("Optimized image exceeds 2MB limit.", {
          style: { borderRadius: "12px", background: "#1f2937", color: "#fff" },
        });
        return;
      }

      setImageFile(optimizedFile);
      setImagePreview(URL.createObjectURL(optimizedFile));
      setRemoveExistingImage(false);
      toast.success("Image optimized successfully!");
    } catch (err) {
      toast.dismiss("compress");
      // If client-side canvas compression fails, fallback to raw file validation (max 2MB limit)
      if (file.size > 2 * 1024 * 1024) {
        toast.error("Image exceeds 2MB limit.", {
          style: { borderRadius: "12px", background: "#1f2937", color: "#fff" },
        });
        return;
      }
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
      setRemoveExistingImage(false);
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current.click();
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview("");
    if (existingImage) {
      setRemoveExistingImage(true);
      setExistingImage("");
    }
  };

  // Form Submit Validator
  const validateForm = () => {
    const tempErrors = {};
    if (!name.trim()) {
      tempErrors.name = "Contact name is required.";
    }

    if (email && !/\S+@\S+\.\S+/.test(email)) {
      tempErrors.email = "Please provide a valid email address.";
    }

    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);

    const formData = new FormData();
    formData.append("name", name.trim());
    formData.append("email", email.trim());
    formData.append("phone", phone.trim());
    formData.append("address", address.trim());
    formData.append("category", category);
    formData.append("notes", notes.trim());
    formData.append("is_favorite", isFavorite);

    if (imageFile) {
      formData.append("profile_image", imageFile);
    }
    if (removeExistingImage) {
      formData.append("remove_image", true);
    }

    try {
      if (isEditMode) {
        await updateContact(id, formData);
        navigate(`/contacts/${id}`);
      } else {
        const created = await createContact(formData);
        navigate(`/contacts/${created.id}`);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Back link */}
      <div>
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-sm font-medium text-neutral-500 hover:text-neutral-900 dark:text-neutral-450 dark:hover:text-neutral-200 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          Cancel
        </button>
      </div>

      <div className="max-w-2xl mx-auto">
        {/* Form Title Header */}
        <div className="mb-6">
          <h2 className="text-3xl font-display font-bold tracking-tight text-neutral-900 dark:text-neutral-50">
            {isEditMode ? "Edit Contact" : "Create Contact"}
          </h2>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            {isEditMode
              ? "Update info and profile fields for this contact."
              : "Add a new connection profile with custom images and details."}
          </p>
        </div>

        {/* Main form container */}
        <div className="glass-card p-6 md:p-8 border border-neutral-200/40 dark:border-neutral-800/40">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Profile Image Drag, Drop & Selector */}
            <div className="flex flex-col items-center justify-center space-y-4">
              <span className="text-xs font-semibold text-neutral-450 dark:text-neutral-500 uppercase tracking-wider self-start">
                Profile Image
              </span>

              <div className="relative group">
                {imagePreview ? (
                  <div className="relative w-28 h-28 rounded-full overflow-visible border-2 border-indigo-500/25 shadow-md">
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="w-full h-full object-cover rounded-full"
                      loading="lazy"
                    />
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      className="absolute -top-2 -right-2 p-1.5 bg-red-600 hover:bg-red-500 text-white rounded-full transition-colors shadow-md"
                      title="Remove image"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div
                    onClick={triggerFileSelect}
                    className="w-28 h-28 rounded-full border-2 border-dashed border-neutral-200 dark:border-neutral-800 hover:border-brand-500 dark:hover:border-brand-500 cursor-pointer flex flex-col items-center justify-center bg-neutral-50/50 dark:bg-neutral-950/20 group transition-all"
                  >
                    <Upload className="w-6 h-6 text-neutral-400 group-hover:text-brand-500 transition-colors" />
                    <span className="text-[10px] font-semibold text-neutral-400 group-hover:text-brand-500 mt-1 uppercase">
                      Upload
                    </span>
                  </div>
                )}

                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/*"
                  className="hidden"
                />
              </div>
              <p className="text-[10px] text-neutral-400 dark:text-neutral-500">
                JPG, PNG, or WEBP (Max size: 2MB, optimized automatically)
              </p>
            </div>

            {/* General Fields inputs grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Name (Required) */}
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider flex items-center gap-1">
                  <User className="w-3.5 h-3.5" /> Full Name{" "}
                  <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="John Doe"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name)
                      setErrors((prev) => ({ ...prev, name: "" }));
                  }}
                  className={`input-field ${errors.name ? "border-red-500 focus:border-red-500 focus:ring-red-500/10" : ""}`}
                />
                {errors.name && (
                  <p className="text-xs font-medium text-red-500 mt-1">
                    {errors.name}
                  </p>
                )}
              </div>

              {/* Email */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5" /> Email Address
                </label>
                <input
                  type="email"
                  placeholder="john@company.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email)
                      setErrors((prev) => ({ ...prev, email: "" }));
                  }}
                  className={`input-field ${errors.email ? "border-red-500 focus:border-red-500 focus:ring-red-500/10" : ""}`}
                />
                {errors.email && (
                  <p className="text-xs font-medium text-red-500 mt-1">
                    {errors.email}
                  </p>
                )}
              </div>

              {/* Phone */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5" /> Phone Number
                </label>
                <input
                  type="tel"
                  placeholder="+1 (555) 000-0000"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="input-field"
                />
              </div>

              {/* Category */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider flex items-center gap-1">
                  <FolderHeart className="w-3.5 h-3.5" /> Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white/50 dark:bg-neutral-900/50 text-neutral-900 dark:text-white outline-none focus:border-brand-500 transition-all text-sm"
                >
                  {CATEGORIES.filter((cat) => cat !== "All").map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              {/* Favorite Status checkbox switch */}
              <div className="flex items-center gap-3 pt-5">
                <button
                  type="button"
                  onClick={() => setIsFavorite(!isFavorite)}
                  className={`p-2.5 rounded-xl border transition-colors flex items-center gap-2 text-sm font-medium ${
                    isFavorite
                      ? "border-amber-500/20 bg-amber-500/10 text-amber-500"
                      : "border-neutral-250 dark:border-neutral-850 hover:bg-neutral-100 dark:hover:bg-neutral-850 text-neutral-500 dark:text-neutral-450"
                  }`}
                >
                  <Star
                    className="w-4.5 h-4.5"
                    fill={isFavorite ? "currentColor" : "none"}
                  />
                  <span>
                    {isFavorite ? "Marked Favorite" : "Mark Favorite"}
                  </span>
                </button>
              </div>

              {/* Address */}
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> Physical Address
                </label>
                <input
                  type="text"
                  placeholder="Street name, City, State, ZIP"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="input-field"
                />
              </div>

              {/* Notes */}
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5" /> Notes / Description
                </label>
                <textarea
                  rows={4}
                  placeholder="Add details, background connection notes, context on how you met..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white/50 dark:bg-neutral-900/50 text-neutral-900 dark:text-white outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 placeholder-neutral-400 dark:placeholder-neutral-600 transition-all text-sm leading-relaxed"
                />
              </div>
            </div>

            {/* Footer Form buttons */}
            <div className="flex gap-4 justify-end pt-4 border-t border-neutral-100 dark:border-neutral-850">
              <button
                type="button"
                onClick={() => navigate(-1)}
                disabled={loading}
                className="px-5 py-2.5 bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 font-medium rounded-xl text-sm transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2.5 bg-brand-600 hover:bg-brand-500 text-white font-medium rounded-xl text-sm transition-all shadow-md shadow-brand-600/15 flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Save Contact</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ContactForm;
