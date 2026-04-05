import React, { useState } from "react";
import api from "../config/api";
import { useNavigate } from "react-router-dom";
import "./AdminAddLaptop.css";

const AdminAddLaptop = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    brand: "",
    model: "",
    specs: "",
    price: "",
    description: "",
    videoUrl: ""
  });
  
  // Multiple images state
  const [images, setImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // Handle image file selection
  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    
    if (images.length + files.length > 5) {
      setMessage({ type: "error", text: "Maximum 5 images allowed!" });
      return;
    }

    // Add new files
    const newImages = [...images, ...files];
    setImages(newImages);

    // Generate previews
    files.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreviews(prev => [...prev, reader.result]);
      };
      reader.readAsDataURL(file);
    });
  };

  // Remove image from preview
  const removeImage = (index) => {
    const newImages = images.filter((_, i) => i !== index);
    const newPreviews = imagePreviews.filter((_, i) => i !== index);
    setImages(newImages);
    setImagePreviews(newPreviews);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: "", text: "" });

    try {
      // Create FormData for file upload
      const formData = new FormData();
      formData.append("brand", form.brand);
      formData.append("model", form.model);
      formData.append("specs", form.specs);
      formData.append("price", form.price);
      formData.append("description", form.description || "");
      formData.append("videoUrl", form.videoUrl || "");
      
      // Append each image file
      images.forEach((image) => {
        formData.append("images", image);
      });

      await api.post("/laptops", formData, {
        headers: {
          "Content-Type": "multipart/form-data"
        }
      });

      setMessage({ type: "success", text: "Laptop added successfully!" });
      setForm({ brand: "", model: "", specs: "", price: "", description: "", videoUrl: "" });
      setImages([]);
      setImagePreviews([]);
    } catch (err) {
      console.error("Error adding laptop:", err);
      setMessage({ type: "error", text: "Error adding laptop. Please try again." });
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    navigate("/admin/dashboard");
  };

  return (
    <div className="add-laptop-page">
      <div className="add-laptop-container">
        <div className="page-header">
          <button className="back-btn" onClick={handleBack}>
            ← Back to Dashboard
          </button>
          <h1>Add New Laptop</h1>
        </div>

        <div className="form-card">
          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="brand">{"Brand"}</label>
                <select
                  id="brand"
                  name="brand"
                  value={form.brand}
                  onChange={handleChange}
                  required
                  aria-label="Brand"
                >
                  <option value="">{"Select Brand"}</option>
                  <option value="apple">{"Apple"}</option>
                  <option value="dell">{"Dell"}</option>
                  <option value="lenovo">{"Lenovo"}</option>
                  <option value="hp">{"HP"}</option>
                  <option value="asus">{"Asus"}</option>
                  <option value="acer">{"Acer"}</option>
                  <option value="microsoft">{"Microsoft"}</option>
                  <option value="other">{"Other"}</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="model">{"Model"}</label>
                <input
                  type="text"
                  id="model"
                  name="model"
                  placeholder="e.g., MacBook Pro 14-inch"
                  value={form.model}
                  onChange={handleChange}
                  required
                  aria-label="Model"
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="specs">{"Specifications"}</label>
              <textarea
                id="specs"
                name="specs"
                placeholder="e.g., M3 Pro chip, 18GB RAM, 512GB SSD"
                value={form.specs}
                onChange={handleChange}
                required
                rows="3"
                aria-label="Specifications"
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="price">{"Price ($)"}</label>
                <input
                  type="number"
                  id="price"
                  name="price"
                  placeholder="e.g., 1999"
                  value={form.price}
                  onChange={handleChange}
                  required
                  min="0"
                  aria-label="Price"
                />
              </div>

              <div className="form-group">
                <label htmlFor="videoUrl">{"Product Video URL (Optional)"}</label>
                <input
                  type="text"
                  id="videoUrl"
                  name="videoUrl"
                  placeholder="YouTube or direct video link"
                  value={form.videoUrl}
                  onChange={handleChange}
                  aria-label="Product Video URL"
                />
              </div>
            </div>

            {/* Multiple Image Upload */}
            <div className="form-group">
              <label htmlFor="images">{"Product Images (Max 5)"}</label>
              <div className="image-upload-container">
                <input
                  type="file"
                  id="images"
                  name="images"
                  accept="image/*"
                  multiple
                  onChange={handleImageChange}
                  className="image-input"
                />
                <label htmlFor="images" className="image-upload-label">
                  <span className="upload-icon">📷</span>
                  <span>{"Click to select images"}</span>
                  <span className="upload-hint">{"PNG, JPG, GIF up to 5MB each"}</span>
                </label>
              </div>
              
              {/* Image Previews */}
              {imagePreviews.length > 0 && (
                <div className="image-previews">
                  {imagePreviews.map((preview, index) => (
                    <div key={index} className="image-preview-item">
                      <img src={preview} alt={`Preview ${index + 1}`} />
                      <button 
                        type="button" 
                        className="remove-image-btn"
                        onClick={() => removeImage(index)}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
              
              <div className="image-count">
                {images.length}/5 images selected
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="description">{"Description"}</label>
              <textarea
                id="description"
                name="description"
                placeholder="Enter a detailed description of the laptop..."
                value={form.description}
                onChange={handleChange}
                rows="4"
                aria-label="Description"
              />
            </div>

            {message.text && (
              <div className={`message ${message.type}`}>
                {message.text}
              </div>
            )}

            <button type="submit" className="submit-btn" disabled={loading}>
              {loading ? "Adding Laptop..." : "Add Laptop"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AdminAddLaptop;
