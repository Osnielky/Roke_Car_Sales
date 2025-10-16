# Hero Image Setup Instructions

## 📸 Save Your Custom Hero Image

To use your beautiful dark sports car image as the hero background:

### Step 1: Save the Image
1. **Save the uploaded image** as `hero-bg.jpg` 
2. **Place it in**: `public/images/hero-bg.jpg`
3. **Recommended**: Optimize the image for web (compress to ~300-500KB)

### Step 2: Image Specifications
- **Current Path**: `/images/hero-bg.jpg`
- **Recommended Size**: 1920x800px (or maintain aspect ratio)
- **Format**: JPG or WebP for best performance
- **Quality**: 80-85% compression for optimal loading

### Step 3: Alternative Image Formats
If you want to use different formats or names:

**For WebP format** (better compression):
```javascript
backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.7)), url('/images/hero-bg.webp')`
```

**For PNG format** (if transparency needed):
```javascript
backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.7)), url('/images/hero-bg.png')`
```

### 🎨 Current Styling Features:

✅ **Dark Gradient Overlay**: Perfect for the dark car image
- Top: 50% opacity black
- Bottom: 70% opacity black
- Ensures text readability over dark image

✅ **Responsive Design**: 
- Mobile: text-4xl
- Desktop: text-5xl
- Min height: 400px

✅ **Professional Typography**:
- Bold headers with drop shadows
- Clean search bar styling
- Florida car dealership messaging

### 🚗 Perfect for Your Dark Sports Car Image!

The current gradient overlay (0.5 to 0.7 opacity) is optimized for dark car images like yours, ensuring:
- White text remains readable
- Car details are still visible
- Professional, sleek appearance
- Focus on the beautiful vehicle

Once you save the image as `public/images/hero-bg.jpg`, your hero section will display your custom sports car background! 🏎️✨