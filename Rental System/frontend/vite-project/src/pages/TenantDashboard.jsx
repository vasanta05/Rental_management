// pages/TenantDashboard.jsx
import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import './TenantDashboard.css';

function TenantDashboard({ user }) {
  const [properties, setProperties] = useState([]);
  const [filteredProperties, setFilteredProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    propertyType: '',
    listingType: '',
    city: '',
    minPrice: '',
    maxPrice: ''
  });
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const propertyTypes = [
    { value: '', label: 'All Types' },
    { value: 'house', label: 'House' },
    { value: 'apartment', label: 'Apartment' },
    { value: 'condo', label: 'Condo' },
    { value: 'villa', label: 'Villa' },
    { value: 'land', label: 'Land' },
    { value: 'agriculture', label: 'Agriculture' },
    { value: 'commercial', label: 'Commercial' },
    { value: 'studio', label: 'Studio' }
  ];

  useEffect(() => {
    fetchProperties();
    
    // Apply URL parameters
    const cityParam = searchParams.get('city');
    const typeParam = searchParams.get('type');
    
    if (cityParam || typeParam) {
      setFilters(prev => ({
        ...prev,
        city: cityParam || '',
        propertyType: typeParam || ''
      }));
    }
  }, [searchParams]);

  useEffect(() => {
    applyFilters();
  }, [properties, filters]);

  const fetchProperties = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/properties');
      setProperties(response.data);
    } catch (error) {
      console.error('Error fetching properties:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...properties];

    if (filters.propertyType) {
      filtered = filtered.filter(p => p.propertyType === filters.propertyType);
    }

    if (filters.listingType) {
      filtered = filtered.filter(p => p.listingType === filters.listingType);
    }

    if (filters.city) {
      filtered = filtered.filter(p => 
        p.city.toLowerCase().includes(filters.city.toLowerCase())
      );
    }

    if (filters.minPrice) {
      filtered = filtered.filter(p => p.price >= Number(filters.minPrice));
    }

    if (filters.maxPrice) {
      filtered = filtered.filter(p => p.price <= Number(filters.maxPrice));
    }

    setFilteredProperties(filtered);
  };

  const handleFilterChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  const resetFilters = () => {
    setFilters({
      propertyType: '',
      listingType: '',
      city: '',
      minPrice: '',
      maxPrice: ''
    });
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(price);
  };

  if (loading) {
    return <div className="loading">Loading properties...</div>;
  }

  return (
    <div className="tenant-dashboard">
      <div className="dashboard-header">
        <div className="container">
          <h1>Welcome, {user.name}!</h1>
          <p>Browse available properties and find your dream home</p>
        </div>
      </div>

      <div className="dashboard-content container">
        {/* Filters Section */}
        <div className="filters-section">
          <h2>Filter Properties</h2>
          <div className="filters-grid">
            <div className="form-group">
              <label className="form-label">Property Type</label>
              <select
                name="propertyType"
                value={filters.propertyType}
                onChange={handleFilterChange}
                className="form-select"
              >
                {propertyTypes.map(type => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Listing Type</label>
              <select
                name="listingType"
                value={filters.listingType}
                onChange={handleFilterChange}
                className="form-select"
              >
                <option value="">All</option>
                <option value="rent">For Rent</option>
                <option value="sale">For Sale</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">City</label>
              <input
                type="text"
                name="city"
                value={filters.city}
                onChange={handleFilterChange}
                className="form-input"
                placeholder="Enter city name"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Min Price</label>
              <input
                type="number"
                name="minPrice"
                value={filters.minPrice}
                onChange={handleFilterChange}
                className="form-input"
                placeholder="Min price"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Max Price</label>
              <input
                type="number"
                name="maxPrice"
                value={filters.maxPrice}
                onChange={handleFilterChange}
                className="form-input"
                placeholder="Max price"
              />
            </div>

            <div className="form-group">
              <button onClick={resetFilters} className="btn btn-secondary" style={{ marginTop: '26px' }}>
                Reset Filters
              </button>
            </div>
          </div>
        </div>

        {/* Properties Grid */}
        <div className="properties-section">
          <h2>Available Properties ({filteredProperties.length})</h2>
          
          {filteredProperties.length === 0 ? (
            <div className="no-properties">
              <p>No properties found matching your criteria</p>
            </div>
          ) : (
            <div className="properties-grid">
              {filteredProperties.map(property => (
                <div key={property._id} className="property-card" onClick={() => navigate(`/property/${property._id}`)}>
                  <div className="property-image">
                    {property.images && property.images.length > 0 ? (
                      <img 
                        src={`http://localhost:5000/uploads/${property.images[0]}`} 
                        alt={property.title}
                      />
                    ) : (
                      <div className="no-image">No Image</div>
                    )}
                    <span className={`property-badge ${property.listingType}`}>
                      {property.listingType === 'rent' ? 'For Rent' : 'For Sale'}
                    </span>
                  </div>
                  
                  <div className="property-content">
                    <h3 className="property-title">{property.title}</h3>
                    <p className="property-location">
                      📍 {property.address}, {property.city}
                    </p>
                    <p className="property-type">
                      🏠 {property.propertyType.charAt(0).toUpperCase() + property.propertyType.slice(1)}
                    </p>
                    
                    <div className="property-details">
                      {property.bedrooms && (
                        <span>🛏️ {property.bedrooms} Beds</span>
                      )}
                      {property.bathrooms && (
                        <span>🚿 {property.bathrooms} Baths</span>
                      )}
                      <span>📏 {property.area} {property.areaUnit}</span>
                    </div>
                    
                    <div className="property-footer">
                      <div className="property-price">{formatPrice(property.price)}</div>
                      <button className="btn btn-primary btn-sm">View Details</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default TenantDashboard;