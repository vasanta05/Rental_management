// server.js - Complete Backend (ES Module)
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

// Create uploads directory if it doesn't exist
if (!fs.existsSync('uploads')) {
  fs.mkdirSync('uploads');
}

// MongoDB Connection
mongoose.connect('mongodb://localhost:27017/realEstateDB', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('MongoDB Connected'))
.catch(err => console.log(err));

// JWT Secret
const JWT_SECRET = 'your_jwt_secret_key_change_in_production';

// Multer Configuration for File Upload
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 50000000 } // 50MB limit
});

// User Schema
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  phone: { type: String, required: true },
  role: { type: String, enum: ['tenant', 'owner'], required: true },
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);

// Property Schema
const propertySchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  ownerName: { type: String, required: true },
  ownerEmail: { type: String, required: true },
  ownerPhone: { type: String, required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  propertyType: { 
    type: String, 
    enum: ['house', 'apartment', 'condo', 'villa', 'land', 'agriculture', 'commercial', 'studio'],
    required: true 
  },
  listingType: { type: String, enum: ['rent', 'sale'], required: true },
  price: { type: Number, required: true },
  address: { type: String, required: true },
  city: { type: String, required: true },
  state: { type: String, required: true },
  zipCode: { type: String, required: true },
  country: { type: String, required: true },
  bedrooms: { type: Number },
  bathrooms: { type: Number },
  area: { type: Number, required: true },
  areaUnit: { type: String, default: 'sqft' },
  amenities: [String],
  images: [String],
  video3D: { type: String },
  status: { type: String, enum: ['available', 'rented', 'sold'], default: 'available' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const Property = mongoose.model('Property', propertySchema);

// Feedback Schema
const feedbackSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  name: { type: String, required: true },
  email: { type: String, required: true },
  subject: { type: String, required: true },
  message: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

const Feedback = mongoose.model('Feedback', feedbackSchema);

// Auth Middleware
const authMiddleware = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ message: 'No authentication token, access denied' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId;
    req.userRole = decoded.role;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Token is not valid' });
  }
};

// Owner Middleware
const ownerMiddleware = (req, res, next) => {
  if (req.userRole !== 'owner') {
    return res.status(403).json({ message: 'Access denied. Only owners can perform this action.' });
  }
  next();
};

// ==================== AUTH ROUTES ====================

// Register
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, phone, role } = req.body;

    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const user = new User({
      name,
      email,
      password: hashedPassword,
      phone,
      role
    });

    await user.save();

    // Create token
    const token = jwt.sign(
      { userId: user._id, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check if user exists
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Create token
    const token = jwt.sign(
      { userId: user._id, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get Current User
app.get('/api/auth/me', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('-password');
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// ==================== PROPERTY ROUTES ====================

// Create Property (Owner only)
app.post('/api/properties', authMiddleware, ownerMiddleware, upload.fields([
  { name: 'images', maxCount: 10 },
  { name: 'video3D', maxCount: 1 }
]), async (req, res) => {
  try {
    const owner = await User.findById(req.userId);
    
    const propertyData = {
      ...req.body,
      ownerId: req.userId,
      ownerName: owner.name,
      ownerEmail: owner.email,
      ownerPhone: owner.phone,
      amenities: req.body.amenities ? JSON.parse(req.body.amenities) : []
    };

    if (req.files.images) {
      propertyData.images = req.files.images.map(file => file.filename);
    }

    if (req.files.video3D) {
      propertyData.video3D = req.files.video3D[0].filename;
    }

    const property = new Property(propertyData);
    await property.save();

    res.status(201).json(property);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get All Properties (with filters)
app.get('/api/properties', async (req, res) => {
  try {
    const { propertyType, listingType, city, minPrice, maxPrice, status, search } = req.query;
    
    let query = {};

    if (propertyType) query.propertyType = propertyType;
    if (listingType) query.listingType = listingType;
    if (city) query.city = new RegExp(city, 'i');
    if (status) query.status = status;
    else query.status = 'available'; // Default to available properties

    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    if (search) {
      query.$or = [
        { title: new RegExp(search, 'i') },
        { description: new RegExp(search, 'i') },
        { address: new RegExp(search, 'i') },
        { city: new RegExp(search, 'i') }
      ];
    }

    const properties = await Property.find(query).sort({ createdAt: -1 });
    res.json(properties);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get Property by ID
app.get('/api/properties/:id', async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }
    res.json(property);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get Owner's Properties
app.get('/api/properties/owner/my-properties', authMiddleware, ownerMiddleware, async (req, res) => {
  try {
    const properties = await Property.find({ ownerId: req.userId }).sort({ createdAt: -1 });
    res.json(properties);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Update Property (Owner only)
app.put('/api/properties/:id', authMiddleware, ownerMiddleware, upload.fields([
  { name: 'images', maxCount: 10 },
  { name: 'video3D', maxCount: 1 }
]), async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);

    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }

    if (property.ownerId.toString() !== req.userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const updateData = { ...req.body, updatedAt: Date.now() };

    if (req.body.amenities && typeof req.body.amenities === 'string') {
      updateData.amenities = JSON.parse(req.body.amenities);
    }

    if (req.files?.images) {
      updateData.images = req.files.images.map(file => file.filename);
    }

    if (req.files?.video3D) {
      updateData.video3D = req.files.video3D[0].filename;
    }

    const updatedProperty = await Property.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    );

    res.json(updatedProperty);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete Property (Owner only)
app.delete('/api/properties/:id', authMiddleware, ownerMiddleware, async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);

    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }

    if (property.ownerId.toString() !== req.userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    await Property.findByIdAndDelete(req.params.id);
    res.json({ message: 'Property deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// ==================== FEEDBACK ROUTES ====================

// Create Feedback
app.post('/api/feedback', async (req, res) => {
  try {
    const { name, email, subject, message, userId } = req.body;

    const feedback = new Feedback({
      userId: userId || null,
      name,
      email,
      subject,
      message
    });

    await feedback.save();
    res.status(201).json({ message: 'Feedback submitted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get All Feedback (Admin)
app.get('/api/feedback', async (req, res) => {
  try {
    const feedback = await Feedback.find().sort({ createdAt: -1 });
    res.json(feedback);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// ==================== STATS ROUTES ====================

// Get Dashboard Stats
app.get('/api/stats/dashboard', authMiddleware, async (req, res) => {
  try {
    if (req.userRole === 'owner') {
      const totalProperties = await Property.countDocuments({ ownerId: req.userId });
      const availableProperties = await Property.countDocuments({ ownerId: req.userId, status: 'available' });
      const rentedProperties = await Property.countDocuments({ ownerId: req.userId, status: 'rented' });
      const soldProperties = await Property.countDocuments({ ownerId: req.userId, status: 'sold' });

      res.json({
        totalProperties,
        availableProperties,
        rentedProperties,
        soldProperties
      });
    } else {
      const totalProperties = await Property.countDocuments({ status: 'available' });
      const forRent = await Property.countDocuments({ status: 'available', listingType: 'rent' });
      const forSale = await Property.countDocuments({ status: 'available', listingType: 'sale' });

      res.json({
        totalProperties,
        forRent,
        forSale
      });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});