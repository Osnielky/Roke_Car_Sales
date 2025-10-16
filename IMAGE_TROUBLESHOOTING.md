# 🚗 How to Add Your Custom Hero Image

## Current Status
✅ **Temporary Fix Applied**: Using a similar dark sports car image from Unsplash
🔄 **Next Step**: Replace with your custom image

## Step-by-Step Instructions

### Method 1: Save Your Image File (Recommended)

1. **Right-click on your uploaded dark sports car image**
2. **Save it as**: `hero-bg.jpg`
3. **Place it in**: `D:\Roke_Car_Sales\public\images\hero-bg.jpg`

4. **Update the code in Home.tsx**:
   ```javascript
   backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.7)), url('/images/hero-bg.jpg')`
   ```

### Method 2: Quick Test (If image file doesn't work)

Let me know if you see the current dark sports car background. If not, we might have a path issue.

### Troubleshooting

**If image still doesn't show:**

1. **Check file exists**: Verify `D:\Roke_Car_Sales\public\images\hero-bg.jpg` exists
2. **Check file name**: Must be exactly `hero-bg.jpg` (no spaces, correct extension)
3. **Restart dev server**: Sometimes needed after adding new static files
4. **Browser cache**: Try hard refresh (Ctrl+F5)

### Alternative: Base64 Embed (Immediate Solution)

If you're having trouble with the file path, I can embed your image directly in the code. Just let me know!

## Current Background Image
The page now shows a temporary dark sports car image similar to yours. Once you save your custom image, we'll switch to that!

**Need help with any of these steps?** Let me know! 🔧