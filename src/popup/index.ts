import { ColorHistoryItem } from '../types';
import { hexToRgb, hexToHsl, formatRgbString, formatHslString } from '../utils/color';

// EyeDropper API Interface
interface EyeDropper {
    open(): Promise<{ sRGBHex: string }>;
}

declare global {
    interface Window {
        EyeDropper: {
            prototype: EyeDropper;
            new(): EyeDropper;
        };
    }
}


// DOM Elements
const colorPreview = document.getElementById('color-preview') as HTMLDivElement;
const pickBtn = document.getElementById('pick-btn') as HTMLButtonElement;
const manualColorInput = document.getElementById('manual-color-input') as HTMLInputElement;
const hexInput = document.getElementById('hex-value') as HTMLInputElement;
const rgbInput = document.getElementById('rgb-value') as HTMLInputElement;
const hslInput = document.getElementById('hsl-value') as HTMLInputElement;
const historyContainer = document.getElementById('color-history') as HTMLDivElement;
const toast = document.getElementById('toast') as HTMLDivElement;

// State
let history: ColorHistoryItem[] = [];
const MAX_HISTORY = 16;

// Initialize
async function init() {
    loadHistory();

    pickBtn.addEventListener('click', pickColor);

    manualColorInput.addEventListener('input', (e) => {
        const hex = (e.target as HTMLInputElement).value;
        updateUI(hex);
    });

    manualColorInput.addEventListener('change', (e) => {
        const hex = (e.target as HTMLInputElement).value;
        addClassToHistory(hex);
    });

    // Copy buttons
    document.querySelectorAll('.copy-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const targetId = (e.currentTarget as HTMLElement).dataset.target;
            if (targetId) {
                const input = document.getElementById(targetId) as HTMLInputElement;
                copyToClipboard(input.value);
            }
        });
    });

    // History click
    historyContainer.addEventListener('click', (e) => {
        const item = (e.target as HTMLElement).closest('.history-item');
        if (item) {
            const hex = (item as HTMLElement).dataset.hex;
            if (hex) {
                updateUI(hex);
            }
        }
    });

    // Check if EyeDropper is supported
    if (!window.EyeDropper) {
        pickBtn.disabled = true;
        pickBtn.textContent = 'Not Supported';
    }
}

async function pickColor() {
    if (!window.EyeDropper) return;

    try {
        // Minimize popup logic might be needed if the popup closes on click, 
        // but the EyeDropper API handles this gracefully in most cases.
        // However, clicking "Pick" might close the popup if focus is lost.
        // For EyeDropper, the popup usually stays open or the browser handles the mode switch.
        // Actually, in Chrome Extensions, EyeDropper often requires the popup to close? 
        // No, standard EyeDropper works fine but the popup might close when clicking outside.
        // Actually, standard behavior: The dropper mode activates, picking a color returns control.
        // Some implementations suggest closing popup and sending message to background, but standard EyeDropper usage works directly often.
        // Let's try direct usage. If it fails (popup closes), we might need to use offscreen document or inject into page.
        // But standard practices say: eyeDropper.open() waits for user input.

        // In Chrome Extensions, clicking 'pick' might lose focus and close popup.
        // Wait, EyeDropper API is specifically designed to work.

        // Let's implement it.

        // We delay slightly to ensure button click ripple finishes? Not needed.
        const eyeDropper = new window.EyeDropper();
        const result = await eyeDropper.open();
        const hex = result.sRGBHex;

        addClassToHistory(hex);
        updateUI(hex);
    } catch (e) {
        console.log('User canceled selection or error:', e);
    }
}

function updateUI(hex: string) {
    const rgb = hexToRgb(hex);
    const hsl = hexToHsl(hex);

    if (!rgb || !hsl) return;

    // Update Preview
    colorPreview.style.backgroundColor = hex;

    // Update Values
    hexInput.value = hex.toUpperCase();
    rgbInput.value = formatRgbString(rgb.r, rgb.g, rgb.b);
    hslInput.value = formatHslString(hsl.h, hsl.s, hsl.l);
}

function addClassToHistory(hex: string) {
    // Remove if exists to move to top
    history = history.filter(item => item.color.hex !== hex);

    const rgb = hexToRgb(hex);
    const hsl = hexToHsl(hex);

    if (!rgb || !hsl) return;

    const newItem: ColorHistoryItem = {
        color: {
            hex,
            rgb: formatRgbString(rgb.r, rgb.g, rgb.b),
            hsl: formatHslString(hsl.h, hsl.s, hsl.l)
        },
        timestamp: Date.now()
    };

    history.unshift(newItem);
    if (history.length > MAX_HISTORY) {
        history.pop();
    }

    saveHistory();
    renderHistory();
}

function renderHistory() {
    historyContainer.innerHTML = '';
    history.forEach(item => {
        const div = document.createElement('div');
        div.className = 'history-item';
        div.style.backgroundColor = item.color.hex;
        div.dataset.hex = item.color.hex;
        div.title = item.color.hex;
        historyContainer.appendChild(div);
    });
}

function saveHistory() {
    chrome.storage.local.set({ colorHistory: history });
}

function loadHistory() {
    chrome.storage.local.get(['colorHistory'], (result) => {
        if (result.colorHistory) {
            history = result.colorHistory as ColorHistoryItem[];
            renderHistory();
            // Set initial state to most recent color if available
            if (history.length > 0) {
                updateUI(history[0].color.hex);
            }
        }
    });
}

function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text).then(() => {
        showToast();
    });
}

function showToast() {
    toast.classList.remove('hidden');
    setTimeout(() => {
        toast.classList.add('hidden');
    }, 2000);
}

init();
