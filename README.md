# OptiWebP - AI Image Converter

A high-performance client-side Image to WebP converter with AI-powered semantic file naming. This application runs locally and converts images instantly in your browser without server uploads, ensuring privacy and speed.

## Features

- **Client-Side Conversion**: Images are converted to WebP locally using the Canvas API.
- **AI Smart Naming**: Uses Google Gemini Vision (Flash 2.5) to analyze image content and generate SEO-friendly filenames automatically (e.g., `IMG_123.jpg` -> `sunset-beach-palms.webp`).
- **Batch Processing**: Convert entire folders at once.
- **Privacy Focused**: Images never leave your computer (except the binary data sent to Gemini for naming, if enabled).

## Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/optiwebp.git
   cd optiwebp
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. **Configure API Key**:
   Create a file named `.env` in the root directory:
   ```env
   API_KEY=your_google_gemini_api_key_here
   ```
   *You can get a key from [Google AI Studio](https://aistudio.google.com/).*

4. Run the app:
   ```bash
   npm run dev
   ```

## Building for Production

To create a static build (e.g., for XAMPP or a static web host):

```bash
npm run build
```

The output will be in the `dist` folder.

## Tech Stack

- React + TypeScript
- Vite
- Tailwind CSS
- Google GenAI SDK
- JSZip
