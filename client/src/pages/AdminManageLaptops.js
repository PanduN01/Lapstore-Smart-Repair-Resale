import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../config/api";
import "./AdminManageLaptops.css";

const BACKEND_URL = "http://localhost:5000";

const AdminManageLaptops = () => {
  const navigate = useNavigate();
  const [laptops, setLaptops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [brandFilter, setBrandFilter] = useState("all");
  const [selectedLaptop, setSelectedLaptop] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    brand: "",
    model: "",
    specs: "",
    price: "",
    description: "",
    videoUrl: "",
    images: []
  });
  const [newImages, setNewImages] = useState([]);
  const [newImagePreviews, setNewImagePreviews] = useState([]);

  useEffect(() => {
    fetchLaptops();
  }, []);

  const fetchLaptops = async () => {
    try {
      console.log("Fetching laptops from API...");
      const response = await api.get("/laptops");
      console.log("API Response:", response.data);
      setLaptops(response.data);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching laptops:", error);
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this laptop?")) {
      return;
    }

    try {
      await api.delete(`/laptops/${id}`);
      setLaptops(laptops.filter(laptop => laptop._id !== id));
      alert("Laptop deleted successfully");
    } catch (error) {
      console.error("Error deleting laptop:", error);
      alert("Failed to delete laptop");
    }
  };

  const handleEdit = (laptop) => {
    setSelectedLaptop(laptop);
    // Get images array - support both new format and legacy imageUrl
    const images = laptop.images && laptop.images.length > 0 
      ? laptop.images 
      : (laptop.imageUrl ? [laptop.imageUrl] : []);
    
    setEditForm({
      brand: laptop.brand,
      model: laptop.model,
      specs: laptop.specs,
      price: laptop.price,
      description: laptop.description || "",
      videoUrl: laptop.videoUrl || "",
      images: images
    });
    setNewImages([]);
    setNewImagePreviews([]);
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    try {
      const formData = new FormData();
      formData.append("brand", editForm.brand);
      formData.append("model", editForm.model);
      formData.append("specs", editForm.specs);
      formData.append("price", editForm.price);
      formData.append("description", editForm.description || "");
      formData.append("videoUrl", editForm.videoUrl || "");
      formData.append("images", JSON.stringify(editForm.images));
      
      // Add new images
      newImages.forEach((image) => {
        formData.append("images", image);
      });

      const response = await api.put(
        `/laptops/${selectedLaptop._id}`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data"
          }
        }
      );
      
      setLaptops(laptops.map(laptop => 
        laptop._id === selectedLaptop._id ? response.data : laptop
      ));
      setIsModalOpen(false);
      setSelectedLaptop(null);
      setNewImages([]);
      setNewImagePreviews([]);
      alert("Laptop updated successfully");
    } catch (error) {
      console.error("Error updating laptop:", error);
      alert("Failed to update laptop");
    }
  };

  const handleChange = (e) => {
    setEditForm({
      ...editForm,
      [e.target.name]: e.target.value
    });
  };

  // Handle new image selection
  const handleNewImageChange = (e) => {
    const files = Array.from(e.target.files);
    if (editForm.images.length + newImages.length + files.length > 5) {
      alert("Maximum 5 images allowed!");
      return;
    }

    const updatedNewImages = [...newImages, ...files];
    setNewImages(updatedNewImages);

    files.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewImagePreviews(prev => [...prev, reader.result]);
      };
      reader.readAsDataURL(file);
    });
  };

  // Remove existing image
  const removeExistingImage = (index) => {
    const updatedImages = editForm.images.filter((_, i) => i !== index);
    setEditForm({ ...editForm, images: updatedImages });
  };

  // Remove new image preview
  const removeNewImage = (index) => {
    const updatedNewImages = newImages.filter((_, i) => i !== index);
    const updatedPreviews = newImagePreviews.filter((_, i) => i !== index);
    setNewImages(updatedNewImages);
    setNewImagePreviews(updatedPreviews);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedLaptop(null);
    setNewImages([]);
    setNewImagePreviews([]);
  };

  // Helper to get full image URL
  const getImageUrl = (img) => {
    if (!img) return null;
    
    // If already a full URL (http/https), return as is
    if (img.startsWith('http://') || img.startsWith('https://')) {
      return img;
    }
    
    // If it's a local upload path, prepend backend URL
    if (img.startsWith('/uploads/')) {
      return `${BACKEND_URL}${img}`;
    }
    if (img.startsWith('uploads/')) {
      return `${BACKEND_URL}/${img}`;
    }
    
    // Fallback: prepend backend URL
    return `${BACKEND_URL}/${img}`;
  };

  // Get unique brands for filter
  const brands = ["all", ...new Set(laptops.map(laptop => laptop.brand))];

  // Filter laptops
  const filteredLaptops = laptops.filter(laptop => {
    const matchesSearch = 
      laptop.model.toLowerCase().includes(searchQuery.toLowerCase()) ||
      laptop.brand.toLowerCase().includes(searchQuery.toLowerCase()) ||
      laptop.specs.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesBrand = brandFilter === "all" || laptop.brand === brandFilter;
    return matchesSearch && matchesBrand;
  });

  // Get stats
  const totalLaptops = laptops.length;
  const laptopsByBrand = laptops.reduce((acc, laptop) => {
    acc[laptop.brand] = (acc[laptop.brand] || 0) + 1;
    return acc;
  }, {});

  if (loading) {
    return (
      <div className="laptop-loading-container">
        <div className="laptop-loading-spinner"></div>
        <p>Loading laptops...</p>
      </div>
    );
  }

  // Helper to get display image
  const getDisplayImage = (laptop) => {
    // First check new images array
    if (laptop.images && laptop.images.length > 0) {
      return getImageUrl(laptop.images[0]);
    }
    // Fallback to legacy imageUrl
    if (laptop.imageUrl) {
      return getImageUrl(laptop.imageUrl);
    }
    return null;
  };

  return (
    <div className="laptop-management-container">
      {/* Header Section */}
      <header className="laptop-header">
        <div className="laptop-header-left">
          <button 
            className="back-button"
            onClick={() => navigate("/admin/dashboard")}
          >
            ← Back
          </button>
          <h1>Manage Laptops</h1>
        </div>
        <button 
          className="add-laptop-button"
          onClick={() => navigate("/admin/add-laptop")}
        >
          + Add New Laptop
        </button>
      </header>

      {/* Stats Cards */}
      <div className="laptop-stats">
        <div className="stat-card">
          <div className="stat-icon total-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
              <line x1="8" y1="21" x2="16" y2="21"></line>
              <line x1="12" y1="17" x2="12" y2="21"></line>
            </svg>
          </div>
          <div className="stat-info">
            <span className="stat-value">{totalLaptops}</span>
            <span className="stat-label">Total Laptops</span>
          </div>
        </div>
        {Object.entries(laptopsByBrand).slice(0, 4).map(([brand, count]) => (
          <div key={brand} className="stat-card">
            <div className="stat-icon brand-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
                <line x1="8" y1="21" x2="16" y2="21"></line>
                <line x1="12" y1="17" x2="12" y2="21"></line>
              </svg>
            </div>
            <div className="stat-info">
              <span className="stat-value">{count}</span>
              <span className="stat-label">{brand}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Search and Filter Section */}
      <div className="laptop-filters">
        <div className="search-box">
          <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"></circle>
            <path d="m21 21-4.35-4.35"></path>
          </svg>
          <input
            type="text"
            placeholder="Search laptops by name, brand, or specs..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
        </div>
        <div className="filter-dropdown">
          <select 
            value={brandFilter} 
            onChange={(e) => setBrandFilter(e.target.value)}
            className="brand-select"
          >
            {brands.map(brand => (
              <option key={brand} value={brand}>
                {brand === "all" ? "All Brands" : brand}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Results Count */}
      <div className="results-info">
        <span>Showing {filteredLaptops.length} of {totalLaptops} laptops</span>
      </div>

      {/* Laptop Grid */}
      <div className="laptop-grid">
        {filteredLaptops.length === 0 ? (
          <div className="no-laptops">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
              <line x1="8" y1="21" x2="16" y2="21"></line>
              <line x1="12" y1="17" x2="12" y2="21"></line>
            </svg>
            <h3>No laptops found</h3>
            <p>Try adjusting your search or filter criteria</p>
          </div>
        ) : (
          filteredLaptops.map((laptop) => {
            const displayImage = getDisplayImage(laptop);
            return (
              <div key={laptop._id} className="laptop-card">
                <div className="laptop-image-container">
                  {displayImage ? (
                    <img 
                      src={displayImage} 
                      alt={laptop.model}
                      className="laptop-image"
                    />
                  ) : (
                    <div className="laptop-image-placeholder">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
                        <line x1="8" y1="21" x2="16" y2="21"></line>
                        <line x1="12" y1="17" x2="12" y2="21"></line>
                      </svg>
                    </div>
                  )}
                  <span className="laptop-brand-badge">{laptop.brand}</span>
                  {/* Show image count badge */}
                  {(laptop.images && laptop.images.length > 1) && (
                    <span className="image-count-badge">
                      📷 {laptop.images.length}
                    </span>
                  )}
                </div>
                <div className="laptop-info">
                  <h3 className="laptop-model">{laptop.model}</h3>
                  <p className="laptop-specs">{laptop.specs}</p>
                  <div className="laptop-price">₹{laptop.price?.toLocaleString()}</div>
                </div>
                <div className="laptop-actions">
                  <button 
                    className="edit-button"
                    onClick={() => handleEdit(laptop)}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                    </svg>
                    Edit
                  </button>
                  <button 
                    className="delete-button"
                    onClick={() => handleDelete(laptop._id)}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="3 6 5 6 21 6"></polyline>
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                    </svg>
                    Delete
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Edit Modal */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content edit-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Edit Laptop</h2>
              <button className="close-modal" onClick={closeModal}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label>{"Brand"}</label>
                  <input
                    type="text"
                    name="brand"
                    value={editForm.brand}
                    onChange={handleChange}
                    className="form-input"
                    aria-label="Brand"
                  />
                </div>
                <div className="form-group">
                  <label>{"Model"}</label>
                  <input
                    type="text"
                    name="model"
                    value={editForm.model}
                    onChange={handleChange}
                    className="form-input"
                    aria-label="Model"
                  />
                </div>
              </div>
              
              <div className="form-group">
                <label>{"Specs"}</label>
                <textarea
                  name="specs"
                  value={editForm.specs}
                  onChange={handleChange}
                  className="form-input"
                  rows="3"
                  aria-label="Specs"
                />
              </div>
              
              <div className="form-row">
                <div className="form-group">
                  <label>{"Price (₹)"}</label>
                  <input
                    type="number"
                    name="price"
                    value={editForm.price}
                    onChange={handleChange}
                    className="form-input"
                    aria-label="Price"
                  />
                </div>
                <div className="form-group">
                  <label>{"Video URL (Optional)"}</label>
                  <input
                    type="text"
                    name="videoUrl"
                    value={editForm.videoUrl}
                    onChange={handleChange}
                    className="form-input"
                    placeholder="YouTube or video link"
                    aria-label="Video URL"
                  />
                </div>
              </div>

              {/* Existing Images */}
              <div className="form-group">
                <label>{`Current Images (${editForm.images.length}/5)`}</label>
                <div className="edit-image-previews">
                  {editForm.images.map((img, index) => (
                    <div key={index} className="edit-image-item">
                      <img 
                        src={getImageUrl(img)} 
                        alt={`Laptop ${index + 1}`} 
                      />
                      <button 
                        type="button"
                        className="remove-edit-image"
                        onClick={() => removeExistingImage(index)}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Add New Images */}
              <div className="form-group">
                <label>{"Add More Images"}</label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleNewImageChange}
                  className="form-input"
                  id="edit-new-images"
                  aria-label="Add More Images"
                />
                <label htmlFor="edit-new-images" className="file-input-label">
                  {"📷 Click to add images"}
                </label>
                
                {/* New image previews */}
                {newImagePreviews.length > 0 && (
                  <div className="edit-image-previews">
                    {newImagePreviews.map((preview, index) => (
                      <div key={`new-${index}`} className="edit-image-item">
                        <img src={preview} alt={`New ${index + 1}`} />
                        <button 
                          type="button"
                          className="remove-edit-image"
                          onClick={() => removeNewImage(index)}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="form-group">
                <label>{"Description"}</label>
                <textarea
                  name="description"
                  value={editForm.description}
                  onChange={handleChange}
                  className="form-input"
                  rows="3"
                  aria-label="Description"
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="cancel-button" onClick={closeModal}>{"Cancel"}</button>
              <button className="save-button" onClick={handleSave}>{"Save Changes"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminManageLaptops;
