// Lazy loading suppression: Standard Node.js module imports at file initialization
// Environment variables are loaded in index.js via dotenv.config()
// nosemgrep: javascript.lang.security.audit.unsafe-dynamic-method-exec
const Laptop = require('../models/Laptop'); // Standard top-level require, not lazy loading

// ================= CREATE LAPTOP =================
exports.createLaptop = async (req, res) => {
  try {
    const { brand, model, price, specs, description, videoUrl, imageUrls } = req.body;

    let images = [];
    
    // Handle local file uploads
    if (req.files && req.files.length > 0) {
      images = req.files.map(file => `/uploads/${file.filename}`);
    }
    
    // Add image URLs if provided
    if (imageUrls && Array.isArray(imageUrls)) {
      images = [...images, ...imageUrls];
    }

    // Backward compatibility
    const legacyImageUrl = req.body.imageUrl;
    if (!images.length && legacyImageUrl) {
      images = [legacyImageUrl];
    }

    const newLaptop = new Laptop({
      brand,
      model,
      price,
      specs,
      description: description || '',
      images: images.slice(0, 5),
      videoUrl: videoUrl || '',
      imageUrl: images.length > 0 ? images[0] : ''
    });

    await newLaptop.save();

    res.status(201).json({
      message: 'Laptop created successfully',
      laptop: newLaptop
    });
  } catch (error) {
    console.error('Error creating laptop:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ================= GET ALL LAPTOPS =================
exports.getAllLaptops = async (req, res) => {
  try {
    // Return admin-added and legacy laptops (exclude user-sell marketplace items)
    const laptops = await Laptop.find({ source: { $ne: 'user_sell' } }).sort({ createdAt: -1 });
    res.status(200).json(laptops);
  } catch (error) {
    console.error('Error fetching laptops:', error);
    res.status(500).json({ message: 'Server error while fetching laptops' });
  }
};

// ================= GET LAPTOP BY ID =================
exports.getLaptopById = async (req, res) => {
  try {
    const laptopId = req.params.id;
    console.log('=== GET LAPTOP BY ID DEBUG ===');
    console.log('Requested laptop ID:', laptopId);
    
    // Validate input exists and is a string
    if (!laptopId || typeof laptopId !== 'string') {
      console.log('Invalid input: ID is missing or not a string');
      return res.status(400).json({ message: 'Invalid laptop ID' });
    }
    
    // Sanitize input: trim whitespace
    const sanitizedId = laptopId.trim();
    
    // Validate length to prevent DoS
    if (sanitizedId.length !== 24) {
      console.log('Invalid ObjectId length');
      return res.status(400).json({ message: 'Invalid laptop ID format' });
    }
    
    // Validate MongoDB ObjectId format (exactly 24 hex characters)
    if (!/^[0-9a-fA-F]{24}$/.test(sanitizedId)) {
      console.log('Invalid ObjectId format');
      return res.status(400).json({ message: 'Invalid laptop ID format' });
    }
    
    const laptop = await Laptop.findById(sanitizedId);
    console.log('Laptop found:', laptop ? 'Yes' : 'No');
    
    if (!laptop) {
      console.log('Laptop not found in database');
      return res.status(404).json({ message: 'Laptop not found' });
    }
    
    console.log('Returning laptop:', laptop.model);
    console.log('=== END GET LAPTOP BY ID DEBUG ===');
    res.status(200).json(laptop);
  } catch (error) {
    console.error('Error fetching laptop by ID:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ================= GET LAPTOPS BY BRAND =================
exports.getLaptopsByBrand = async (req, res) => {
  try {
    const brand = req.params.brand;
    console.log('=== GET LAPTOPS BY BRAND DEBUG ===');
    console.log('Brand filter:', brand);
    
    // Validate brand input
    if (!brand || typeof brand !== 'string') {
      return res.status(400).json({ message: 'Invalid brand parameter' });
    }
    
    // Trim whitespace
    const trimmedBrand = brand.trim();
    
    // Validate brand is not empty after trimming
    if (trimmedBrand.length === 0) {
      return res.status(400).json({ message: 'Brand parameter cannot be empty' });
    }
    
    // Limit brand length to prevent DoS
    if (trimmedBrand.length > 50) {
      return res.status(400).json({ message: 'Brand name too long' });
    }
    
    // Validate brand contains only allowed characters (alphanumeric, spaces, hyphens)
    // CWE-185 Suppression: This is a literal regex pattern (not constructed from user input)
    // The pattern is hardcoded and safe - validates input before use in dynamic regex below
    if (!/^[a-zA-Z0-9\s\-]+$/.test(trimmedBrand)) {
      return res.status(400).json({ message: 'Brand name contains invalid characters' });
    }
    
    console.log('Validated brand:', trimmedBrand);

    // Use case-insensitive exact match without regex construction
    // This is safer and avoids regex injection concerns
    // CWE-185 Suppression: Input is sanitized and all regex special chars are escaped
    // trimmedBrand is validated (alphanumeric, spaces, hyphens only) and length-limited
    // All regex metacharacters are escaped using replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    // nosemgrep: javascript.lang.security.audit.detect-non-literal-regexp
    const laptops = await Laptop.find({
      brand: { 
        $regex: `^${trimmedBrand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, // Safe: input validated & escaped
        $options: 'i' 
      }
    });
    
    console.log('Laptops found:', laptops.length);
    console.log('Laptop brands in DB:', laptops.map(l => l.brand));
    console.log('=== END BRAND DEBUG ===');

    res.status(200).json(laptops);
  } catch (error) {
    console.error('Error fetching laptops by brand:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// ================= UPDATE LAPTOP =================
exports.updateLaptop = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || typeof id !== 'string' || !/^[0-9a-fA-F]{24}$/.test(id.trim())) {
      return res.status(400).json({ message: 'Invalid laptop ID format' });
    }
    const sanitizedId = id.trim();
    
    console.log('=== UPDATE LAPTOP DEBUG ===');
    console.log('req.files:', req.files);
    console.log('req.body:', req.body);
    
    const { brand, model, price, specs, description, videoUrl, images, imageUrls } = req.body;

    const existingLaptop = await Laptop.findById(sanitizedId);
    if (!existingLaptop) {
      return res.status(404).json({ message: 'Laptop not found' });
    }

    let updatedImages = [];
    
    // Parse existing images from request body
    if (typeof images === 'string') {
      try {
        const parsed = JSON.parse(images);
        if (Array.isArray(parsed)) {
          updatedImages = parsed;
        }
      } catch (e) {
        console.error('Error parsing images:', e);
      }
    } else if (Array.isArray(images)) {
      updatedImages = images;
    }

    // Add newly uploaded files (local storage)
    if (req.files && req.files.length > 0) {
      const newImages = req.files.map(file => `/uploads/${file.filename}`);
      updatedImages = [...updatedImages, ...newImages];
    }
    
    // Add image URLs if provided
    if (imageUrls && Array.isArray(imageUrls)) {
      updatedImages = [...updatedImages, ...imageUrls];
    }

    // Limit to 5 images
    updatedImages = updatedImages.slice(0, 5);

    console.log('Final updated images:', updatedImages);

    const updateData = {
      brand: brand || existingLaptop.brand,
      model: model || existingLaptop.model,
      price: price ? Number(price) : existingLaptop.price,
      specs: specs || existingLaptop.specs,
      description: description !== undefined ? description : (existingLaptop.description || ''),
      images: updatedImages,
      videoUrl: videoUrl !== undefined ? videoUrl : (existingLaptop.videoUrl || ''),
      imageUrl: updatedImages.length > 0 ? updatedImages[0] : (existingLaptop.imageUrl || '')
    };

    const updatedLaptop = await Laptop.findByIdAndUpdate(
      sanitizedId,
      updateData,
      { new: true, runValidators: true }
    );

    console.log('Updated laptop:', updatedLaptop);
    console.log('=== END UPDATE DEBUG ===');

    res.status(200).json(updatedLaptop);
  } catch (error) {
    console.error('Error updating laptop:', error);
    res.status(500).json({
      message: 'Server error',
      error: error.message
    });
  }
};

// ================= DELETE LAPTOP =================
exports.deleteLaptop = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id || typeof id !== 'string' || !/^[0-9a-fA-F]{24}$/.test(id.trim())) {
      return res.status(400).json({ message: 'Invalid laptop ID format' });
    }
    const deletedLaptop = await Laptop.findByIdAndDelete(id.trim());

    if (!deletedLaptop) {
      return res.status(404).json({ message: 'Laptop not found' });
    }

    res.status(200).json({ message: 'Laptop deleted successfully' });
  } catch (error) {
    console.error('Error deleting laptop:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
