// pages/PropertyDetails.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import './PropertyDetails.css';

function PropertyDetails({ user }) {
  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const { id } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    fetchProperty();
  }, [id]);

  const fetchProperty = async () => {
    try {
      const response = await axios.get(`http://localhost:5000/api/properties/${id}`);
      setProperty(response.data);
    } catch (error) {
      console.error('Error fetching property:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(price);
  };

  const nextImage = () => {
    if (property.images && property.images.length > 0) {
      setCurrentImageIndex((prev) => (prev + 1) % property.images.length);
    }
  };

  const prevImage = () => {
    if (property.images && property.images.length > 0) {
      setCurrentImageIndex((prev) => 
        prev === 0 ? property.images.length - 1 : prev - 1
      );
    }
  };

  if (loading) {
    return <div className="loading">Loading property details...</div>;
  }

  if (!property) {
    return (
      <div className="container" style={{ padding: '60px 20px', textAlign: 'center' }}>
        <h2>Property not found</h2>
        <button onClick={() => navigate(-1)} className="btn btn-primary">
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="property-details">
      <div className="container">
        <button onClick={() => navigate(-1)} className="back-btn">
          ← Back
        </button>

        <div className="details-grid">
          {/* Image Gallery */}
          <div className="image-section">
            {property.images && property.images.length > 0 ? (
              <>
                <div className="main-image">
                  <img 
                    src={`http://localhost:5000/uploads/${property.images[currentImageIndex]}`} 
                    alt={property.title}
                  />
                  {property.images.length > 1 && (
                    <>
                      <button className="image-nav prev" onClick={prevImage}>‹</button>
                      <button className="image-nav next" onClick={nextImage}>›</button>
                      <div className="image-counter">
                        {currentImageIndex + 1} / {property.images.length}
                      </div>
                    </>
                  )}
                </div>
                <div className="thumbnail-grid">
                  {property.images.map((img, idx) => (
                    <img
                      key={idx}
                      src={`http://localhost:5000/uploads/${img}`}
                      alt={`${property.title} ${idx + 1}`}
                      className={idx === currentImageIndex ? 'active' : ''}
                      onClick={() => setCurrentImageIndex(idx)}
                    />
                  ))}
                </div>
              </>
            ) : (
              <div className="no-image-large">No Images Available</div>
            )}

            {/* 3D Video */}
            {property.video3D && (
              <div className="video-section">
                <h3>🎥 3D Property Tour</h3>
                <video controls className="property-video">
                  <source src={`http://localhost:5000/uploads/${property.video3D}`} type="video/mp4" />
                  Your browser does not support the video tag.
                </video>
              </div>
            )}
          </div>

          {/* Property Information */}
          <div className="info-section">
            <div className="property-header">
              <div>
                <span className={`badge ${property.listingType}`}>
                  {property.listingType === 'rent' ? 'For Rent' : 'For Sale'}
                </span>
                <h1 className="property-title">{property.title}</h1>
                <p className="property-location">
                  📍 {property.address}, {property.city}, {property.state} - {property.zipCode}
                </p>
              </div>
              <div className="property-price-large">{formatPrice(property.price)}</div>
            </div>

            <div className="property-features">
              <div className="feature-item">
                <span className="feature-icon">🏠</span>
                <div>
                  <p className="feature-label">Type</p>
                  <p className="feature-value">{property.propertyType.charAt(0).toUpperCase() + property.propertyType.slice(1)}</p>
                </div>
              </div>
              {property.bedrooms && (
                <div className="feature-item">
                  <span className="feature-icon">🛏️</span>
                  <div>
                    <p className="feature-label">Bedrooms</p>
                    <p className="feature-value">{property.bedrooms}</p>
                  </div>
                </div>
              )}
              {property.bathrooms && (
                <div className="feature-item">
                  <span className="feature-icon">🚿</span>
                  <div>
                    <p className="feature-label">Bathrooms</p>
                    <p className="feature-value">{property.bathrooms}</p>
                  </div>
                </div>
              )}
              <div className="feature-item">
                <span className="feature-icon">📏</span>
                <div>
                  <p className="feature-label">Area</p>
                  <p className="feature-value">{property.area} {property.areaUnit}</p>
                </div>
              </div>
            </div>

            <div className="description-section">
              <h2>Description</h2>
              <p>{property.description}</p>
            </div>

            {property.amenities && property.amenities.length > 0 && (
              <div className="amenities-section">
                <h2>Amenities</h2>
                <div className="amenities-list">
                  {property.amenities.map((amenity, idx) => (
                    <span key={idx} className="amenity-tag">✓ {amenity}</span>
                  ))}
                </div>
              </div>
            )}

            <div className="owner-section">
              <h2>Contact Owner</h2>
              <div className="owner-info">
                <div className="owner-details">
                  <p><strong>Name:</strong> {property.ownerName}</p>
                  <p><strong>Email:</strong> {property.ownerEmail}</p>
                  <p><strong>Phone:</strong> {property.ownerPhone}</p>
                </div>
                <div className="contact-buttons">
                  <a href={`tel:${property.ownerPhone}`} className="btn btn-primary">
                    📞 Call Now
                  </a>
                  <a href={`mailto:${property.ownerEmail}`} className="btn btn-secondary">
                    ✉️ Email
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PropertyDetails;