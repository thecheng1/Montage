const mainImageInput = document.getElementById('mainImageInput');
const tileImagesInput = document.getElementById('tileImagesInput');
const generateBtn = document.getElementById('generateBtn');
const downloadBtn = document.getElementById('downloadBtn');
const canvas = document.getElementById('montageCanvas');
const ctx = canvas.getContext('2d');
const tileSizeInput = document.getElementById('tileSize');
const tileSizeValueDisplay = document.getElementById('tileSizeValue');
const opacityInput = document.getElementById('opacity');
const opacityValueDisplay = document.getElementById('opacityValue');
const mainImagePreview = document.getElementById('mainImagePreview');
const tileImagesCount = document.getElementById('tileImagesCount');
const loadingIndicator = document.getElementById('loadingIndicator');

let mainImage = null;
let tileImages = [];
let isGenerating = false;

// Event Listeners
mainImageInput.addEventListener('change', handleMainImageUpload);
tileImagesInput.addEventListener('change', handleTileImagesUpload);
generateBtn.addEventListener('click', startGeneration);
downloadBtn.addEventListener('click', downloadImage);
tileSizeInput.addEventListener('input', (e) => tileSizeValueDisplay.textContent = e.target.value);
opacityInput.addEventListener('input', (e) => opacityValueDisplay.textContent = e.target.value);

function handleMainImageUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
            mainImage = img;
            mainImagePreview.style.backgroundImage = `url(${event.target.result})`;
            mainImagePreview.style.display = 'block';
            checkReadyState();
        };
        img.src = event.target.result;
    };
    reader.readAsDataURL(file);
}

function handleTileImagesUpload(e) {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    tileImages = []; // Reset existing
    tileImagesCount.textContent = `載入中... (Loading...)`;

    let loadedCount = 0;
    const totalFiles = files.length;

    files.forEach(file => {
        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                tileImages.push(img);
                loadedCount++;
                if (loadedCount === totalFiles) {
                    tileImagesCount.textContent = `已選擇 ${tileImages.length} 張照片`;
                    checkReadyState();
                }
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    });
}

function checkReadyState() {
    if (mainImage && tileImages.length > 0) {
        generateBtn.disabled = false;
    } else {
        generateBtn.disabled = true;
    }
}

async function startGeneration() {
    if (isGenerating) return;
    isGenerating = true;
    loadingIndicator.classList.remove('hidden');
    downloadBtn.classList.add('hidden');

    // Allow UI to update before heavy processing
    await new Promise(resolve => setTimeout(resolve, 50));

    try {
        generateMontage();
        downloadBtn.classList.remove('hidden');
    } catch (error) {
        console.error("Error generating montage:", error);
        alert("產生圖片時發生錯誤 (Error generating image)");
    } finally {
        isGenerating = false;
        loadingIndicator.classList.add('hidden');
    }
}

function generateMontage() {
    if (!mainImage || tileImages.length === 0) return;

    const tileSize = parseInt(tileSizeInput.value);
    const overlayOpacity = parseFloat(opacityInput.value);

    // Limit max canvas dimension to prevent browser crash/slowness
    const MAX_DIMENSION = 3000;
    let width = mainImage.width;
    let height = mainImage.height;

    if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
        const ratio = Math.min(MAX_DIMENSION / width, MAX_DIMENSION / height);
        width = Math.floor(width * ratio);
        height = Math.floor(height * ratio);
    }

    canvas.width = width;
    canvas.height = height;

    const cols = Math.ceil(width / tileSize);
    const rows = Math.ceil(height / tileSize);

    // Filter broken images if any
    const validTiles = tileImages.filter(img => img.width > 0 && img.height > 0);
    if (validTiles.length === 0) {
        alert("沒有有效的素材圖片 (No valid tile images)");
        return;
    }

    // 1. Draw Mosaic Grid
    let tileIndex = 0;
    // Shuffle tile order for better distribution? Or just cycle?
    // Let's create a shuffled copy for this generation
    let shuffledTiles = [...validTiles].sort(() => Math.random() - 0.5);

    for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
            const tile = shuffledTiles[tileIndex % shuffledTiles.length];
            // Draw tile cropped to square and fitting the cell

            // Calculate source aspect ratio
            const tileAspect = tile.width / tile.height;
            let sx, sy, sWidth, sHeight;

            // Center crop logic
            if (tileAspect > 1) { // Landscape
                sHeight = tile.height;
                sWidth = tile.height; // Square
                sx = (tile.width - sWidth) / 2;
                sy = 0;
            } else { // Portrait
                sWidth = tile.width;
                sHeight = tile.width; // Square
                sx = 0;
                sy = (tile.height - sHeight) / 2;
            }

            ctx.drawImage(tile, sx, sy, sWidth, sHeight, x * tileSize, y * tileSize, tileSize, tileSize);

            tileIndex++;
        }
    }

    // 2. Draw Main Image Overlay
    ctx.save();
    ctx.globalAlpha = overlayOpacity;
    // Try 'multiply' or 'overlay' for better effect? 
    // Usually 'source-over' (default) with transparency is simplest and most predictable for general users
    // 'hard-light' or 'overlay' might look cool but can distort colors too much.
    // Let's stick to normal blending for now as requested "overlay... visual likeness".
    ctx.drawImage(mainImage, 0, 0, width, height);
    ctx.restore();
}

function downloadImage() {
    const link = document.createElement('a');
    const timestamp = new Date().getTime();
    link.download = `montage_${timestamp}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
}
