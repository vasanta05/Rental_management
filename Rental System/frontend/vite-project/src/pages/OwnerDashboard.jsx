// pages/OwnerDashboard.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './OwnerDashboard.css';

function OwnerDashboard({ user }) {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingProperty, setEditingProperty] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    propertyType: 'house',
    listingType: 'rent',
    price: '',
    address: '',
    city: '',
    state: '',
    zipCode: '',
    country: 'India',
    bedrooms: '',
    bathrooms: '',
    area: '',
    areaUnit: 'sqft',
    amenities: []
  });
  const [images, setImages] = useState([]);
  const [video3D, setVideo3D] = useState(null);
  const navigate = useNavigate();

  const amenitiesList = [
    'Parking', 'Swimming Pool', 'Gym', 'Garden', 'Balcony', 
    'Elevator', 'Security', 'Power Backup', 'Wi-Fi', 'AC'
  ];

  useEffect(() => {
    fetchProperties();
  }, []);

  const fetchProperties = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:5000/api/properties/owner/my-properties', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setProperties(response.data);
    } catch (error) {
      console.error('Error fetching properties:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleAmenityToggle = (amenity) => {
    setFormData(prev => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter(a => a !== amenity)
        : [...prev.amenities, amenity]
    }));
  };

  const handleImageChange = (e) => {
    setImages(Array.from(e.target.files));
  };

  const handleVideoChange = (e) => {
    setVideo3D(e.target.files[0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const data = new FormData();
    Object.keys(formData).forEach(key => {
      if (key === 'amenities') {
        data.append(key, JSON.stringify(formData[key]));
      } else {
        data.append(key, formData[key]);
      }
    });

    images.forEach(image => {
      data.append('images', image);
    });

    if (video3D) {
      data.append('video3D', video3D);
    }

    try {
      const token = localStorage.getItem('token');
      if (editingProperty) {
        await axios.put(
          `http://localhost:5000/api/properties/${editingProperty._id}`,
          data,
          { headers: { Authorization: `Bearer ${token}` } }
        );
      } else {
        await axios.post(
          'http://localhost:5000/api/properties',
          data,
          { headers: { Authorization: `Bearer ${token}` } }
        );
      }

      fetchProperties();
      closeModal();
    } catch (error) {
      console.error('Error saving property:', error);
      alert('Error saving property. Please try again.');
    }
  };

  const handleEdit = (property) => {
    setEditingProperty(property);
    setFormData({
      title: property.title,
      description: property.description,
      propertyType: property.propertyType,
      listingType: property.listingType,
      price: property.price,
      address: property.address,
      city: property.city,
      state: property.state,
      zipCode: property.zipCode,
      country: property.country,
      bedrooms: property.bedrooms || '',
      bathrooms: property.bathrooms || '',
      area: property.area,
      areaUnit: property.areaUnit,
      amenities: property.amenities || []
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this property?')) return;

    try {
      const token = localStorage.getItem('token');
      await axios.delete(`http://localhost:5000/api/properties/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchProperties();
    } catch (error) {
      console.error('Error deleting property:', error);
      alert('Error deleting property. Please try again.');
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingProperty(null);
    setFormData({
      title: '',
      description: '',
      propertyType: 'house',
      listingType: 'rent',
      price: '',
      address: '',
      city: '',
      state: '',
      zipCode: '',
      country: 'India',
      bedrooms: '',
      bathrooms: '',
      area: '',
      areaUnit: 'sqft',
      amenities: []
    });
    setImages([]);
    setVideo3D(null);
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(price);
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="owner-dashboard">
      <div className="dashboard-header">
        <div className="container">
          <h1>Welcome, {user.name}!</h1>
          <p>Manage your property listings</p>
        </div>
      </div>

      <div className="dashboard-content container">
        <div className="dashboard-actions">
          <button onClick={() => setShowModal(true)} className="btn btn-primary">
            + Add New Property
          </button>
        </div>

        <div className="stats-section">
          <div className="stat-card">
            <div className="stat-icon">🏠</div>
            <div className="stat-info">
              <h3>{properties.length}</h3>
              <p>Total Properties</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">✅</div>
            <div className="stat-info">
              <h3>{properties.filter(p => p.status === 'available').length}</h3>
              <p>Available</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">🔑</div>
            <div className="stat-info">
              <h3>{properties.filter(p => p.status === 'rented').length}</h3>
              <p>Rented</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">💰</div>
            <div className="stat-info">
              <h3>{properties.filter(p => p.status === 'sold').length}</h3>
              <p>Sold</p>
            </div>
          </div>
        </div>

        <h2 className="section-title">My Properties</h2>
        {properties.length === 0 ? (
          <div className="no-properties">
            <p>You haven't listed any properties yet.</p>
            <button onClick={() => setShowModal(true)} className="btn btn-primary">
              List Your First Property
            </button>
          </div>
        ) : (
          <div className="properties-grid">
            {properties.map(property => (
              <div key={property._id} className="property-card">
                <div className="property-image">
                  {property.images && property.images.length > 0 ? (
                    <img 
                      src={`http://localhost:5000/uploads/${property.images[0]}`} 
                      alt={property.title}
                    />
                  ) : (
                    <div className="no-image">No Image</div>
                  )}
                  <span className={`status-badge ${property.status}`}>
                    {property.status}
                  </span>
                </div>
                
                <div className="property-content">
                  <h3 className="property-title">{property.title}</h3>
                  <p className="property-location">📍 {property.city}, {property.state}</p>
                  <p className="property-type">
                    🏠 {property.propertyType} • {property.listingType === 'rent' ? 'For Rent' : 'For Sale'}
                  </p>
                  <div className="property-price">{formatPrice(property.price)}</div>
                  
                  <div className="property-actions">
                    <button onClick={() => navigate(`/property/${property._id}`)} className="btn btn-outline btn-sm">
                      View
                    </button>
                    <button onClick={() => handleEdit(property)} className="btn btn-secondary btn-sm">
                      Edit
                    </button>
                    <button onClick={() => handleDelete(property._id)} className="btn btn-danger btn-sm">
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Property Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingProperty ? 'Edit Property' : 'Add New Property'}</h2>
              <button className="close-btn" onClick={closeModal}>&times;</button>
            </div>
            
            <form onSubmit={handleSubmit} className="property-form">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Property Title *</label>
                  <input
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={handleInputChange}
                    className="form-input"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Description *</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  className="form-textarea"
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Property Type *</label>
                  <select
                    name="propertyType"
                    value={formData.propertyType}
                    onChange={handleInputChange}
                    className="form-select"
                    required
                  >
                    <option value="house">House</option>
                    <option value="apartment">Apartment</option>
                    <option value="condo">Condo</option>
                    <option value="villa">Villa</option>
                    <option value="land">Land</option>
                    <option value="agriculture">Agriculture</option>
                    <option value="commercial">Commercial</option>
                    <option value="studio">Studio</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Listing Type *</label>
                  <select
                    name="listingType"
                    value={formData.listingType}
                    onChange={handleInputChange}
                    className="form-select"
                    required
                  >
                    <option value="rent">For Rent</option>
                    <option value="sale">For Sale</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Price (₹) *</label>
                  <input
                    type="number"
                    name="price"
                    value={formData.price}
                    onChange={handleInputChange}
                    className="form-input"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Address *</label>
                <input
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  className="form-input"
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">City *</label>
                  <input
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleInputChange}
                    className="form-input"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">State *</label>
                  <input
                    type="text"
                    name="state"
                    value={formData.state}
                    onChange={handleInputChange}
                    className="form-input"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">ZIP Code *</label>
                  <input
                    type="text"
                    name="zipCode"
                    value={formData.zipCode}
                    onChange={handleInputChange}
                    className="form-input"
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Bedrooms</label>
                  <input
                    type="number"
                    name="bedrooms"
                    value={formData.bedrooms}
                    onChange={handleInputChange}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Bathrooms</label>
                  <input
                    type="number"
                    name="bathrooms"
                    value={formData.bathrooms}
                    onChange={handleInputChange}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Area *</label>
                  <input
                    type="number"
                    name="area"
                    value={formData.area}
                    onChange={handleInputChange}
                    className="form-input"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Unit *</label>
                  <select
                    name="areaUnit"
                    value={formData.areaUnit}
                    onChange={handleInputChange}
                    className="form-select"
                  >
                    <option value="sqft">Sq. Ft.</option>
                    <option value="sqm">Sq. M.</option>
                    <option value="acres">Acres</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Amenities</label>
                <div className="amenities-grid">
                  {amenitiesList.map(amenity => (
                    <label key={amenity} className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={formData.amenities.includes(amenity)}
                        onChange={() => handleAmenityToggle(amenity)}
                      />
                      <span>{amenity}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Property Images (Max 10)</label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageChange}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label className="form-label">3D Tour Video (Optional)</label>
                <input
                  type="file"
                  accept="video/*"
                  onChange={handleVideoChange}
                  className="form-input"
                />
              </div>

              <div className="modal-actions">
                <button type="button" onClick={closeModal} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingProperty ? 'Update Property' : 'Add Property'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default OwnerDashboard;